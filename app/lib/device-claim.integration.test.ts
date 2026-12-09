import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import Database from "better-sqlite3";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { migratedDatabase } from "../../test/integration/template";

import {
  claimDevice,
  HighWaterError,
  installFile,
  installIdPath,
  raiseHighWater,
  type InstallFile,
} from "~/adapters/persistence/device-claim";
import { SqliteSyncStore } from "~/adapters/persistence/sync-repository";
import { exchangeSchema, formatHlc, merge, parseHlc } from "~/core/sync";
import { exportState } from "./sync";

const root = `./.tmp-device-claim-${Date.now()}`;
let clock = Date.UTC(2026, 11, 1, 10);
let n = 0;

interface Machine {
  db: string;
  file: InstallFile;
}

function machine(): Machine {
  n += 1;
  const dir = join(root, `m${n}`);
  mkdirSync(dir, { recursive: true });
  const db = join(dir, "quoin.sqlite");
  migratedDatabase(db);
  return { db, file: installFile(installIdPath(db)) };
}

async function withStore<T>(
  db: string,
  fn: (store: SqliteSyncStore) => Promise<T>,
): Promise<T> {
  const store = new SqliteSyncStore(db);
  try {
    return await fn(store);
  } finally {
    store.close();
  }
}

const claim = (m: Machine, file: InstallFile = m.file) =>
  withStore(m.db, (store) => claimDevice(store, file));

const exportFrom = (m: Machine, file: InstallFile = m.file) =>
  withStore(m.db, async (store) => {
    clock += 60_000;
    const { exportHlc } = await exportState(store, new Date(clock), "PC");
    raiseHighWater(file, exportHlc, "install-id");
    return exportHlc;
  });

const advanceClock = (m: Machine) =>
  withStore(m.db, async (store) => {
    clock += 60_000;
    return (await exportState(store, new Date(clock), "PC")).exportHlc;
  });

function device(m: Machine) {
  const db = new Database(m.db, { readonly: true });
  try {
    const row = db
      .prepare(`SELECT "deviceId", "lastHlc" FROM "SyncDevice"`)
      .get() as { deviceId: string; lastHlc: string | null };
    const peers = db
      .prepare(`SELECT "deviceId", "seen" FROM "SyncPeer" ORDER BY "seen"`)
      .all() as { deviceId: string; seen: string }[];
    return { ...row, peers };
  } finally {
    db.close();
  }
}

const relabel = (mark: string, deviceId: string) =>
  formatHlc({ ...parseHlc(mark), deviceId });

const failingWrites = (file: InstallFile, error: Error): InstallFile => ({
  read: () => file.read(),
  write: () => {
    throw error;
  },
});

