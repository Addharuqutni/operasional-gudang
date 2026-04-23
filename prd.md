# Product Requirements Document (PRD) Komprehensif

## Sistem Dashboard Gudang Internal Pabrik Pakaian

**Versi:** 1.0  
**Status:** Integrated Architecture PRD  
**Tanggal:** 2026-04-15  
**Disusun oleh:** Nero

---

# 1. Executive Summary

## 1.1 Latar Belakang
Pabrik pakaian memiliki kompleksitas inventaris yang tinggi karena satu model produk dapat memiliki banyak kombinasi warna, ukuran, dan lokasi penyimpanan. Dalam operasional gudang nyata, satu SKU dapat tersebar di beberapa lokasi aktif, mengalami perpindahan internal, dihitung ulang saat stock opname, dan dikeluarkan untuk distribusi. Jika proses ini tidak dikelola secara sistematis, risiko yang muncul meliputi selisih stok, kehilangan jejak transaksi, keterlambatan distribusi, dan lemahnya visibilitas operasional.

Sistem yang dibutuhkan adalah dashboard gudang internal berbasis web yang menggabungkan manajemen stok, kontrol akses, audit log, dashboard operasional, dan fondasi arsitektur yang siap dikembangkan lebih lanjut.

## 1.2 Problem Statement
Permasalahan utama yang ingin diselesaikan:
- pencatatan stok tidak konsisten
- stok sulit dilacak per SKU dan lokasi
- tidak ada jejak transaksi yang kuat
- stock opname sulit direkonsiliasi dengan tertib
- dashboard monitoring belum mendukung keputusan operasional cepat
- kontrol akses user belum cukup granular

## 1.3 Proposed Solution
Membangun sistem dashboard gudang internal berbasis web yang mencakup:
- master data produk, varian, SKU, gudang, dan lokasi rak
- transaksi inbound, outbound, transfer, adjustment, dan stock opname reconciliation
- stok operasional berbasis SKU x lokasi
- role-based access control (RBAC)
- approval flow untuk discrepancy besar
- dashboard dan laporan operasional
- fondasi frontend, backend, database, dan API yang konsisten

## 1.4 Success Criteria
Sistem dianggap berhasil bila pada fase awal mampu:
- mencatat 100% transaksi stok melalui sistem
- menampilkan stok per SKU dan per lokasi secara akurat
- menjaga audit trail untuk transaksi dan approval
- mendukung stock opname dan discrepancy handling
- membatasi akses user sesuai peran
- menyediakan dashboard operasional yang dapat ditindaklanjuti

---

# 2. Scope, Goals, and Non-Goals

## 2.1 Goals
- meningkatkan akurasi dan visibilitas inventaris
- menyediakan sistem operasional gudang yang tertib
- menurunkan risiko selisih stok tanpa jejak
- mempercepat proses inbound, outbound, dan stock opname
- membangun fondasi sistem yang siap dikembangkan

## 2.2 Non-Goals pada Core V1
- integrasi ERP penuh
- integrasi akuntansi detail
- mobile native app
- forecasting berbasis AI
- multi tenant SaaS
- workflow approval lintas departemen yang kompleks

## 2.3 Scope Strategy
### Core V1
- product, variant, SKU master
- warehouse dan location master
- inbound
- outbound
- transfer stok
- stock opname
- approval discrepancy besar
- RBAC dasar
- audit log dasar
- dashboard monitoring dasar

### V1.5
- notifikasi stok minimum
- dead stock analytics
- status barang rusak / hold / return
- barcode flow yang lebih matang

### V2
- multi gudang aktif penuh
- forecasting stok
- integrasi produksi lebih dalam
- integrasi distribusi yang lebih lengkap
- workflow mobile yang lebih luas

---

# 3. Users, Roles, and Access Model

## 3.1 User Roles
### Super Admin
Memiliki kontrol penuh atas sistem.

Hak utama:
- kelola user, role, dan permission
- kelola master data
- akses dashboard dan laporan penuh
- review approval discrepancy besar
- akses audit logs

### User Produksi (Inbound)
Memasukkan hasil produksi ke sistem.

Hak utama:
- input barang masuk
- melihat riwayat inbound milik sendiri
- mencari SKU

### User Gudang
Mengelola penempatan lokasi, transfer stok, dan stock opname.

Hak utama:
- rack assignment
- transfer stok
- stock opname
- adjustment kecil sesuai threshold
- mengajukan approval untuk discrepancy besar

### User Distribusi (Outbound)
Mengelola pengeluaran barang.

Hak utama:
- membuat outbound transaction
- melihat picking list
- melihat riwayat outbound
- memilih source location untuk pengambilan stok

