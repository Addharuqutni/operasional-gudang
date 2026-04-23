import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApprovalQueuePage } from "../features/approvals/pages/approval-queue-page";
import { useAuthStore } from "../store/auth-store";

vi.mock("../api/repositories", () => ({
  approvalsRepository: {
    list: vi.fn(async () => ({
      fromFallback: false,
      data: [
        {
          id: "approval-1",
          sourceType: "STOCK_OPNAME",
          sourceCode: "SO-2026-1001",
          skuCode: "SKU-TSH-BLK-M",
          locationCode: "A-01-R1",
          discrepancy: 8,
          requestedBy: "Budi Gudang",
          submittedAt: "2026-04-16 09:00",
          status: "PENDING"
        }
      ]
    })),
    approve: vi.fn(),
    reject: vi.fn()
  }
}));

describe("Approval action policy", () => {
  it("disables approve/reject action for non super admin", async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      currentUser: {
        id: "u-gudang",
        name: "Budi",
        email: "budi@local",
        role: "GUDANG",
        permissions: ["approval:review"]
      }
    });

    render(<ApprovalQueuePage />);

    const approveButtons = await screen.findAllByRole("button", { name: "Approve" });
    expect(approveButtons.length).toBeGreaterThan(0);
    approveButtons.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });
});
