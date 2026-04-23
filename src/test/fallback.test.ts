import { describe, expect, it } from "vitest";
import { withMockFallback } from "../api/fallback";
import { createApiError } from "../api/errors";

describe("Fallback behavior", () => {
  it("returns fallback data when API call throws", async () => {
    const result = await withMockFallback(
      async () => {
        throw new Error("API down");
      },
      async () => ({ ok: true }),
      "test.resource"
    );

    expect(result.fromFallback).toBe(true);
    expect(result.data).toEqual({ ok: true });
    expect(result.warning).toContain("test.resource");
  });

  it("does not use fallback for 4xx errors", async () => {
    await expect(
      withMockFallback(
        async () => {
          throw createApiError(403, "Forbidden", "FORBIDDEN");
        },
        async () => ({ ok: true }),
        "test.forbidden"
      )
    ).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN"
    });
  });
});
