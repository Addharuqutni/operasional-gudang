import { Injectable } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import type { CurrentActor } from "./types";
import type { 
  UpsertStockOpnameLinesDto 
} from "./dto/stock-opname.dto";

@Injectable()
export class StockOpnameService {
  constructor(private readonly store: DataStoreService) {}

  createStockOpname(actor: CurrentActor, ip: string) {
    return this.store.createStockOpname(actor, ip);
  }

  listStockOpnameSessions() {
    return this.store.listStockOpnameSessions();
  }

  getStockOpnameSession(id: string) {
    return this.store.getStockOpnameSession(id);
  }

  upsertStockOpnameLines(id: string, lines: any[]) {
    return this.store.upsertStockOpnameLines(id, lines);
  }

  submitStockOpname(id: string, actor: CurrentActor, ip: string) {
    return this.store.submitStockOpname(id, actor, ip);
  }

  closeStockOpname(id: string, actor: CurrentActor, ip: string) {
    return this.store.closeStockOpname(id, actor, ip);
  }

  listStockOpnameDiscrepancies(id: string) {
    return this.store.listStockOpnameDiscrepancies(id);
  }
}
