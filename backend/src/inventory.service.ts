import { Injectable } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import type { CurrentActor } from "./types";
import type { Permission, Role } from "./domain";
import {
  AdjustmentRequestDto,
  InboundDto,
  InventoryTransactionsQueryDto,
  OutboundDto,
  TransferDto
} from "./dto/inventory.dto";

@Injectable()
export class InventoryService {
  constructor(private readonly store: DataStoreService) {}

  createInbound(payload: InboundDto, actor: CurrentActor, ip: string) {
    return this.store.createInbound(payload, actor, ip);
  }

  createOutbound(payload: OutboundDto, actor: CurrentActor, ip: string) {
    return this.store.createOutbound(payload, actor, ip);
  }

  createTransfer(payload: TransferDto, actor: CurrentActor, ip: string) {
    return this.store.createTransfer(payload, actor, ip);
  }

  createAdjustmentRequest(payload: AdjustmentRequestDto, actor: CurrentActor, ip: string) {
    return this.store.createAdjustmentRequest(payload, actor, ip);
  }

  listAdjustmentRequests() {
    return this.store.listAdjustmentRequests();
  }

  async hasPermissionForRole(role: Role, permission: Permission) {
    return this.store.hasPermissionForRole(role, permission);
  }

  listTransactions(type?: string) {
    return this.store.listTransactions(type);
  }

  getTransactionById(id: string, role: Role) {
    return this.store.getTransactionById(id, role);
  }

  listPickingList() {
    return this.store.listPickingList();
  }
}
