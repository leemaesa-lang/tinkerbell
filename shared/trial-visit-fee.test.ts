import { describe, expect, it } from "vitest";
import { TRIAL_VISIT_FEE_KRW, trialVisitFeeForTransition } from "./trial-visit-fee";

describe("trial visit fee policy", () => {
  it("charges exactly 1,000 KRW only when a selected reviewer is marked visited", () => {
    expect(TRIAL_VISIT_FEE_KRW).toBe(1_000);
    expect(trialVisitFeeForTransition("selected", "visited")).toBe(1_000);
  });

  it("does not charge on selection, rejection, closure, or unrelated transitions", () => {
    expect(trialVisitFeeForTransition("pending", "selected")).toBe(0);
    expect(trialVisitFeeForTransition("pending", "rejected")).toBe(0);
    expect(trialVisitFeeForTransition("selected", "closed")).toBe(0);
    expect(trialVisitFeeForTransition("visited", "visited")).toBe(0);
  });
});
