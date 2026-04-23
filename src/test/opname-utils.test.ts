import { describe, expect, it } from "vitest";
import { evaluateOpnameDifference } from "../features/opname/utils";

describe("Stock opname threshold", () => {
  it("marks requiresApproval when difference absolute is above 5", () => {
    expect(evaluateOpnameDifference(100, 103)).toEqual({ difference: 3, requiresApproval: false });
    expect(evaluateOpnameDifference(100, 94)).toEqual({ difference: -6, requiresApproval: true });
  });
});
