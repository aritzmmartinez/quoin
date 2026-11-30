import { describe, it, expect } from "vitest";
import { parseTradeRepublicCsv } from "./row";

const HEADER =
  "datetime,category,type,asset_class,name,symbol,shares,price,amount,fee,tax,currency,transaction_id,mcc_code";

describe("parseTradeRepublicCsv", () => {
  it("parses quoted fields containing commas and strips unknown columns", () => {
    const csv = [
      HEADER,
      `"2025-01-02T10:00:00.000Z","TRADING","BUY","FUND","Synthetic World Fund, USD Acc","IE00TEST0101","1","100","-100","","","EUR","tx-1","5411"`,
    ].join("\n");

    const { rows } = parseTradeRepublicCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.name).toBe("Synthetic World Fund, USD Acc");
    expect(rows[0]!.symbol).toBe("IE00TEST0101");
    expect("mcc_code" in rows[0]!).toBe(false);
  });

  it("takes a datetime with Z or an offset, at any precision the export uses", () => {
    const row = (datetime: string) =>
      `${HEADER}
"${datetime}","TRADING","BUY","FUND","Fund","XS00TEST0001","1","100","-100","","","EUR","tx-1",""`;
    for (const datetime of [
      "2025-01-02T10:00:00Z",
      "2025-01-02T10:00:00.123Z",
      "2025-01-02T10:00:00.123456Z",
      "2025-01-02T11:00:00.000+01:00",
    ]) {
      expect(parseTradeRepublicCsv(row(datetime)).rows[0]!.datetime).toBe(
        datetime,
      );
    }
  });

  it("names a datetime with no offset as that row's error, which each machine would read in its own zone", () => {
    const row = (datetime: string) =>
      `${HEADER}
"${datetime}","TRADING","BUY","FUND","Fund","XS00TEST0001","1","100","-100","","","EUR","tx-1",""`;
    for (const datetime of [
      "2025-01-02T10:00:00",
      "2025-01-02T10:00:00.000",
      "2025-01-02 10:00:00",
      "2025-01-02",
    ]) {
      expect(parseTradeRepublicCsv(row(datetime))).toEqual({
        rows: [],
        errors: [
          {
            externalId: "tx-1",
            position: null,
            at: null,
            date: datetime,
            type: "BUY",
            reason: "invalid-date",
          },
        ],
      });
    }
  });

  describe("a transaction id repeated in the file", () => {
    const line = (
      id: string,
      amount = "-100",
      datetime = "2025-01-02T10:00:00Z",
    ) =>
      `"${datetime}","TRADING","BUY","FUND","Fund","XS00TEST0001","1","100","${amount}","","","EUR","${id}",""`;

    it("reads identical rows once, at the first one's position", () => {
      const { rows, errors } = parseTradeRepublicCsv(
        [HEADER, line("tx-1"), line("tx-2"), line("tx-1")].join("\n"),
      );
      expect(rows.map((r) => [r.transaction_id, r.position])).toEqual([
        ["tx-1", 1],
        ["tx-2", 2],
      ]);
      expect(errors).toEqual([]);
    });

    it("reads none of the rows when any differs, and names every one under the first", () => {
      const { rows, errors } = parseTradeRepublicCsv(
        [
          HEADER,
          line("tx-1"),
          line("tx-2"),
          line("tx-1", "-200", "2025-01-03T10:00:00Z"),
        ].join("\n"),
      );
      expect(rows.map((r) => r.transaction_id)).toEqual(["tx-2"]);
      expect(errors).toEqual([
        {
          externalId: "tx-1",
          position: null,
          at: "2025-01-02T10:00:00.000Z",
          date: null,
          type: "BUY",
          reason: "duplicate-id",
          rows: [
            {
              externalId: "tx-1",
              position: null,
              at: "2025-01-03T10:00:00.000Z",
              date: null,
              type: "BUY",
              reason: "duplicate-id",
            },
          ],
        },
      ]);
    });

    it("leaves rows with no id alone", () => {
      const { rows } = parseTradeRepublicCsv(
        [HEADER, line(""), line("")].join("\n"),
      );
      expect(rows).toHaveLength(2);
    });
  });

  it("skips empty lines", () => {
    const csv = `${HEADER}\n\n`;
    expect(parseTradeRepublicCsv(csv).rows).toHaveLength(0);
  });
});
