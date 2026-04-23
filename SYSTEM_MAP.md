# Project Summary
- Tujuan aplikasi: sistem operasional gudang berbasis role (SUPER_ADMIN, PRODUKSI, GUDANG, DISTRIBUSI) untuk login, dashboard, master data, inbound/outbound/transfer, stock opname, approval, audit log, dan laporan ringkas.
- Tech stack utama: Frontend React 18 + Vite + TypeScript + React Router + Zustand + Tailwind; Backend NestJS 10 + TypeScript + Drizzle ORM + PostgreSQL + bcrypt + helmet + throttler.
- DB/Integrasi penting: PostgreSQL (via `drizzle-orm/node-postgres`), fallback mock API di frontend (`VITE_USE_MOCK_FALLBACK`), tidak ada queue broker.
- Pola arsitektur singkat: monorepo ringan 2 app (`src` frontend, `backend/src` API). Backend memakai Middleware (request-id/log) -> Guard -> Controller -> (Service tipis) -> `DataStoreService` (business + query). Frontend memakai Page -> Repository -> `apiRequest`.

# Core Logic Flow (Function-Level Flowchart)
- `UI /login (LoginPage.handleSubmit)` -> `Client[authRepository.login]` -> `Route/Handler[POST /api/auth/login -> AuthController.login]` -> `Service[AuthService.login]` -> `Repo/Query[DataStoreService.login]` -> `DB[users, roles, login_logs]`
- `UI Dashboard (DashboardPage load)` -> `Client[dashboardRepository.summary + stocksRepository.summary + approvalsRepository.list]` -> `Route/Handler[DashboardController.summary, StocksController.stocksSummary, ApprovalsController.list]` -> `Service[- / direct DataStore]` -> `Repo/Query[dashboardSummary/getStocksSummary/listApprovals]` -> `DB[skus, sku_location_stocks, adjustment_approvals, picking_list_items]`
- `UI Outbound (OutboundPage.handleSubmit)` -> `Client[inventoryRepository.createOutbound]` -> `Route/Handler[POST /api/inventory/outbound -> InventoryController.createOutbound]` -> `Service[InventoryService.createOutbound]` -> `Repo/Query[DataStoreService.createOutbound]` -> `DB[inventory_transactions, inventory_transaction_lines, picking_list_items, sku_location_stocks]`
- `UI Transfer (TransferPage.handleSubmit)` -> `Client[inventoryRepository.createTransfer]` -> `Route/Handler[POST /api/inventory/transfer -> InventoryController.createTransfer]` -> `Service[InventoryService.createTransfer]` -> `Repo/Query[DataStoreService.createTransfer]` -> `DB[inventory_transactions, inventory_transaction_lines, sku_location_stocks]`
- `UI Approval Queue (ApprovalQueuePage.handleAction)` -> `Client[approvalsRepository.approve/reject]` -> `Route/Handler[POST /api/approvals/:id/approve|reject -> ApprovalsController.approve/reject]` -> `Service[- / direct DataStore]` -> `Repo/Query[DataStoreService.approve/reject + reconcileLine]` -> `DB[adjustment_approvals, stock_opname_lines, inventory_transactions, inventory_transaction_lines, sku_location_stocks]`
- `UI Stock Opname Submit (StockOpnamePage.handleSubmitSession)` -> `Client[stockOpnameRepository.submit]` -> `Route/Handler[POST /api/stock-opnames/:id/submit -> StockOpnameController.submit]` -> `Service[StockOpnameService.submitStockOpname]` -> `Repo/Query[DataStoreService.submitStockOpname]` -> `DB[stock_opname_sessions, stock_opname_lines, adjustment_approvals (+ reconciliation transaksi bila tidak butuh approval)]`
- `UI Master Product CRUD (ProductMasterPage.handleCreate/Update/Delete)` -> `Client[mastersRepository.createProduct/updateProduct/deleteProduct]` -> `Route/Handler[MastersController.createProduct/updateProduct/deleteProduct]` -> `Service[- / direct DataStore]` -> `Repo/Query[DataStoreService.createProduct/updateProduct/deleteProduct]` -> `DB[products (+ cek relasi product_variants), audit_logs]`

