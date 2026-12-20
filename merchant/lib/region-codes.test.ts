import { describe, expect, it } from "vitest";
import { districtRegionTargetCode } from "@tinkerbell/region-picker";
import {
  canonicalRegionCodes,
  canonicalRegionTargetCodes,
  formatRegionCodeSelection,
  regionTargetsMatchSelection,
  shortRegionLabelForCode,
} from "./region-codes";

const YEOKSAM_1 = "1168064000";
const YEOKSAM_2 = "1168065000";

describe("consumer region code helpers", () => {
  it("keeps only unique official 10-digit selections", () => {
    expect(canonicalRegionCodes([YEOKSAM_1, YEOKSAM_1, "역삼1동", "116806400"])).toEqual([
      YEOKSAM_1,
    ]);
  });

  it("matches exact region codes without matching region-name substrings", () => {
    expect(regionTargetsMatchSelection([YEOKSAM_1], [YEOKSAM_1])).toBe(true);
    expect(regionTargetsMatchSelection([YEOKSAM_2], [YEOKSAM_1])).toBe(false);
    expect(regionTargetsMatchSelection(["역삼1동"], [YEOKSAM_1])).toBe(false);
    expect(regionTargetsMatchSelection([YEOKSAM_1], ["역삼1동"])).toBe(false);
  });

  it("keeps shared district-wide target semantics while requiring a selected dong code", () => {
    const gunpoTarget = districtRegionTargetCode("경기도", "군포시");
    expect(canonicalRegionTargetCodes([gunpoTarget, "군포시 전체"])).toEqual([
      gunpoTarget,
    ]);
    expect(regionTargetsMatchSelection([gunpoTarget], ["4141054000"])).toBe(true);
    expect(regionTargetsMatchSelection([gunpoTarget], [YEOKSAM_1])).toBe(false);
  });

  it("derives store labels from canonical metadata and rejects unresolved codes", () => {
    expect(shortRegionLabelForCode("4141054000")).toBe("산본");
    expect(shortRegionLabelForCode("역삼1동")).toBe("");
    expect(formatRegionCodeSelection([YEOKSAM_1])).toBe("역삼1동");
  });
});
