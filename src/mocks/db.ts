import type { Role } from "../constants/roles";
import type {
  AdjustmentRequestItem,
  ApprovalItem,
  AuditLogItem,
  DashboardMetric,
  InventoryTransactionItem,
  LocationItem,
  PickingListItem,
  ProductItem,
  ProductVariantItem,
  ReportItem,
  SkuItem,
  StockByLocationItem,
  StockOpnameSession,
  StockSummaryItem,
  UserItem,
  WarehouseItem
} from "../types/domain";

export const MOCK_PRODUCTS: ProductItem[] = [
  { id: "prd-1", name: "T-Shirt Basic", category: "Top", status: "ACTIVE" },
  { id: "prd-2", name: "Hoodie Urban", category: "Outer", status: "ACTIVE" },
  { id: "prd-3", name: "Jacket Utility", category: "Outer", status: "ACTIVE" },
  { id: "prd-4", name: "Polo Office", category: "Top", status: "INACTIVE" }
];

export const MOCK_VARIANTS: ProductVariantItem[] = [
  { id: "var-1", productId: "prd-1", productName: "T-Shirt Basic", variantName: "Black/M", size: "M", color: "Black", skuId: "sku-1", skuCode: "SKU-TSH-BLK-M", unit: "pcs" },
  { id: "var-2", productId: "prd-1", productName: "T-Shirt Basic", variantName: "White/L", size: "L", color: "White", skuId: "sku-2", skuCode: "SKU-TSH-WHT-L", unit: "pcs" },
  { id: "var-3", productId: "prd-2", productName: "Hoodie Urban", variantName: "Navy/XL", size: "XL", color: "Navy", skuId: "sku-3", skuCode: "SKU-HOO-NVY-XL", unit: "pcs" },
  { id: "var-4", productId: "prd-3", productName: "Jacket Utility", variantName: "Olive/M", size: "M", color: "Olive", skuId: "sku-4", skuCode: "SKU-JKT-OLV-M", unit: "pcs" }
];

export const MOCK_SKUS: SkuItem[] = [
  { id: "sku-1", code: "SKU-TSH-BLK-M", productName: "T-Shirt Basic", variantName: "Black / M", unit: "pcs" },
  { id: "sku-2", code: "SKU-TSH-WHT-L", productName: "T-Shirt Basic", variantName: "White / L", unit: "pcs" },
  { id: "sku-3", code: "SKU-HOO-NVY-XL", productName: "Hoodie Urban", variantName: "Navy / XL", unit: "pcs" },
  { id: "sku-4", code: "SKU-JKT-OLV-M", productName: "Jacket Utility", variantName: "Olive / M", unit: "pcs" }
];

export const MOCK_WAREHOUSES: WarehouseItem[] = [
  { id: "wh-1", code: "WH-A", name: "Gudang Alpha" },
  { id: "wh-2", code: "WH-B", name: "Gudang Bravo" }
];

export const MOCK_LOCATIONS: LocationItem[] = [
  { id: "loc-1", warehouseId: "wh-1", warehouseCode: "WH-A", locationCode: "A-01-R1", status: "ACTIVE", capacity: 500 },
  { id: "loc-2", warehouseId: "wh-1", warehouseCode: "WH-A", locationCode: "A-01-R2", status: "ACTIVE", capacity: 450 },
  { id: "loc-3", warehouseId: "wh-1", warehouseCode: "WH-A", locationCode: "A-02-R4", status: "ACTIVE", capacity: 380 },
  { id: "loc-4", warehouseId: "wh-2", warehouseCode: "WH-B", locationCode: "B-03-R1", status: "ACTIVE", capacity: 420 },
  { id: "loc-5", warehouseId: "wh-2", warehouseCode: "WH-B", locationCode: "B-03-R2", status: "HOLD", capacity: 300 }
];

export const MOCK_STOCK_SUMMARY: StockSummaryItem[] = [
  { skuId: "sku-1", skuCode: "SKU-TSH-BLK-M", productName: "T-Shirt Basic", totalQty: 432, activeLocations: 3, updatedAt: "2026-04-16 08:14" },
  { skuId: "sku-2", skuCode: "SKU-TSH-WHT-L", productName: "T-Shirt Basic", totalQty: 218, activeLocations: 2, updatedAt: "2026-04-16 08:12" },
  { skuId: "sku-3", skuCode: "SKU-HOO-NVY-XL", productName: "Hoodie Urban", totalQty: 96, activeLocations: 2, updatedAt: "2026-04-16 08:06" },
  { skuId: "sku-4", skuCode: "SKU-JKT-OLV-M", productName: "Jacket Utility", totalQty: 42, activeLocations: 1, updatedAt: "2026-04-16 08:02" }
];

