import { mkdirSync, rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { migratedDatabase } from "../../../test/integration/template";
import { PrismaClient } from "./generated/client";
import { GuardedBetterSqlite3 } from "./write-guard";

type Persistence = typeof import("./index");

let persistence: Persistence;

const tmpDir = "./.tmp-transactional-reads";
const dbPath = `${tmpDir}/it-${Date.now()}.sqlite`;
const NOW = new Date("2026-01-05T00:00:00.000Z");

const check = (instrumentId: string) => ({
  where: { instrumentId },
  create: { instrumentId, checkedAt: NOW },
  update: { checkedAt: NOW },
});

const read = (instrumentId: string) =>
  persistence.prisma.priceSync.findUnique({ where: { instrumentId } });

function heldTransaction(instrumentId: string, outcome: "commit" | "rollback") {
  let finish = () => {};
  const gate = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let opened = () => {};
  const isOpen = new Promise<void>((resolve) => {
    opened = resolve;
  });
  const done = persistence.prisma
    .$transaction(async (tx) => {
      await tx.priceSync.upsert(check(instrumentId));
      opened();
      await gate;
      if (outcome === "rollback") throw new Error("the write failed");
    })
    .catch((error: unknown) => error);
  return { isOpen, finish, done };
}

async function readWhileOpen(
  instrumentId: string,
  outcome: "commit" | "rollback",
) {
  const held = heldTransaction(instrumentId, outcome);
  await held.isOpen;
  let settled = false;
  const reading = read(instrumentId).finally(() => {
    settled = true;
  });
  await sleep(100);
  const settledWhileOpen = settled;
  held.finish();
  await held.done;
  return { settledWhileOpen, row: await reading };
}

beforeAll(async () => {
  mkdirSync(tmpDir, { recursive: true });
  process.env.DATABASE_URL = `file:${dbPath}`;
  migratedDatabase(dbPath);
  persistence = await import("./index");
});

afterAll(async () => {
  await persistence.prisma.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

describe("a read outside a transaction while one is open (integration)", () => {
  it("never sees a write that then rolls back", async () => {
    const { settledWhileOpen, row } = await readWhileOpen(
      "rolled-back",
      "rollback",
    );

    expect(settledWhileOpen).toBe(false);
    expect(row).toBeNull();
  });

  it("sees the write once it commits", async () => {
    const { settledWhileOpen, row } = await readWhileOpen(
      "committed",
      "commit",
    );

    expect(settledWhileOpen).toBe(false);
    expect(row).not.toBeNull();
  });

  it("waits for a raw read too", async () => {
    const held = heldTransaction("raw", "rollback");
    await held.isOpen;
    let settled = false;
    const reading = persistence.prisma
      .$queryRawUnsafe<unknown[]>(
        `SELECT * FROM "PriceSync" WHERE "instrumentId" = 'raw'`,
      )
      .finally(() => {
        settled = true;
      });
    await sleep(100);
    expect(settled).toBe(false);
    held.finish();
    await held.done;

    expect(await reading).toEqual([]);
  });

  it("reads inside the transaction see its own writes without waiting", async () => {
    await persistence.prisma.$transaction(async (tx) => {
      await tx.priceSync.upsert(check("own"));
      expect(
        await tx.priceSync.findUnique({ where: { instrumentId: "own" } }),
      ).not.toBeNull();
    });
  });

  it("lets reads through again after a transaction that timed out", async () => {
    await expect(
      persistence.prisma.$transaction(
        async (tx) => {
          await tx.priceSync.upsert(check("timed-out"));
          await sleep(300);
        },
        { timeout: 100 },
      ),
    ).rejects.toThrow();

    expect(await read("timed-out")).toBeNull();
    expect(await persistence.prisma.priceSync.count()).toBeGreaterThan(0);
  });

  it("lets reads through again after the write lock could not be taken", async () => {
    const other = new Database(dbPath);
    const client = new PrismaClient({
      adapter: new GuardedBetterSqlite3({ url: `file:${dbPath}`, timeout: 50 }),
    });
    try {
      other.exec("BEGIN IMMEDIATE");
      await expect(
        client.$transaction((tx) => tx.priceSync.upsert(check("locked"))),
      ).rejects.toThrow();
      other.exec("ROLLBACK");

      expect(
        await client.priceSync.findUnique({
          where: { instrumentId: "locked" },
        }),
      ).toBeNull();
    } finally {
      other.close();
      await client.$disconnect();
    }
  });
});
