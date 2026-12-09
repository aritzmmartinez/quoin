import { describe, expect, it } from "vitest";

import { CONTRIBUTION_PARAM, DRIFT_THRESHOLD_PARAM } from "./rebalance";
import { onlyParamsChange } from "./view-only";

const at = (search: string) => new URL(`http://localhost/allocation${search}`);
const REBALANCE = [CONTRIBUTION_PARAM, DRIFT_THRESHOLD_PARAM];

describe("onlyParamsChange", () => {
  it("skips the loader when only the rebalance amount or threshold moves", () => {
    expect(
      onlyParamsChange(
        {
          currentUrl: at("?view=rebalance"),
          nextUrl: at("?view=rebalance&contribution=800&drift=3"),
        },
        REBALANCE,
      ),
    ).toBe(true);
  });

  it("reloads when the view changes alongside them", () => {
    expect(
      onlyParamsChange(
        {
          currentUrl: at("?view=exposure"),
          nextUrl: at("?view=rebalance&contribution=800"),
        },
        REBALANCE,
      ),
    ).toBe(false);
  });

  it("reloads after any action, even to the same view", () => {
    expect(
      onlyParamsChange(
        {
          currentUrl: at("?view=rebalance"),
          nextUrl: at("?view=rebalance&contribution=800"),
          formMethod: "POST",
        },
        REBALANCE,
      ),
    ).toBe(false);
  });
});
