import { describe, expect, it } from "vitest";
import { DEFAULT_SANBON_1_DONG_CODE, DEFAULT_YEOKSAM_1_DONG_CODE, REGION_SELECTION_STORAGE_KEY, readRegionSelection, saveRegionSelection } from "./region-storage";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
  clear() { this.values.clear(); }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  get length() { return this.values.size; }
}

const storage = () => new MemoryStorage() as unknown as Storage;

describe("consumer region selection storage", () => {
  it("persists only validated 10-digit codes and derives canonical names", () => {
    const memory = storage();
    const saved = saveRegionSelection([DEFAULT_YEOKSAM_1_DONG_CODE, "not-a-code"], memory);
    expect(saved.codes).toEqual(["1168064000"]);
    expect(saved.names).toEqual(["역삼1동"]);
    expect(JSON.parse(memory.getItem(REGION_SELECTION_STORAGE_KEY) ?? "{}")).toMatchObject({ version: 1, codes: ["1168064000"], names: ["역삼1동"] });
    expect(readRegionSelection(memory)).toEqual(saved);
  });

  it("migrates an unambiguous legacy dong name to its official code", () => {
    const memory = storage();
    memory.setItem("dangam_selected_dongs", JSON.stringify(["역삼1동"]));
    const migrated = readRegionSelection(memory);
    expect(migrated.codes).toEqual(["1168064000"]);
    expect(migrated.names).toEqual(["역삼1동"]);
    expect(memory.getItem("dangam_selected_dongs")).toBeNull();
  });

  it("uses an exact full official path to disambiguate legacy names", () => {
    const memory = storage();
    memory.setItem("dangam_coupon_browse_dongs", JSON.stringify(["산본1동"]));
    memory.setItem("dangam_coupon_browse_label", "경기도 군포시 산본1동");
    const migrated = readRegionSelection(memory);
    expect(migrated.codes).toEqual([DEFAULT_SANBON_1_DONG_CODE]);
    expect(migrated.labels).toEqual(["경기도 군포시 산본1동"]);
  });

  it("does not guess an ambiguous name from a noncanonical address label", () => {
    const memory = storage();
    memory.setItem("dangam_selected_dongs", JSON.stringify(["중앙동"]));
    memory.setItem("dangam_consumer_address_display", "서울 강남구 중앙동 12-3");
    const migrated = readRegionSelection(memory);
    expect(migrated.codes).toEqual(["1168064000"]);
    expect(migrated.names).toEqual(["역삼1동"]);
  });
});