## 3.2 RBAC Principle
Akses dibatasi bukan hanya lewat menu, tetapi juga pada level aksi dan endpoint:
- view
- create
- update
- delete terbatas
- approve tertentu
- export tertentu

Schema sistem mendukung multi-role di masa depan, walau UX awal dapat tetap sederhana.

---

# 4. Business and Inventory Logic

## 4.1 Inventory Principles
- transaction log adalah source of truth
- snapshot operasional dipakai untuk baca cepat
- satu SKU dapat berada di banyak lokasi aktif sekaligus
- stok harus dapat dibaca per SKU, per lokasi, dan total agregat
- perubahan stok tidak boleh melalui edit angka langsung tanpa transaksi

## 4.2 Stock Balance Principle
`Stock Balance` diposisikan sebagai konsep bisnis. Pada implementasi teknis, snapshot utama direpresentasikan oleh stok aktif per kombinasi SKU x lokasi.

## 4.3 Rack Assignment Principle
Pada Core V1, rack assignment tidak dibuat sebagai entitas transaksi terpisah. Flow ini direpresentasikan sebagai:
- inbound langsung ke lokasi final, atau
- transfer ke lokasi target

Pendekatan ini dipilih agar model inventaris tetap sederhana dan tidak ganda.

## 4.4 Approval Principle
- discrepancy kecil dapat direkonsiliasi langsung oleh User Gudang
- discrepancy besar wajib approval Super Admin
- threshold awal yang direkomendasikan: lebih dari 5 pcs per SKU per lokasi
- approval yang disetujui memicu reconciliation transaction

---

# 5. Domain Model

## 5.1 Core Business Entities
- Product
- Product Variant
- SKU
- Warehouse
- Location
- SKU Location Stock
- Inventory Transaction
- Inventory Transaction Line
- Stock Opname Session
- Stock Opname Line
- Adjustment Approval
- User
- Role
- Permission
- Audit Log
- Login Log

## 5.2 Relasi Inti
- satu Product memiliki banyak Variant
- pada Core V1, satu Variant memiliki satu SKU
- satu SKU dapat memiliki stok di banyak Location
- satu Inventory Transaction memiliki banyak line
- satu Stock Opname Session memiliki banyak line
- satu discrepancy besar dapat memicu approval

---

# 6. User Flows

## 6.1 Inbound Flow
1. User Produksi login
2. membuka halaman input inbound
3. mencari atau scan SKU
4. memilih lokasi tujuan
5. memasukkan quantity
6. submit transaksi inbound
7. backend mencatat transaksi dan update snapshot stok
8. audit log disimpan

## 6.2 Outbound Flow
1. User Distribusi membuka halaman outbound
2. mencari SKU
3. sistem menampilkan distribusi stok per lokasi
4. user memilih satu atau beberapa source location
5. user menyusun outbound line items
6. submit transaksi outbound
7. backend memvalidasi stok per lokasi
8. transaksi diposting dan snapshot stok diperbarui

## 6.3 Transfer Flow
1. User Gudang memilih SKU
2. melihat stok source location
3. memilih destination location
4. memasukkan quantity
5. submit transfer
6. backend memproses perpindahan stok antar lokasi

## 6.4 Stock Opname Flow
1. User Gudang membuat sesi stock opname
2. sistem menampilkan stok sistem
3. user menginput hasil hitung fisik
4. backend menghitung selisih
5. jika selisih kecil, dapat direkonsiliasi langsung
6. jika selisih besar, approval request dibuat
7. Super Admin review approval
8. bila disetujui, reconciliation transaction diposting

---

# 7. Functional Requirements

## 7.1 Authentication and Authorization
Sistem harus:
- menyediakan login user internal
- menyediakan current-user bootstrap
- membatasi endpoint dan UI berdasarkan role
- mencatat login activity dasar

## 7.2 Master Data
Sistem harus mendukung pengelolaan:
- product
- product variant
- SKU
- warehouse
- location
- user
- role dan permission

## 7.3 Inventory Operations
Sistem harus mendukung:
- inbound
- outbound multi-line
- transfer multi-line
- manual adjustment dengan kontrol approval bila perlu
- stock opname session-based

## 7.4 Dashboard and Reporting
Sistem harus menyediakan:
- dashboard role-based
- stok per SKU
- stok per lokasi
- inbound/outbound harian
- fast moving dan slow moving indikator dasar
- discrepancy dan approval queue
- laporan mutasi stok dan discrepancy

## 7.5 Audit and Approval
Sistem harus:
- menyimpan audit log aksi penting
- menyimpan approval request terpisah dari audit log
- menyimpan riwayat approve/reject

---

# 8. Frontend Architecture and UX Direction

## 8.1 Frontend Stack
- React.JS
- Tailwind CSS
- shadcn/ui
- TanStack Table
- Zustand

