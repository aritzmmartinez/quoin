import { claimDatabase, describeClaim } from "~/lib/device-claim.server";

import { announceDatabase, type DatabaseTarget } from "./db-target";

export async function openDatabase(): Promise<DatabaseTarget> {
  const target = announceDatabase();
  const line = describeClaim(await claimDatabase());
  if (line) console.error(line);
  return target;
}