export const MOCK_STOCK_BY_LOCATION: StockByLocationItem[] = [
  { skuId: "sku-1", skuCode: "SKU-TSH-BLK-M", locationCode: "A-01-R1", warehouseCode: "WH-A", qty: 212, status: "READY" },
  { skuId: "sku-1", skuCode: "SKU-TSH-BLK-M", locationCode: "A-01-R2", warehouseCode: "WH-A", qty: 145, status: "READY" },
  { skuId: "sku-1", skuCode: "SKU-TSH-BLK-M", locationCode: "B-03-R1", warehouseCode: "WH-B", qty: 75, status: "LOW" },
  { skuId: "sku-2", skuCode: "SKU-TSH-WHT-L", locationCode: "A-01-R2", warehouseCode: "WH-A", qty: 162, status: "READY" },
  { skuId: "sku-2", skuCode: "SKU-TSH-WHT-L", locationCode: "B-03-R1", warehouseCode: "WH-B", qty: 56, status: "LOW" },
  { skuId: "sku-3", skuCode: "SKU-HOO-NVY-XL", locationCode: "A-02-R4", warehouseCode: "WH-A", qty: 72, status: "READY" },
  { skuId: "sku-3", skuCode: "SKU-HOO-NVY-XL", locationCode: "B-03-R1", warehouseCode: "WH-B", qty: 24, status: "CRITICAL" },
  { skuId: "sku-4", skuCode: "SKU-JKT-OLV-M", locationCode: "A-02-R4", warehouseCode: "WH-A", qty: 42, status: "LOW" }
];

export const MOCK_DASHBOARD: Record<Role, DashboardMetric[]> = {
  SUPER_ADMIN: [
    { key: "inbound", label: "Inbound Hari Ini", value: "1,248 pcs", delta: "+8.2%", tone: "good" },
    { key: "outbound", label: "Outbound Hari Ini", value: "1,019 pcs", delta: "+5.9%", tone: "good" },
    { key: "approvals", label: "Approval Pending", value: "6", delta: "+2 tiket", tone: "warn" },
    { key: "sku", label: "SKU Aktif", value: "412", delta: "stabil", tone: "neutral" }
  ],
  PRODUKSI: [
    { key: "inbound_posted", label: "Inbound Diposting", value: "47 transaksi", delta: "+4 hari ini", tone: "good" },
    { key: "sku_processed", label: "SKU Diproses", value: "92", delta: "target tercapai", tone: "good" },
    { key: "active_lokasi", label: "Lokasi Tujuan Aktif", value: "19", delta: "online", tone: "neutral" },
    { key: "input_error", label: "Error Input", value: "2", delta: "-1 dari kemarin", tone: "warn" }
  ],
  GUDANG: [
    { key: "transfer", label: "Transfer Hari Ini", value: "53 line", delta: "+7.1%", tone: "good" },
    { key: "opname", label: "Stock Opname Aktif", value: "3 sesi", delta: "1 nearing close", tone: "warn" },
    { key: "discrepancy", label: "Discrepancy Besar", value: "4", delta: "butuh review", tone: "warn" },
    { key: "rack", label: "Lokasi Penuh", value: "8 rak", delta: "balancing", tone: "neutral" }
  ],
  DISTRIBUSI: [
    { key: "outbound_docs", label: "Outbound Diproses", value: "31 dokumen", delta: "+11.6%", tone: "good" },
    { key: "picking", label: "Picking Completion", value: "95.4%", delta: "+1.3%", tone: "good" },
    { key: "critical", label: "Stok Kritis SKU", value: "7", delta: "+2", tone: "warn" },
    { key: "picking_loc", label: "Lokasi Picking", value: "14", delta: "siap kirim", tone: "neutral" }
  ]
};

export const MOCK_INVENTORY_TRANSACTIONS: InventoryTransactionItem[] = [
  {
    id: "trx-1",
    transactionCode: "IN-2026-229",
    type: "INBOUND",
    status: "POSTED",
    createdBy: "Rina Produksi",
    createdAt: "2026-04-16 07:22",
    lines: [{ id: "line-1", skuId: "sku-1", skuCode: "SKU-TSH-BLK-M", destinationLocationCode: "A-01-R2", qty: 120 }]
  },
  {
    id: "trx-2",
    transactionCode: "OUT-2026-178",
    type: "OUTBOUND",
    status: "POSTED",
    createdBy: "Dimas Distribusi",
    createdAt: "2026-04-16 07:05",
    lines: [{ id: "line-2", skuId: "sku-2", skuCode: "SKU-TSH-WHT-L", sourceLocationCode: "B-03-R1", qty: 28 }]
  },
  {
    id: "trx-3",
    transactionCode: "TRF-2026-062",
    type: "TRANSFER",
    status: "POSTED",
    createdBy: "Budi Gudang",
    createdAt: "2026-04-16 06:44",
    lines: [{ id: "line-3", skuId: "sku-3", skuCode: "SKU-HOO-NVY-XL", sourceLocationCode: "A-02-R4", destinationLocationCode: "B-03-R1", qty: 12 }]
  }
];

