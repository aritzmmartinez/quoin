import { describe, it, expect } from "vitest";
import { Money } from "./money";

describe("Money", () => {
  it("round-trips a decimal string", () => {
    expect(Money.fromString("1234.56").toString()).toBe("1234.56");
    expect(Money.fromString("0").toString()).toBe("0");
    expect(Money.zero().toString()).toBe("0");
  });

  it("adds without floating-point error (the 0.1 + 0.2 trap)", () => {
    const result = Money.fromString("0.1").add(Money.fromString("0.2"));
    expect(result.toString()).toBe("0.3");
  });

  it("subtracts, negates and scales exactly", () => {
    expect(
      Money.fromString("3000").subtract(Money.fromString("1500")).toString(),
    ).toBe("1500");
    expect(Money.fromString("150").negate().toString()).toBe("-150");
    expect(Money.fromString("150").scaleBy("10").toString()).toBe("1500");
  });

  it("divides to a per-unit amount and rejects division by zero", () => {
    expect(Money.fromString("3000").divideBy("20").toString()).toBe("150");
    expect(() => Money.fromString("100").divideBy("0")).toThrow(
      /division by zero/,
    );
  });

  it("rejects invalid or non-finite input", () => {
    expect(() => Money.fromString("abc")).toThrow(/Invalid money/);
    expect(() => Money.fromString("")).toThrow(/Invalid money/);
    expect(() => Money.fromString("1.2.3")).toThrow(/Invalid money/);
    expect(() => Money.fromString("Infinity")).toThrow(/Invalid money/);
    expect(() => Money.fromString("NaN")).toThrow(/Invalid money/);
  });

  it("reads only plain decimals, not every form decimal.js accepts", () => {
    for (const value of ["0x1F", "0b11", "0o7", "1_000", " 1", "1e", "٣"]) {
      expect(() => Money.fromString(value)).toThrow(/Invalid money/);
    }
    expect(Money.fromString("+.5e-3").toString()).toBe("0.0005");
    expect(Money.fromString("5.").toString()).toBe("5");
    expect(Money.fromString("1e1000").isPositive()).toBe(true);
    expect(() => Money.fromString("1e1001")).toThrow(/Invalid money/);
    expect(() => Money.fromString("1e-1001")).toThrow(/Invalid money/);
  });

  it("counts zero as neither positive nor negative, whatever its sign", () => {
    for (const zero of [
      Money.zero(),
      Money.fromString("-0"),
      Money.zero().negate(),
    ]) {
      expect(zero.isPositive()).toBe(false);
      expect(zero.isNegative()).toBe(false);
      expect(zero.isZero()).toBe(true);
    }
  });

  it("compares and checks sign", () => {
    expect(Money.fromString("10").compare(Money.fromString("20"))).toBe(-1);
    expect(Money.fromString("20").compare(Money.fromString("20"))).toBe(0);
    expect(Money.fromString("30").compare(Money.fromString("20"))).toBe(1);
    expect(Money.fromString("5").equals(Money.fromString("5"))).toBe(true);
    expect(Money.fromString("-1").isNegative()).toBe(true);
    expect(Money.fromString("1").isPositive()).toBe(true);
    expect(Money.zero().isZero()).toBe(true);
  });

  it("formats in es-ES / EUR by default", () => {
    const normalize = (s: string) => s.replace(/\u00a0|\u202f/g, " ");
    expect(normalize(Money.fromString("150").format())).toBe("150,00 €");
    expect(normalize(Money.fromString("1234.56").format())).toBe("1.234,56 €");
    expect(normalize(Money.fromString("12345.67").format())).toBe(
      "12.345,67 €",
    );
  });
});