## 8.2 Design Direction
Arah visual yang dipilih:
**Industrial Utilitarian + Technical Premium**

Karakter utamanya:
- tegas
- profesional
- informatif
- operasional
- desktop/tablet first

## 8.3 UX Priorities
- input cepat
- search SKU dan lokasi on-demand
- validasi error sangat jelas
- role-based navigation
- stock overview dual perspective: by SKU dan by Location
- outbound multi-location source selection
- stock opname sebagai workspace khusus

## 8.4 Core Pages
### Shared
- login
- dashboard sesuai role
- profile/account

### Super Admin
- dashboard admin
- product master
- variant & SKU master
- warehouse & locations
- user management
- role & permissions
- inventory transactions
- stock overview
- stock opname review
- approval queue
- audit logs
- reports

### User Produksi
- dashboard produksi
- input barang masuk
- riwayat inbound
- SKU lookup

### User Gudang
- dashboard gudang
- stock overview
- rack assignment
- transfer stok
- stock opname
- discrepancy review
- adjustment requests

### User Distribusi
- dashboard distribusi
- create outbound
- picking list
- riwayat outbound
- SKU stock lookup

---

# 9. Backend Architecture and API Design

## 9.1 Backend Stack
- NestJS
- Drizzle ORM
- PostgreSQL
- Docker
- VPS

## 9.2 Backend Modules
- Auth Module
- User Module
- Role Permission Module
- Product Module
- Warehouse Location Module
- Stock Query Module
- Inventory Transaction Module
- Stock Opname Module
- Approval Module
- Dashboard Reporting Module
- Audit Module

## 9.3 API Principles
- RESTful API
- transaksi inventaris berbasis aksi bisnis, bukan CRUD mentah
- snapshot dipakai untuk query stok harian
- transaction log dipakai untuk histori dan audit
- semua mutasi melalui auth dan RBAC

## 9.4 Core API Endpoints
### Auth
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Master Data
- `/api/products`
- `/api/skus`
- `/api/warehouses`
- `/api/locations`
- `/api/users`
- `/api/roles`
- `/api/permissions`

### Inventory
- `POST /api/inventory/inbound`
- `POST /api/inventory/outbound`
- `POST /api/inventory/transfer`
- `POST /api/inventory/adjustment`
- `GET /api/inventory/transactions`
- `GET /api/inventory/transactions/:id`

### Stocks
- `GET /api/stocks`
- `GET /api/stocks/summary`
- `GET /api/skus/:id/stocks`

### Stock Opname
- `POST /api/stock-opnames`
- `GET /api/stock-opnames`
- `GET /api/stock-opnames/:id`
- `POST /api/stock-opnames/:id/lines`
- `POST /api/stock-opnames/:id/submit`
- `POST /api/stock-opnames/:id/close`
- `GET /api/stock-opnames/:id/discrepancies`

### Approval
- `GET /api/approvals`
- `GET /api/approvals/:id`
- `POST /api/approvals/:id/approve`
- `POST /api/approvals/:id/reject`

### Reports and Audit
- `GET /api/dashboard/summary`
- `GET /api/dashboard/fast-moving`
- `GET /api/dashboard/slow-moving`
- `GET /api/reports/inventory-movement`
- `GET /api/reports/stock-discrepancies`
- `GET /api/reports/location-stocks`
- `GET /api/audit-logs`
- `GET /api/audit-logs/:id`

---

# 10. Database Architecture

## 10.1 Database Principle
Database dirancang untuk memisahkan:
- **transactional truth**
- **operational snapshot**

## 10.2 Core Tables
### Access Control
- `users`
- `roles`
- `permissions`
- `user_roles`
- `role_permissions`

### Product and Inventory Master
- `products`
- `product_variants`
- `skus`
- `warehouses`
- `locations`

### Inventory Snapshot
- `sku_location_stocks`

### Transactional Records
- `inventory_transactions`
- `inventory_transaction_lines`

### Stock Opname
- `stock_opname_sessions`
- `stock_opname_lines`

### Approval and Logs
- `adjustment_approvals`
- `audit_logs`
- `login_logs`

## 10.3 Constraint Principles
- `sku_code` unik
- lokasi unik per warehouse
- stok snapshot unik per `sku_id + location_id`
- quantity snapshot tidak boleh negatif
- outbound tidak boleh diposting bila stok tidak cukup
- transfer tidak boleh memakai source dan destination yang sama

---

# 11. Frontend to API Integration Logic

## 11.1 Dashboard
- dashboard menggunakan endpoint agregatif
- panel tertentu boleh memakai query tambahan
- jika salah satu panel gagal, halaman tidak boleh runtuh total

