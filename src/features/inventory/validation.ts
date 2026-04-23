import type { OutboundLinePayload } from "../../types/domain";
import type { StockByLocationItem } from "../../types/domain";

export function validateInbound(payload: { skuId: string; locationId: string; qty: number }) {
  if (!payload.skuId) {
    return "SKU wajib dipilih.";
  }
  if (!payload.locationId) {
    return "Lokasi tujuan wajib dipilih.";
  }
  if (!Number.isFinite(payload.qty) || payload.qty < 1) {
    return "Quantity inbound harus lebih dari 0.";
  }
  return null;
}

export function validateOutbound(lines: OutboundLinePayload[], stocks: StockByLocationItem[]) {
  if (!lines.length) {
    return "Minimal satu line outbound wajib diisi.";
  }

  for (const line of lines) {
    if (!line.skuId || !line.sourceLocationCode || line.qty < 1) {
      return "Semua line outbound harus memiliki SKU, source location, dan qty valid.";
    }

    const sourceStock = stocks.find(
      (stock) => stock.skuId === line.skuId && stock.locationCode === line.sourceLocationCode
    );

    if (!sourceStock) {
      return `Source location ${line.sourceLocationCode} tidak valid untuk SKU terkait.`;
    }

    if (line.qty > sourceStock.qty) {
      return `Qty ${line.qty} melebihi stok lokasi ${line.sourceLocationCode} (${sourceStock.qty}).`;
    }
  }

  return null;
}

export function validateTransfer(payload: {
  skuId: string;
  sourceLocationCode: string;
  destinationLocationCode: string;
  qty: number;
}) {
  if (!payload.skuId) {
    return "SKU wajib dipilih.";
  }
  if (!payload.sourceLocationCode || !payload.destinationLocationCode) {
    return "Source dan destination wajib dipilih.";
  }
  if (payload.sourceLocationCode === payload.destinationLocationCode) {
    return "Source dan destination tidak boleh sama.";
  }
  if (!Number.isFinite(payload.qty) || payload.qty < 1) {
    return "Quantity transfer harus lebih dari 0.";
  }
  return null;
}
