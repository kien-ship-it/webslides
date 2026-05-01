import { describe, expect, it } from "vitest";
import { errorEnvelope, successEnvelope, WebslidesError } from "../src/services/contracts";

describe("CLI contract helpers", () => {
  it("wraps success output in a versioned envelope", () => {
    expect(successEnvelope({ deckId: "demo" })).toEqual({
      schemaVersion: 1,
      ok: true,
      data: { deckId: "demo" },
    });
  });

  it("wraps failures in a stable error envelope", () => {
    expect(errorEnvelope(new WebslidesError("SLIDE_NOT_FOUND", "Missing slide", { slideId: "intro" }))).toEqual({
      schemaVersion: 1,
      ok: false,
      error: {
        code: "SLIDE_NOT_FOUND",
        message: "Missing slide",
        details: { slideId: "intro" },
      },
    });
  });
});
