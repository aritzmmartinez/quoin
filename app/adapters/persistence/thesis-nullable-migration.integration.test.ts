import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";

const MIGRATIONS = "prisma/migrations";
const TARGET = "20261205090000_instrument_thesis_nullable";

const sqlOf = (name: string) =>
  readFileSync(join(MIGRATIONS, name, "migration.sql"), "utf8");

function migrateBefore(db: Database.Database): void {
  readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name < TARGET)
    .map((entry) => entry.name)
    .sort()
    .forEach((name) => db.exec(sqlOf(name)));
}

function seed(db: Database.Database): void {
  const insert = db.prepare(
    `INSERT INTO "Instrument" ("id", "name", "type", "thesis", "thesisHlc")
     VALUES (?, ?, 'ETF', ?, ?)`,
  );
  insert.run("A", "Alpha", "CORE", null);
  insert.run("B", "Beta", "CORE", "001761600000000-0000-dev-a");
  insert.run("C", "Gamma", "CONVICTION", "001761600060000-0000-dev-a");
  insert.run("D", "Delta", "TACTICAL", null);
}

const rows = (db: Database.Database) =>
  db
    .prepare(
      `SELECT "id", "thesis", "thesisHlc" FROM "Instrument" ORDER BY "id"`,
    )
    .all();

const columns = (db: Database.Database) =>
  (
    db.prepare(`PRAGMA table_info("Instrument")`).all() as {
      name: string;
      notnull: number;
      dflt_value: string | null;
    }[]
  ).map(({ name, notnull, dflt_value }) => ({ name, notnull, dflt_value }));

const EXPECTED = [
  { id: "A", thesis: "CORE", thesisHlc: null },
  { id: "B", thesis: "CORE", thesisHlc: "001761600000000-0000-dev-a" },
  { id: "C", thesis: "CONVICTION", thesisHlc: "001761600060000-0000-dev-a" },
  { id: "D", thesis: "TACTICAL", thesisHlc: null },
];

let dir: string | null = null;
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = null;
});

describe("Instrument.thesis made nullable (integration)", () => {
  it("keeps every value and mark, lets a thesis be null and still refuses an unknown one", () => {
    const db = new Database(":memory:");
    migrateBefore(db);
    seed(db);

    db.exec(sqlOf(TARGET));

    expect(rows(db)).toEqual(EXPECTED);
    expect(columns(db).find((c) => c.name === "thesis")).toEqual({
      name: "thesis",
      notnull: 0,
      dflt_value: null,
    });
    expect(columns(db).some((c) => c.name === "thesisPrev")).toBe(false);

    db.exec(
      `INSERT INTO "Instrument" ("id", "name", "type") VALUES ('E', 'E', 'ETF')`,
    );
    expect(
      db.prepare(`SELECT "thesis" FROM "Instrument" WHERE "id" = 'E'`).get(),
    ).toEqual({ thesis: null });
    expect(() =>
      db.exec(`UPDATE "Instrument" SET "thesis" = 'HOPE' WHERE "id" = 'A'`),
    ).toThrow(/CHECK constraint failed/);
    expect(
      db
        .prepare(`SELECT "sql" FROM sqlite_master WHERE "name" = 'LedgerEntry'`)
        .get(),
    ).toEqual({ sql: expect.stringContaining("LedgerEntry_type_check") });
    db.close();
  });

  it("leaves the table as it was when the script fails halfway", () => {
    dir = mkdtempSync(join(tmpdir(), "quoin-thesis-"));
    const file = join(dir, "db.sqlite");
    const db = new Database(file);
    migrateBefore(db);
    seed(db);
    const broken = sqlOf(TARGET).replace(
      `ALTER TABLE "Instrument" DROP COLUMN "thesis";`,
      `ALTER TABLE "Instrument" DROP COLUMN "thesis";\nINSERT INTO "NoSuchTable" VALUES (1);`,
    );
    expect(broken).not.toBe(sqlOf(TARGET));

    expect(() => db.exec(broken)).toThrow(/no such table/);
    db.close();

    const reopened = new Database(file);
    expect(rows(reopened)).toEqual(EXPECTED);
    expect(columns(reopened).some((c) => c.name === "thesisPrev")).toBe(false);
    reopened.close();
  });
});
