import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type {
  InboundPayload,
  InventoryTransactionItem,
  OutboundPayload,
  PickingListItem,
  TransferPayload
} from "../../types/domain";

export const inventoryRepository = {
  createInbound(payload: InboundPayload): Promise<ApiResult<{ transactionCode: string }>> {
    return withMockFallback(
      () => apiRequest<{ transactionCode: string }>({ path: "/api/inventory/inbound", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createInbound(payload),
      "inventory.inbound"
    );
  },

  createOutbound(payload: OutboundPayload): Promise<ApiResult<{ transactionCode: string }>> {
    return withMockFallback(
      () => apiRequest<{ transactionCode: string }>({ path: "/api/inventory/outbound", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createOutbound(payload),
      "inventory.outbound"
    );
  },

  createTransfer(payload: TransferPayload): Promise<ApiResult<{ transactionCode: string }>> {
    return withMockFallback(
      () => apiRequest<{ transactionCode: string }>({ path: "/api/inventory/transfer", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createTransfer(payload),
      "inventory.transfer"
    );
  },

  transactions(): Promise<ApiResult<InventoryTransactionItem[]>> {
    return withMockFallback(
      () => apiRequest<InventoryTransactionItem[]>({ path: "/api/inventory/transactions", method: "GET" }),
      () => mockApi.inventoryTransactions(),
      "inventory.transactions"
    );
  },

  inboundHistory(): Promise<ApiResult<InventoryTransactionItem[]>> {
    return withMockFallback(
      () => apiRequest<InventoryTransactionItem[]>({ path: "/api/inventory/transactions?type=inbound", method: "GET" }),
      () => mockApi.inboundHistory(),
      "inventory.inboundHistory"
    );
  },

  outboundHistory(): Promise<ApiResult<InventoryTransactionItem[]>> {
    return withMockFallback(
      () => apiRequest<InventoryTransactionItem[]>({ path: "/api/inventory/transactions?type=outbound", method: "GET" }),
      () => mockApi.outboundHistory(),
      "inventory.outboundHistory"
    );
  },

  pickingList(): Promise<ApiResult<PickingListItem[]>> {
    return withMockFallback(
      () => apiRequest<PickingListItem[]>({ path: "/api/inventory/picking-list", method: "GET" }),
      () => mockApi.pickingList(),
      "inventory.pickingList"
    );
  }
};
