import { Controller, Get, Param } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import { RequireAnyPermission } from "./common/permission.decorator";

@Controller("api")
export class StocksController {
  constructor(private readonly store: DataStoreService) {}

  @Get("stocks")
  @RequireAnyPermission("stocks:view", "sku_lookup:view")
  stocksByLocation() {
    return this.store.getStocksByLocation();
  }

  @Get("stocks/summary")
  @RequireAnyPermission("stocks:view", "sku_lookup:view")
  stocksSummary() {
    return this.store.getStocksSummary();
  }

  @Get("skus/:id/stocks")
  @RequireAnyPermission("stocks:view", "sku_lookup:view")
  skuStocks(@Param("id") skuId: string) {
    return this.store.getSkuStocks(skuId);
  }
}
