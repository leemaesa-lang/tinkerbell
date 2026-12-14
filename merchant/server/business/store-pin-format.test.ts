import { describe, expect, it } from "vitest";
import { STORE_PIN_REGEX, hashPin, verifyPin } from "./security";

const toSyntheticPin = (codePoints: number[]) => String.fromCharCode(...codePoints);
const validFormats: Array<[string, number[]]> = [
  ["uppercase letters only", [65, 66, 67, 68]],
  ["lowercase letters only", [97, 98, 99, 100]],
  ["digits only", [49, 50, 51, 52]],
  ["mixed letters and digits", [65, 49, 66, 50]],
];

describe("exact four-character Merchant PIN format", () => {
  it.each(validFormats)("accepts %s and verifies its generated hash", async (_description, codePoints) => {
    const pin = toSyntheticPin(codePoints);
    expect(STORE_PIN_REGEX.test(pin)).toBe(true);
    const generatedHash = await hashPin(pin);
    await expect(verifyPin(pin, generatedHash)).resolves.toBe(true);
  });

  it("rejects short, long, punctuation-containing, and non-ASCII inputs", async () => {
    const invalidInputs = [
      toSyntheticPin([65, 66, 67]),
      toSyntheticPin([65, 66, 67, 68, 69]),
      toSyntheticPin([65, 66, 45, 68]),
      toSyntheticPin([65, 66, 67, 233]),
    ];
    for (const candidate of invalidInputs) expect(STORE_PIN_REGEX.test(candidate)).toBe(false);
    await expect(hashPin(invalidInputs[0])).rejects.toThrow();
    await expect(verifyPin(invalidInputs[0], "not-a-real-hash")).resolves.toBe(false);
  });
});
