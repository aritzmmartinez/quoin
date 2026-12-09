import type { RateConflict } from "~/lib/fx-sync";

export function printRateConflicts(
  conflicts: readonly RateConflict[],
  note?: string,
): void {
  if (conflicts.length === 0) return;
  const currencies = [...new Set(conflicts.map((c) => c.currency))];
  console.log(
    `
ECB rates differ from the stored ones; ${currencies.join(", ")} not updated`,
  );
  for (const c of conflicts) {
    console.log(
      `  ${c.currency} ${c.day}: stored ${c.stored}, ECB now ${c.incoming}`,
    );
  }
  if (note) console.log(`  ${note}`);
}
