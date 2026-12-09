import {
  claimDevice,
  databasePath,
  installFile,
  installIdPath,
  SqliteSyncStore,
  type ClaimOutcome,
} from "~/adapters/persistence";

import { describeFailure } from "./describe-failure";
import { claimGate, claimGuard } from "./device-claim";

export async function claimDatabase(
  file: string = databasePath(),
): Promise<ClaimOutcome> {
  const store = new SqliteSyncStore(file);
  try {
    return await claimDevice(store, installFile(installIdPath(file)));
  } finally {
    store.close();
  }
}

const REASONS = {
  "no-record": "no identity recorded for this database on this computer",
  "other-device": "the database carries another installation's identity",
  behind: "the database is older than what it last sent to another device",
} as const;

export function describeClaim(outcome: ClaimOutcome): string | null {
  if (!outcome.rotated) return null;
  const { reason, from } = outcome.rotated;
  return `Sync identity renewed (${REASONS[reason]}): ${from} → ${outcome.deviceId}. Paired devices follow on their next sync.`;
}

const holder = globalThis as {
  __quoinDeviceClaim?: () => Promise<ClaimOutcome>;
};

export const deviceClaimed: () => Promise<ClaimOutcome> =
  (holder.__quoinDeviceClaim ??= claimGate(async () => {
    const outcome = await claimDatabase();
    const line = describeClaim(outcome);
    if (line) console.info(`quoin sync: ${line}`);
    return outcome;
  }));

export const deviceGuard = claimGuard(deviceClaimed, (error) => {
  console.error(
    `quoin sync: could not check this database's sync identity, so nothing is served: ${describeFailure(error)}`,
  );
});