beforeEach(() => {
  clock += 3_600_000;
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("claimDevice", () => {
  it("rotates once on the first start, with no record", async () => {
    const m = machine();
    const before = device(m);

    const first = await claim(m);
    const second = await claim(m);

    expect(first.rotated).toEqual({
      reason: "no-record",
      from: before.deviceId,
    });
    expect(first.deviceId).not.toBe(before.deviceId);
    expect(second).toEqual({ deviceId: first.deviceId, rotated: null });
    expect(m.file.read()).toEqual({
      deviceId: first.deviceId,
      highWater: null,
    });
  });

  it("keeps the identity on the same computer with nothing restored", async () => {
    const m = machine();
    const { deviceId } = await claim(m);
    const mark = await exportFrom(m);
    await advanceClock(m);

    expect(await claim(m)).toEqual({ deviceId, rotated: null });
    expect(m.file.read()).toEqual({ deviceId, highWater: mark });
  });

  it("rotates a copy restored on the same computer from before an export, and learns back what it handed out", async () => {
    const m = machine();
    const { deviceId: old } = await claim(m);
    const before = await exportFrom(m);
    const snapshot = `${m.db}.snapshot`;
    copyFileSync(m.db, snapshot);
    const handedOut = await exportFrom(m);
    copyFileSync(snapshot, m.db);

    const phone = exchangeSchema.parse({
      schemaVersion: 2,
      deviceId: "phone",
      exportHlc: formatHlc({ ms: clock, counter: 0, deviceId: "phone" }),
      settings: { residence: "comun", residenceHlc: handedOut },
      peers: [{ deviceId: old, seen: handedOut }],
    });
    const local = () =>
      withStore(m.db, (store) =>
        store.transaction((tx) => tx.read().device.state),
      );
    expect(merge(await local(), phone).apply.settings).toBeNull();

    const outcome = await claim(m);

    expect(outcome.rotated).toEqual({ reason: "behind", from: old });
    const after = device(m);
    expect(after.deviceId).toBe(outcome.deviceId);
    expect(after.lastHlc).toBe(before);
    expect(after.peers).toEqual([{ deviceId: old, seen: before }]);
    expect(m.file.read()).toEqual({
      deviceId: outcome.deviceId,
      highWater: null,
    });
    expect(merge(await local(), phone).apply.settings).toMatchObject({
      residence: "comun",
      residenceHlc: handedOut,
    });
  });

  it("rotates a copy restored on another computer", async () => {
    const a = machine();
    const b = machine();
    const { deviceId: idA } = await claim(a);
    const markA = await exportFrom(a);
    const { deviceId: idB } = await claim(b);
    copyFileSync(a.db, b.db);

    const outcome = await claim(b);

    expect(outcome.rotated).toEqual({ reason: "other-device", from: idA });
    expect([idA, idB]).not.toContain(outcome.deviceId);
    expect(device(b).peers).toEqual([{ deviceId: idA, seen: markA }]);
    expect(await claim(a)).toEqual({ deviceId: idA, rotated: null });
  });

  it("rotates again after a crash between the rotation's commit and the file, and loses nothing", async () => {
    const m = machine();
    const first = await claim(m);
    const clockMark = await advanceClock(m);
    rmSync(installIdPath(m.db));

    await expect(
      claim(m, failingWrites(m.file, new Error("crash"))),
    ).rejects.toThrow("crash");
    const halfway = device(m);
    expect(halfway.deviceId).not.toBe(first.deviceId);
    expect(m.file.read()).toBeNull();

    const outcome = await claim(m);

    expect(outcome.rotated).toEqual({
      reason: "no-record",
      from: halfway.deviceId,
    });
    const after = device(m);
    expect(after.lastHlc).toBe(clockMark);
    expect(after.peers.map((p) => p.deviceId).sort()).toEqual(
      [first.deviceId, halfway.deviceId].sort(),
    );
    for (const peer of after.peers) {
      expect(peer.seen).toBe(relabel(clockMark, peer.deviceId));
    }
    expect(m.file.read()).toEqual({
      deviceId: outcome.deviceId,
      highWater: null,
    });
  });
});

describe("raiseHighWater", () => {
  it("after a crash between the export's commit and the file, stays behind the database and keeps the identity", async () => {
    const m = machine();
    const { deviceId } = await claim(m);
    const sent = await exportFrom(m);

    await expect(
      exportFrom(m, failingWrites(m.file, new Error("crash"))),
    ).rejects.toThrow(HighWaterError);

    expect(m.file.read()).toEqual({ deviceId, highWater: sent });
    expect(parseHlc(device(m).lastHlc ?? "").ms).toBeGreaterThan(
      parseHlc(sent).ms,
    );
    expect(await claim(m)).toEqual({ deviceId, rotated: null });
  });

  it("never goes down when two writers interleave", async () => {
    const m = machine();
    const { deviceId } = await claim(m);
    const lower = formatHlc({ ms: clock, counter: 0, deviceId });
    const higher = formatHlc({ ms: clock + 1, counter: 0, deviceId });
    m.file.write({ deviceId, highWater: null });

    let interleaved = false;
    const racing: InstallFile = {
      read: () => m.file.read(),
      write: (record) => {
        m.file.write(record);
        if (!interleaved) {
          interleaved = true;
          m.file.write({ deviceId, highWater: lower });
        }
      },
    };

    expect(raiseHighWater(racing, higher, "install-id")).toBe("raised");
    expect(raiseHighWater(m.file, lower, "install-id")).toBe("unchanged");
    expect(m.file.read()).toEqual({ deviceId, highWater: higher });
  });

  it("gives up after a few attempts rather than claim a mark it could not keep", async () => {
    const m = machine();
    const { deviceId } = await claim(m);
    const mark = formatHlc({ ms: clock, counter: 0, deviceId });
    const overwritten: InstallFile = {
      read: () => m.file.read(),
      write: () => {
        m.file.write({ deviceId, highWater: null });
      },
    };

    expect(() => raiseHighWater(overwritten, mark, "install-id")).toThrow(
      HighWaterError,
    );
  });

  it("leaves a record of another identity alone", async () => {
    const m = machine();
    await claim(m);
    const foreign = formatHlc({ ms: clock, counter: 0, deviceId: "other" });

    expect(raiseHighWater(m.file, foreign, "install-id")).toBe("unclaimed");
  });
});
