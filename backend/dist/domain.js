"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DISCREPANCY_APPROVAL_THRESHOLD = exports.ROLE_PERMISSIONS = exports.ROLE_LABEL = void 0;
exports.ROLE_LABEL = {
    SUPER_ADMIN: "Super Admin",
    PRODUKSI: "User Produksi",
    GUDANG: "User Gudang",
    DISTRIBUSI: "User Distribusi"
};
exports.ROLE_PERMISSIONS = {
    SUPER_ADMIN: [
        "dashboard:view",
        "stocks:view",
        "inbound:create",
        "outbound:create",
        "transfer:create",
        "stock_opname:create",
        "stock_opname:review",
        "discrepancy:review",
        "approval:review",
        "audit:view",
        "reports:view",
        "master:product:view",
        "master:variant:view",
        "master:warehouse:view",
        "master:user:view",
        "master:role:view",
        "inventory_transactions:view",
        "history:inbound:view",
        "history:outbound:view",
        "picking:view",
        "sku_lookup:view",
        "rack_assignment:view",
        "adjustment_request:create",
        "profile:view",
        "profile:update"
    ],
    PRODUKSI: [
        "dashboard:view",
        "inbound:create",
        "history:inbound:view",
        "sku_lookup:view",
        "stocks:view",
        "profile:view",
        "profile:update"
    ],
    GUDANG: [
        "dashboard:view",
        "stocks:view",
        "transfer:create",
        "stock_opname:create",
        "stock_opname:review",
        "discrepancy:review",
        "approval:review",
        "rack_assignment:view",
        "adjustment_request:create",
        "sku_lookup:view",
        "profile:view",
        "profile:update"
    ],
    DISTRIBUSI: [
        "dashboard:view",
        "outbound:create",
        "picking:view",
        "history:outbound:view",
        "sku_lookup:view",
        "stocks:view",
        "profile:view",
        "profile:update"
    ]
};
exports.DISCREPANCY_APPROVAL_THRESHOLD = 5;
