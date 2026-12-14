import { describe, expect, it } from "vitest";
import { ConsumerTrialApiError, assertConsumerTrialParticipantRole } from "./consumer-trials";

describe("assertConsumerTrialParticipantRole", () => {
  it("forbids platform administrators from the Consumer trial experience", () => {
    try {
      assertConsumerTrialParticipantRole("admin");
      throw new Error("expected an Admin denial");
    } catch (error) {
      expect(error).toBeInstanceOf(ConsumerTrialApiError);
      expect(error).toMatchObject({ status: 403, code: "FORBIDDEN" });
    }
  });

  it.each(["user", "consumer", "business"])("allows direct participant role %s", role => {
    expect(() => assertConsumerTrialParticipantRole(role)).not.toThrow();
  });
});
