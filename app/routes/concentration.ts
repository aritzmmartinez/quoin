import { loadConcentrationLeaves } from "~/lib/concentration.server";

export async function loader() {
  return { leaves: await loadConcentrationLeaves() };
}
