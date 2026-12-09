import { mkdirSync, rmSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { migratedDatabase } from "../../test/integration/template";

import { parseHoldingsCsv } from "~/adapters/ingestion/holdings";
import { holdingsSignature } from "~/lib/holdings-import";

const tmpDir = "./.tmp-instruments-route";
const dbPath = `${tmpDir}/it-${Date.now()}.sqlite`;
const FUND = "XS00TEST0009";

const CSV = `Ticker,Holding name,% of market value,Exchange
SAN,Banco Santander SA,30.00%,SM
SAN,Sanofi SA,20.00%,FP
ABC,Synthetic China Co,20.50%,CH
ABC,Synthetic London Co,9.50%,LN
DEF,Synthetic Madrid Co,10.00%,SM
GHI,Synthetic Paris Co,10.00%,FP
`;

let route: typeof import("./instruments");

beforeAll(async () => {
  mkdirSync(tmpDir, { recursive: true });
  process.env.DATABASE_URL = `file:${dbPath}`;
  migratedDatabase(dbPath);

  const persistence = await import("~/adapters/persistence");
  const instruments = new persistence.PrismaInstrumentRepository();
  await instruments.upsert([
    {
      id: FUND,
      name: "Synthetic Fund",
      type: "ETF",
      assetClass: "FUND",
      thesis: "CORE",
    },
  ]);
  await instruments.setExposure(FUND, "EQUITY_FUND", null);
  route = await import("./instruments");
});

afterAll(async () => {
  const { prisma } = await import("~/adapters/persistence");
  await prisma.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

describe("instruments route, composition signature (integration)", () => {
  it("gives the stored composition the signature the browser computes over the same file", async () => {
    const body = new URLSearchParams({
      intent: "holdings",
      id: FUND,
      csv: CSV,
    });
    const saved = await route.action({
      request: new Request("http://localhost/instruments", {
        method: "POST",
        body,
      }),
      params: {},
      context: {},
    } as Parameters<typeof route.action>[0]);
    expect(saved).toMatchObject({ ok: true, imported: 6 });

    const data = await route.loader({
      request: new Request("http://localhost/instruments"),
      params: {},
      context: {},
    } as Parameters<typeof route.loader>[0]);
    const item = data.items.find((i) => i.id === FUND);

    expect(item?.holdingsSignature).toBe(
      holdingsSignature(parseHoldingsCsv(CSV).holdings),
    );
    expect(item?.holdingsAsOfInferred).toBe(true);
  });
});