# Clean Tree
```text
.
├─ src/
│  ├─ main.tsx
│  ├─ app/
│  │  ├─ App.tsx
│  │  ├─ app-routes.tsx
│  │  └─ layout/app-shell.tsx
│  ├─ api/
│  │  ├─ client.ts
│  │  ├─ config.ts
│  │  ├─ errors.ts
│  │  ├─ fallback.ts
│  │  └─ repositories/*.ts
│  ├─ features/
│  │  ├─ auth/ (access, guards, login-page)
│  │  ├─ dashboard/pages/dashboard-page.tsx
│  │  ├─ inventory/pages/*.tsx
│  │  ├─ opname/pages/*.tsx
│  │  ├─ approvals/pages/approval-queue-page.tsx
│  │  ├─ masters/pages/*.tsx
│  │  ├─ reports/pages/reports-page.tsx
│  │  ├─ audit/pages/audit-logs-page.tsx
│  │  ├─ stocks/pages/*.tsx
│  │  └─ shared/(hooks,components,pages)
│  ├─ store/*.ts
│  ├─ mocks/(db.ts, mock-api.ts)
│  ├─ constants/*.ts
│  ├─ types/*.ts
│  └─ test/*.test.ts(x)
├─ backend/
│  ├─ src/
│  │  ├─ main.ts
│  │  ├─ app.module.ts
│  │  ├─ *.controller.ts
│  │  ├─ auth.service.ts
│  │  ├─ inventory.service.ts
│  │  ├─ stock-opname.service.ts
│  │  ├─ data.store.ts
│  │  ├─ domain.ts
│  │  ├─ common/*.ts
│  │  ├─ dto/*.ts
│  │  └─ db/(client.ts, schema.ts, migrate.ts, seed.ts, reset.ts)
│  ├─ drizzle/
│  │  ├─ 0000_*.sql ... 0003_*.sql
│  │  └─ meta/*.json
│  ├─ drizzle.config.ts
│  ├─ docker-compose.yml
│  └─ package.json
├─ package.json
├─ vite.config.ts
├─ tailwind.config.ts
└─ tsconfig.json
```

