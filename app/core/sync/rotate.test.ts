import { describe, expect, it } from "vitest";

import { formatHlc } from "./hlc";
import { compareClock, decideClaim, laterMark, rotateDevice } from "./rotate";

const T = Date.UTC(2026, 11, 1, 10);
const mark = (deviceId: string, ms: number, counter = 0) =>
  formatHlc({ ms, counter, deviceId });

describe("decideClaim", () => {
  const device = { deviceId: "pc-a", lastHlc: mark("pc-a", T) };

  it("keeps an identity the record names, at or ahead of what it handed out", () => {
    expect(
      decideClaim({ deviceId: "pc-a", highWater: mark("pc-a", T) }, device),
    ).toEqual({ rotate: false });
    expect(
      decideClaim({ deviceId: "pc-a", highWater: mark("pc-a", T - 1) }, device),
    ).toEqual({ rotate: false });
    expect(decideClaim({ deviceId: "pc-a", highWater: null }, device)).toEqual({
      rotate: false,
    });
  });

  it("rotates with no record", () => {
    expect(decideClaim(null, device)).toEqual({
      rotate: true,
      reason: "no-record",
    });
  });

  it("rotates a database carrying another installation's identity", () => {
    expect(
      decideClaim({ deviceId: "pc-b", highWater: mark("pc-b", T + 9) }, device),
    ).toEqual({ rotate: true, reason: "other-device" });
  });

  it("rotates a database behind what it handed out, by counter too", () => {
    expect(
      decideClaim({ deviceId: "pc-a", highWater: mark("pc-a", T, 1) }, device),
    ).toEqual({ rotate: true, reason: "behind" });
    expect(
      decideClaim(
        { deviceId: "pc-a", highWater: mark("pc-a", T) },
        { deviceId: "pc-a", lastHlc: null },
      ),
    ).toEqual({ rotate: true, reason: "behind" });
  });

  it("compares clocks across identities, since lastHlc keeps the old one after a rotation", () => {
    expect(
      decideClaim(
        { deviceId: "pc-b", highWater: mark("pc-b", T) },
        { deviceId: "pc-b", lastHlc: mark("pc-a", T) },
      ),
    ).toEqual({ rotate: false });
    expect(compareClock(mark("zz", T), mark("aa", T + 1))).toBeLessThan(0);
  });
});

describe("rotateDevice", () => {
  it("keeps the clock and retires the old identity, seen up to it", () => {
    expect(
      rotateDevice({ deviceId: "pc-b", lastHlc: mark("pc-a", T, 3) }, "pc-c"),
    ).toEqual({
      device: { deviceId: "pc-c", lastHlc: mark("pc-a", T, 3) },
      retired: { deviceId: "pc-b", seen: mark("pc-b", T, 3) },
    });
  });

  it("retires nothing for an identity that never issued a mark", () => {
    expect(rotateDevice({ deviceId: "pc-a", lastHlc: null }, "pc-b")).toEqual({
      device: { deviceId: "pc-b", lastHlc: null },
      retired: null,
    });
  });
});

describe("laterMark", () => {
  it("takes the later clock, and either side when one is missing", () => {
    expect(laterMark(mark("a", T), mark("a", T + 1))).toBe(mark("a", T + 1));
    expect(laterMark(null, mark("a", T))).toBe(mark("a", T));
    expect(laterMark(mark("a", T), null)).toBe(mark("a", T));
    expect(laterMark(null, null)).toBeNull();
  });
});
