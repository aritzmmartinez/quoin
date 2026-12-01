import { randomUUID } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

import {
  compareClock,
  decideClaim,
  installRecordSchema,
  originOf,
  rotateDevice,
  type InstallRecord,
  type RotationReason,
} from "~/core/sync";

import type { SyncStore } from "./sync-repository";

const ONE = 1;

export const HIGH_WATER_ATTEMPTS = 5;

export const installIdPath = (databaseFile: string): string =>
  join(dirname(databaseFile), "sync", `${basename(databaseFile)}.install-id`);

export interface InstallFile {
  read(): InstallRecord | null;
  write(record: InstallRecord): void;
}

const errorCode = (error: unknown): string | undefined =>
  (error as NodeJS.ErrnoException | null)?.code;

export function installFile(path: string): InstallFile {
  return {
    read() {
      let text: string;
      try {
        text = readFileSync(path, "utf8");
      } catch (error) {
        if (errorCode(error) === "ENOENT") return null;
        throw error;
      }
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        return null;
      }
      const parsed = installRecordSchema.safeParse(json);
      return parsed.success ? parsed.data : null;
    },
    write(record) {
      mkdirSync(dirname(path), { recursive: true });
      const partial = `${path}.${process.pid}-${randomUUID()}.tmp`;
      try {
        writeFileSync(partial, `${JSON.stringify(record)}\n`, { mode: 0o644 });
        renameSync(partial, path);
      } catch (error) {
        rmSync(partial, { force: true });
        throw error;
      }
    },
  };
}

export interface ClaimOutcome {
  deviceId: string;
  rotated: { reason: RotationReason; from: string } | null;
}

export async function claimDevice(
  store: SyncStore,
  file: InstallFile,
  newId: () => string = randomUUID,
): Promise<ClaimOutcome> {
  const outcome = await store.transaction((tx): ClaimOutcome => {
    const [row] = tx.all(
      `SELECT "deviceId", "lastHlc" FROM "SyncDevice" WHERE "id" = ?`,
      ONE,
    );
    if (!row) throw new Error("The SyncDevice row is missing");
    const device = {
      deviceId: String(row.deviceId),
      lastHlc: row.lastHlc === null ? null : String(row.lastHlc),
    };
    const decision = decideClaim(file.read(), device);
    if (!decision.rotate) return { deviceId: device.deviceId, rotated: null };

    const rotation = rotateDevice(device, newId());
    tx.run(
      `UPDATE "SyncDevice" SET "deviceId" = ? WHERE "id" = ?`,
      rotation.device.deviceId,
      ONE,
    );
    if (rotation.retired) {
      const { deviceId, seen } = rotation.retired;
      const [known] = tx.all(
        `SELECT "seen" FROM "SyncPeer" WHERE "deviceId" = ?`,
        deviceId,
      );
      if (!known) {
        tx.run(
          `INSERT INTO "SyncPeer" ("deviceId", "seen") VALUES (?, ?)`,
          deviceId,
          seen,
        );
      } else if (compareClock(String(known.seen), seen) < 0) {
        tx.run(
          `UPDATE "SyncPeer" SET "seen" = ? WHERE "deviceId" = ?`,
          seen,
          deviceId,
        );
      }
    }
    return {
      deviceId: rotation.device.deviceId,
      rotated: { reason: decision.reason, from: device.deviceId },
    };
  });
  if (outcome.rotated) {
    file.write({ deviceId: outcome.deviceId, highWater: null });
  }
  return outcome;
}

export class HighWaterError extends Error {
  constructor(path: string, cause?: unknown) {
    super(
      `Could not record the newest mark handed out in ${path}; nothing was sent.`,
      { cause },
    );
    this.name = "HighWaterError";
  }
}

const RETRYABLE = new Set(["EPERM", "EBUSY", "EACCES"]);

export type HighWaterOutcome = "raised" | "unchanged" | "unclaimed";

export function raiseHighWater(
  file: InstallFile,
  mark: string,
  where: string,
  attempts = HIGH_WATER_ATTEMPTS,
): HighWaterOutcome {
  const owner = originOf(mark);
  let wrote = false;
  let lastError: unknown;
  for (let attempt = 0; ; attempt += 1) {
    const current = file.read();
    if (current === null || current.deviceId !== owner) return "unclaimed";
    if (
      current.highWater !== null &&
      compareClock(current.highWater, mark) >= 0
    ) {
      return wrote ? "raised" : "unchanged";
    }
    if (attempt >= attempts) throw new HighWaterError(where, lastError);
    try {
      file.write({ deviceId: owner, highWater: mark });
      wrote = true;
    } catch (error) {
      if (!RETRYABLE.has(errorCode(error) ?? "")) {
        throw new HighWaterError(where, error);
      }
      lastError = error;
    }
  }
}
