import { Controller, Get } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import { RequireAnyPermission } from "./common/permission.decorator";

@Controller("api/reports")
export class ReportsController {
  constructor(private readonly store: DataStoreService) {}

  @Get("inventory-movement")
  @RequireAnyPermission("reports:view")
  inventoryMovement() {
    return this.store.reportsInventoryMovement();
  }

  @Get("stock-discrepancies")
  @RequireAnyPermission("reports:view")
  stockDiscrepancies() {
    return this.store.reportsStockDiscrepancies();
  }

  @Get("location-stocks")
  @RequireAnyPermission("reports:view")
  locationStocks() {
    return this.store.reportsLocationStocks();
  }
}
