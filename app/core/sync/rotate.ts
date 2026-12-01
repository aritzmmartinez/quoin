import { z } from "zod";

import { hlc } from "./exchange";
import { formatHlc, parseHlc } from "./hlc";

export const installRecordSchema = z.object({
  deviceId: z.string().min(1),
  highWater: hlc.nullable(),
});
export type InstallRecord = z.infer<typeof installRecordSchema>;

export interface ClaimedDevice {
  deviceId: string;
  lastHlc: string | null;
}

export type RotationReason = "no-record" | "other-device" | "behind";

export type ClaimDecision =
  { rotate: false } | { rotate: true; reason: RotationReason };

export function compareClock(a: string, b: string): number {
  const left = parseHlc(a);
  const right = parseHlc(b);
  return left.ms - right.ms || left.counter - right.counter;
}

export function laterMark(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return compareClock(a, b) >= 0 ? a : b;
}

export function decideClaim(
  record: InstallRecord | null,
  device: ClaimedDevice,
): ClaimDecision {
  if (record === null) return { rotate: true, reason: "no-record" };
  if (record.deviceId !== device.deviceId) {
    return { rotate: true, reason: "other-device" };
  }
  if (record.highWater === null) return { rotate: false };
  if (
    device.lastHlc === null ||
    compareClock(device.lastHlc, record.highWater) < 0
  ) {
    return { rotate: true, reason: "behind" };
  }
  return { rotate: false };
}

export interface Rotation {
  device: ClaimedDevice;
  retired: { deviceId: string; seen: string } | null;
}

export function rotateDevice(device: ClaimedDevice, newId: string): Rotation {
  return {
    device: { deviceId: newId, lastHlc: device.lastHlc },
    retired:
      device.lastHlc === null
        ? null
        : {
            deviceId: device.deviceId,
            seen: formatHlc({
              ...parseHlc(device.lastHlc),
              deviceId: device.deviceId,
            }),
          },
  };
}
