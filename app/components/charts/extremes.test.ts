import { describe, expect, it } from "vitest";

import { extremesOf, marksOf } from "./extremes";

const at = (t: number, value: number) => ({ t, value });

describe("extremesOf", () => {
  it("finds the highest and the lowest point", () => {
    expect(
      extremesOf([at(1, 5), at(2, 9), at(3, 2), at(4, 7)], (p) => p.value),
    ).toEqual({ max: at(2, 9), min: at(3, 2) });
  });

  it("keeps the earliest point on a tie", () => {
    expect(
      extremesOf([at(1, 3), at(2, 9), at(3, 9), at(4, 3)], (p) => p.value),
    ).toEqual({ max: at(2, 9), min: at(1, 3) });
  });

  it("marks nothing on a flat or empty series", () => {
    expect(extremesOf([at(1, 4), at(2, 4)], (p) => p.value)).toBeNull();
    expect(extremesOf([], (p: { t: number }) => p.t)).toBeNull();
  });

  it("skips points that are not numbers", () => {
    expect(
      extremesOf([at(1, Number.NaN), at(2, 4), at(3, 6)], (p) => p.value),
    ).toEqual({ max: at(3, 6), min: at(2, 4) });
  });
});

describe("marksOf", () => {
  it("marks the highest, the lowest and the last point", () => {
    expect(
      marksOf([at(1, 5), at(2, 9), at(3, 2), at(4, 7)], (p) => p.value),
    ).toEqual([
      { kind: "max", t: 2, value: 9 },
      { kind: "min", t: 3, value: 2 },
      { kind: "last", t: 4, value: 7 },
    ]);
  });

  it("does not mark the last point twice when it is an extreme", () => {
    expect(
      marksOf([at(1, 5), at(2, 2), at(3, 9)], (p) => p.value).map(
        (m) => m.kind,
      ),
    ).toEqual(["max", "min"]);
  });

  it("marks only the last point of a flat series", () => {
    expect(marksOf([at(1, 4), at(2, 4)], (p) => p.value)).toEqual([
      { kind: "last", t: 2, value: 4 },
    ]);
  });
});