# Module Map (The Chapters)
| File | Fungsi/Class publik utama | Peran modul |
|---|---|---|
| `src/main.tsx` | bootstrap React root | Entry point frontend. |
| `src/app/App.tsx` | `App` | Wrapper `BrowserRouter`, error boundary, dan toast viewport. |
| `src/app/app-routes.tsx` | `AppRoutes`, `withPermission`, `withSuperAdmin` | Peta route + guard RBAC frontend. |
| `src/features/auth/guards.tsx` | `RequireAuth`, `RequirePermission`, `RequireRole` | Proteksi route berdasarkan auth, permission, role. |
| `src/store/auth-store.ts` | `useAuthStore` | Persist sesi user + helper permission check. |
| `src/api/client.ts` | `apiRequest` | HTTP client utama, injeksi bearer token dari localStorage, normalize error 401 logout. |
| `src/api/fallback.ts` | `withMockFallback` | Fallback ke mock API jika API gagal & flag aktif. |
| `src/api/repositories/auth-repository.ts` | `login`, `me`, `logout` | Gateway auth dari UI ke backend/mock. |
| `src/api/repositories/inventory-repository.ts` | `createInbound`, `createOutbound`, `createTransfer`, `transactions`, `inboundHistory`, `outboundHistory`, `pickingList` | Gateway operasi inventaris. |
| `src/api/repositories/masters-repository.ts` | CRUD product/variant/warehouse/location/user + role-permissions + adjustment | Gateway master data dan adjustment request. |
| `src/api/repositories/approvals-repository.ts` | `list`, `approve`, `reject` | Gateway antrian approval. |
| `src/api/repositories/stock-opname-repository.ts` | `sessions`, `submit` | Gateway sesi stock opname. |
| `src/features/shared/hooks/use-async-resource.ts` | `useAsyncResource` | Hook loader standar dengan state loading/error/warning/reload. |
| `src/features/auth/pages/login-page.tsx` | `LoginPage`, `handleSubmit` | Trigger login dan simpan sesi ke store. |
| `src/features/dashboard/pages/dashboard-page.tsx` | `DashboardPage` | Orkestrasi multi-panel dashboard sesuai role. |
| `src/features/inventory/pages/outbound-page.tsx` | `OutboundPage`, `handleSubmit` | UI outbound multi-line + validasi stok frontend. |
| `src/features/approvals/pages/approval-queue-page.tsx` | `ApprovalQueuePage`, `handleAction` | Review approve/reject approval pending. |
| `src/features/masters/pages/product-master-page.tsx` | `ProductMasterPage`, `handleCreate/Update/Delete` | UI CRUD product master. |
| `src/features/opname/pages/stock-opname-page.tsx` | `StockOpnamePage`, `handleSubmitSession` | Submit sesi stock opname untuk proses approval/rekonsiliasi. |
| `src/mocks/mock-api.ts` | object `mockApi` (berbagai method domain) | Simulasi backend in-memory saat fallback aktif. |
| `backend/src/main.ts` | `bootstrap`, `parseAllowedOrigins` | Entry point NestJS + CORS + helmet + validation pipe + error filter. |
| `backend/src/app.module.ts` | `AppModule` | Registrasi controller/service/guard global (throttler + permission guard) + request context middleware. |
| `backend/src/common/request-context.middleware.ts` | `RequestContextMiddleware.use` | Menambah `X-Request-Id` dan access logging per request. |
| `backend/src/common/openapi.ts` | `setupOpenApi` | Inisialisasi dokumentasi API (`/api/docs`, `/api/docs-json`). |
| `backend/src/common/error-codes.ts` | `ERROR_CODES` | Standardisasi kode error agar konsisten lintas layer API. |
| `backend/src/common/permission.guard.ts` | `PermissionGuard.canActivate` | Baseline auth untuk semua route `/api` (kecuali endpoint publik) + validasi role/permission berbasis metadata. |
| `backend/src/auth.controller.ts` | `login`, `refresh`, `me`, `logout` | Endpoint auth API. |
| `backend/src/auth.service.ts` | `login`, `meByToken`, `logoutByToken` | Service auth tipis delegasi ke store. |
| `backend/src/inventory.controller.ts` | `createInbound/outbound/transfer`, `createAdjustmentRequest`, `transactions`, `transactionById`, `pickingList` | Endpoint inventaris + scope enforcement transaksi per role. |
| `backend/src/inventory.service.ts` | method delegasi inventaris | Service inventaris tipis delegasi ke store. |
| `backend/src/stock-opname.controller.ts` | `create`, `sessions`, `sessionById`, `upsertLines`, `submit`, `close`, `discrepancies` | Endpoint stock opname lifecycle. |
| `backend/src/stock-opname.service.ts` | method delegasi stock opname | Service stock opname tipis delegasi ke store. |
| `backend/src/masters.controller.ts` | endpoint list + CRUD master + update role permissions | Endpoint master data & admin operations. |
| `backend/src/approvals.controller.ts` | `list`, `byId`, `approve`, `reject` | Endpoint approval (approve/reject dibatasi SUPER_ADMIN). |
| `backend/src/dashboard.controller.ts` | `summary`, `fastMoving`, `slowMoving` | Endpoint dashboard analytics. |
| `backend/src/stocks.controller.ts` | `stocksByLocation`, `stocksSummary`, `skuStocks` | Endpoint query stok. |
| `backend/src/reports.controller.ts` | `inventoryMovement`, `stockDiscrepancies`, `locationStocks` | Endpoint laporan ringkas. |
| `backend/src/audit.controller.ts` | `list`, `byId` | Endpoint audit log. |
| `backend/src/data.store.ts` | `DataStoreService` (puluhan method domain) | Pusat business logic + query Drizzle + audit trail + session memory + seed runtime. |
| `backend/src/db/client.ts` | `db`, `pool` | Koneksi PostgreSQL untuk Drizzle. |
| `backend/src/db/schema.ts` | definisi tabel/index/enum | Skema database utama sistem gudang. |
| `backend/src/dto/pagination.dto.ts` | `PaginationQueryDto` | Validasi query pagination (`offset`, `limit`) endpoint list. |
| `backend/src/db/migrate.ts` | `runMigrations` | Runner migrasi Drizzle. |
| `backend/src/db/seed.ts` | `seedCoreDatabase` | Seed role/permission/super-admin. |
| `backend/src/db/reset.ts` | `resetDatabase` | Truncate seluruh tabel lalu seed ulang. |
| `backend/drizzle/*.sql` | migration scripts | Snapshot migrasi SQL hasil Drizzle Kit. |
| `backend/scripts/pentest-basic.ps1` | `Invoke-TestRequest`, assertions suite | Script security regression otomatis untuk auth/RBAC/CORS/header/rate-limit. |