## 11.2 Stock Overview
Satu halaman, dua mode:
- by SKU → `GET /api/stocks/summary`
- by Location → `GET /api/stocks`
- distribusi lokasi SKU → `GET /api/skus/:id/stocks`

## 11.3 Inbound
- SKU lookup on-demand
- lokasi aktif diambil dari endpoint lokasi
- submit ke endpoint inbound
- success memicu refresh dashboard dan stock overview

## 11.4 Outbound
- frontend wajib membaca stok per lokasi, bukan hanya total stok
- user memilih source location secara multi-line
- submit ke endpoint outbound
- tidak menggunakan optimistic update

## 11.5 Stock Opname
- workspace memuat session detail dan discrepancy panel
- backend menghitung difference dan `requiresApproval`
- frontend hanya menampilkan status hasil backend

## 11.6 Approval Queue
- approval list dan detail menggunakan endpoint approval
- action approve/reject menunggu backend sukses sebelum UI refresh

---

# 12. Non-Functional Requirements

## 12.1 Performance
- dashboard harus tetap responsif untuk volume operasional menengah
- stock query harus cepat untuk penggunaan harian
- query list mendukung pagination

## 12.2 Reliability
- transaksi stok harus atomic
- snapshot dan transaction log harus konsisten
- concurrency pada stok per lokasi harus ditangani aman

## 12.3 Security
- password hashing aman
- session/token aman
- HTTPS production
- database tidak terekspos publik tanpa kontrol
- audit log untuk aksi sensitif

## 12.4 Usability
- user operasional dapat menyelesaikan tugas utama dengan cepat
- form tidak boleh membingungkan
- tablet usability harus baik

## 12.5 Maintainability
- arsitektur modular
- naming konsisten
- logic approval, inventory, dan stock opname dipisah jelas

---

# 13. Risks and Open Questions

## 13.1 Risks
### Product Risks
- scope terlalu besar jika semua dianggap satu fase flat
- user menolak sistem jika alur terlalu rumit

### Technical Risks
- concurrency pada stok per lokasi
- approval dan reconciliation tidak konsisten jika implementasi service layer lemah
- drift data jika developer mengubah snapshot tanpa transaction log

### Delivery Risks
- perubahan kebutuhan saat implementasi berjalan
- kebutuhan operasional gudang belum terdokumentasi penuh sejak awal

## 13.2 Open Questions
- apakah batch/lot number perlu pada Core V1
- apakah outbound harus terhubung ke dokumen order internal
- apakah status stok seperti hold, damaged, reserved perlu penuh di V1
- apakah threshold approval cukup global atau per kategori
- apakah location capacity akan menjadi validasi keras atau hanya informasi

---

# 14. Rollout Plan

## Phase 1
- auth dan RBAC dasar
- product, SKU, warehouse, location master
- inbound
- outbound
- stock overview
- dashboard dasar

## Phase 2
- transfer stok
- stock opname
- discrepancy handling
- approval flow
- audit log lebih lengkap
- reporting dasar

## Phase 3
- analytics lanjutan
- stock alert
- dead stock insight
- distribusi dan workflow gudang yang lebih dalam

---

# 15. Ringkasan Arsitektur Sistem

## 15.1 Arsitektur Keseluruhan
Sistem terdiri dari lima lapisan utama:
1. **Frontend Layer**: dashboard web berbasis Next.js untuk desktop dan tablet
2. **API Layer**: backend NestJS dengan endpoint berbasis use case bisnis
3. **Domain and Service Layer**: logika inventory, stock opname, approval, dan RBAC
4. **Persistence Layer**: PostgreSQL dengan Drizzle ORM
5. **Operational Layer**: Docker, VPS, backup, monitoring dasar

## 15.2 Hubungan Antar Lapisan
- frontend memanggil API berbasis role dan workflow
- API memproses aturan bisnis dan permission
- service layer memposting transaction log dan memperbarui snapshot stok
- approval flow mengunci discrepancy besar agar tidak direkonsiliasi sembarangan
- dashboard membaca snapshot dan agregasi, bukan menghitung ulang semua log di setiap request

---

# 16. Kesimpulan

Dokumen ini menggabungkan kebutuhan produk, desain data, arsitektur backend, arah frontend, dan integrasi antarlapisan menjadi satu PRD komprehensif. Tujuannya agar stakeholder non-teknis tetap dapat memahami arah sistem, sementara tim teknis memiliki fondasi yang cukup kuat untuk menurunkan implementasi secara konsisten.

Dokumen ini dimaksudkan sebagai **source-of-truth tingkat arsitektur produk**, sementara detail implementasi tetap dapat dipecah ke schema, API spec, wireframe, dan technical tasks secara terpisah.
