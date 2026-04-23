import { describe, expect, it } from "vitest";
import { validateInbound, validateOutbound, validateTransfer } from "../features/inventory/validation";

describe("Inventory form validation", () => {
  it("validates inbound required fields and qty", () => {
    expect(validateInbound({ skuId: "", locationId: "loc-1", qty: 10 })).toBeTruthy();
    expect(validateInbound({ skuId: "sku-1", locationId: "", qty: 10 })).toBeTruthy();
    expect(validateInbound({ skuId: "sku-1", locationId: "loc-1", qty: 0 })).toBeTruthy();
    expect(validateInbound({ skuId: "sku-1", locationId: "loc-1", qty: 10 })).toBeNull();
  });

  it("validates outbound line qty against source stock", () => {
    const stocks = [
      { skuId: "sku-1", skuCode: "SKU-1", locationCode: "A-01", warehouseCode: "WH-A", qty: 5, status: "READY" as const }
    ];

    expect(validateOutbound([{ skuId: "sku-1", sourceLocationCode: "A-01", qty: 6 }], stocks)).toBeTruthy();
    expect(validateOutbound([{ skuId: "sku-1", sourceLocationCode: "A-01", qty: 5 }], stocks)).toBeNull();
  });

  it("validates transfer source-destination and qty", () => {
    expect(validateTransfer({ skuId: "sku-1", sourceLocationCode: "A-01", destinationLocationCode: "A-01", qty: 2 })).toBeTruthy();
    expect(validateTransfer({ skuId: "sku-1", sourceLocationCode: "A-01", destinationLocationCode: "B-01", qty: 0 })).toBeTruthy();
    expect(validateTransfer({ skuId: "sku-1", sourceLocationCode: "A-01", destinationLocationCode: "B-01", qty: 3 })).toBeNull();
  });
});