# Data & Config
- Lokasi `.env*` / config utama:
- Root: `.env`, `.env.example`, `vite.config.ts`, `tailwind.config.ts`, `tsconfig*.json`.
- Backend: `backend/.env`, `backend/.env.example`, `backend/drizzle.config.ts`, `backend/docker-compose.yml`.
- Variabel penting terdeteksi: `VITE_API_BASE_URL`, `VITE_USE_MOCK_FALLBACK`, `DATABASE_URL`, `PORT`, `FRONTEND_ORIGIN`, `AUTH_SESSION_TTL_MS`, `DB_DEFAULT_USER_PASSWORD`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_NAME`, `SUPER_ADMIN_PASSWORD`, `ENABLE_SWAGGER`.
- Skema data singkat (inti + relasi):
- `roles` 1..* `users` (via `users.defaultRoleId`) dan M..N ke `permissions` (via `role_permissions`).
- `products` 1..* `product_variants` 1..1 `skus`.
- `warehouses` 1..* `locations`.
- `skus` M..N `locations` via `sku_location_stocks` (qty per lokasi).
- `inventory_transactions` 1..* `inventory_transaction_lines`; outbound menghasilkan `picking_list_items`.
- `stock_opname_sessions` 1..* `stock_opname_lines`; discrepancy besar/adjustment masuk `adjustment_approvals`.
- `audit_logs` dan `login_logs` untuk jejak aktivitas.
- Lokasi migration/seed:
- Migration SQL: `backend/drizzle/*.sql`.
- Runner migration: `backend/src/db/migrate.ts`.
- Seed/reset: `backend/src/db/seed.ts`, `backend/src/db/reset.ts`.
- Folder output/runtime artifacts:
- Build output: `dist/`, `backend/dist/`.
- Dependency cache: `node_modules/`, `backend/node_modules/`.
- Runtime logs sementara: `backend/tmp-startdev-*.log`.
- Runtime API docs: `/api/docs` dan `/api/docs-json` (aktif default non-production, atau paksa dengan `ENABLE_SWAGGER=true`).

# External Integrations
- PostgreSQL (`pg` + Drizzle) dipanggil dari `backend/src/db/client.ts`, digunakan luas di `backend/src/data.store.ts`.
- HTTP API internal frontend->backend lewat `fetch` di `src/api/client.ts`.
- Mock integration internal (`src/mocks/mock-api.ts`) aktif via `withMockFallback` untuk mode degradasi.
- Queue/message broker: Not found.
- Third-party external API call (ke layanan internet lain): Not found.

# Risks / Blind Spots
- `backend/src/data.store.ts` sangat besar (single-file business core); ada risiko coupling tinggi dan titik gagal terpusat.
- Sebagian flow role/permission dipengaruhi seed runtime (`seedIfNeeded`) dan cache permission (`rolePermissionCache`), sehingga state awal bergantung kondisi DB saat boot.
- Frontend fallback mock dapat menyamarkan kegagalan backend/konfigurasi saat testing manual (`VITE_USE_MOCK_FALLBACK=true`).
- Beberapa endpoint read memanggil agregasi dari query terpisah (mis. `listTransactions` + join lanjutan), sehingga peta ini menyorot alur logis, bukan rencana query SQL rinci per DB engine.
- Dynamic behavior dari environment (`FRONTEND_ORIGIN`, session TTL, kredensial seed) tidak bisa dipastikan nilainya dari repository saja.