export const MOCK_STOCK_OPNAME_SESSIONS: StockOpnameSession[] = [
  {
    id: "so-1",
    code: "SO-2026-0416-A",
    status: "SUBMITTED",
    createdBy: "Budi Gudang",
    createdAt: "2026-04-16 06:59",
    lines: [
      { skuCode: "SKU-TSH-BLK-M", locationCode: "A-01-R2", systemQty: 145, countedQty: 152, difference: 7, requiresApproval: true },
      { skuCode: "SKU-HOO-NVY-XL", locationCode: "B-03-R1", systemQty: 24, countedQty: 15, difference: -9, requiresApproval: true },
      { skuCode: "SKU-JKT-OLV-M", locationCode: "A-02-R4", systemQty: 42, countedQty: 41, difference: -1, requiresApproval: false }
    ]
  },
  {
    id: "so-2",
    code: "SO-2026-0415-C",
    status: "CLOSED",
    createdBy: "Sari Gudang",
    createdAt: "2026-04-15 16:33",
    lines: [{ skuCode: "SKU-JKT-OLV-M", locationCode: "A-02-R4", systemQty: 44, countedQty: 41, difference: -3, requiresApproval: false }]
  }
];

export const MOCK_APPROVALS: ApprovalItem[] = [
  {
    id: "apr-0103",
    sourceType: "STOCK_OPNAME",
    sourceCode: "SO-2026-0416-A",
    skuCode: "SKU-HOO-NVY-XL",
    locationCode: "B-03-R1",
    discrepancy: -9,
    requestedBy: "Budi Gudang",
    submittedAt: "2026-04-16 07:12",
    status: "PENDING"
  },
  {
    id: "apr-0104",
    sourceType: "STOCK_OPNAME",
    sourceCode: "SO-2026-0416-A",
    skuCode: "SKU-TSH-BLK-M",
    locationCode: "A-01-R2",
    discrepancy: 7,
    requestedBy: "Budi Gudang",
    submittedAt: "2026-04-16 07:20",
    status: "PENDING"
  },
  {
    id: "apr-0101",
    sourceType: "ADJUSTMENT",
    sourceCode: "ADJ-2026-033",
    skuCode: "SKU-JKT-OLV-M",
    locationCode: "A-02-R4",
    discrepancy: -3,
    requestedBy: "Sari Gudang",
    submittedAt: "2026-04-15 16:33",
    status: "APPROVED"
  }
];

export const MOCK_AUDIT_LOGS: AuditLogItem[] = [
  { id: "log-8012", module: "Approval", action: "Approve discrepancy SO-2026-0416-A", actor: "Nero Admin", createdAt: "2026-04-16 07:40", ip: "10.20.3.11" },
  { id: "log-8011", module: "Inventory Inbound", action: "Create inbound IN-2026-229", actor: "Rina Produksi", createdAt: "2026-04-16 07:22", ip: "10.20.8.44" },
  { id: "log-8010", module: "Inventory Outbound", action: "Post outbound OUT-2026-178", actor: "Dimas Distribusi", createdAt: "2026-04-16 07:05", ip: "10.20.4.99" },
  { id: "log-8009", module: "Stock Opname", action: "Submit stock opname SO-2026-0416-A", actor: "Budi Gudang", createdAt: "2026-04-16 06:59", ip: "10.20.1.17" }
];

export const MOCK_PICKING_LIST: PickingListItem[] = [
  { id: "pick-1", outboundCode: "OUT-2026-178", skuCode: "SKU-TSH-WHT-L", locationCode: "B-03-R1", qty: 28, status: "OPEN" },
  { id: "pick-2", outboundCode: "OUT-2026-179", skuCode: "SKU-TSH-BLK-M", locationCode: "A-01-R1", qty: 30, status: "PICKED" }
];

export const MOCK_ADJUSTMENT_REQUESTS: AdjustmentRequestItem[] = [
  { id: "adj-1", skuCode: "SKU-HOO-NVY-XL", locationCode: "B-03-R1", requestedQty: -4, reason: "Barang rusak saat handling", status: "PENDING", submittedAt: "2026-04-16 08:17" },
  { id: "adj-2", skuCode: "SKU-TSH-WHT-L", locationCode: "A-01-R2", requestedQty: 3, reason: "Temuan box tambahan", status: "APPROVED", submittedAt: "2026-04-15 15:04" }
];

export const MOCK_USERS: UserItem[] = [
  { id: "usr-1", name: "Nero Admin", email: "nero@factory.local", role: "SUPER_ADMIN", status: "ACTIVE" },
  { id: "usr-2", name: "Rina Produksi", email: "rina@factory.local", role: "PRODUKSI", status: "ACTIVE" },
  { id: "usr-3", name: "Budi Gudang", email: "budi@factory.local", role: "GUDANG", status: "ACTIVE" },
  { id: "usr-4", name: "Dimas Distribusi", email: "dimas@factory.local", role: "DISTRIBUSI", status: "ACTIVE" }
];

export const MOCK_REPORTS: ReportItem[] = [
  { id: "rep-1", reportType: "INVENTORY_MOVEMENT", generatedAt: "2026-04-16 08:20", summary: "Mutasi 24 jam: inbound +1,248 / outbound -1,019" },
  { id: "rep-2", reportType: "STOCK_DISCREPANCY", generatedAt: "2026-04-16 08:20", summary: "Discrepancy besar: 2 item pending approval" },
  { id: "rep-3", reportType: "LOCATION_STOCKS", generatedAt: "2026-04-16 08:20", summary: "WH-A memiliki utilisasi 72% dari total kapasitas" }
];
