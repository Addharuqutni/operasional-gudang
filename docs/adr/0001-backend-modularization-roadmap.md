<!--
Tujuan: ADR roadmap refactor backend agar DataStore monolitik dipecah bertahap tanpa rewrite berisiko.
Caller: Developer backend/full-stack saat planning sprint arsitektur.
Dependensi: SYSTEM_MAP.md, backend/src/data.store.ts, modul controller/service yang sudah ada.
Main Functions: Menetapkan status, konteks, keputusan, dan rencana migrasi.
Side Effects: Menjadi acuan implementasi lintas tim/sprint.
-->

# ADR 0001 - Backend Modularization Roadmap
- Status: Accepted
- Tanggal: 2026-04-20

## Context
- `DataStoreService` menjadi pusat logic + data access lintas domain, sehingga coupling tinggi dan onboarding lambat.
- Tim membutuhkan pemisahan domain tanpa memutus flow API yang sudah dipakai frontend.

## Decision
- Lakukan modularisasi bertahap per domain, bukan rewrite total:
1. Tetapkan boundary domain: `auth`, `masters`, `inventory`, `opname`, `approvals`, `audit`, `reports`, `dashboard`.
2. Untuk tiap domain, ekstrak method query ke `Repository` domain.
3. Pindahkan aturan bisnis ke `UseCase/Service` domain.
4. `DataStoreService` dipertahankan sementara sebagai facade kompatibilitas, lalu dipangkas per sprint.

## Consequences
- Positif:
1. Risiko regresi lebih rendah dibanding rewrite.
2. Testability dan observability tiap domain meningkat.
3. Query performance tuning lebih fokus per domain.
- Trade-off:
1. Masa transisi ada duplikasi tipis antara facade lama dan module baru.
2. Butuh disiplin naming dan contract test agar tidak drift.

## Implementation Plan (Incremental)
1. Sprint 1: ekstrak `Approvals` + `Audit` (low blast radius, read-heavy).
2. Sprint 2: ekstrak `Auth` + `Masters`.
3. Sprint 3: ekstrak `Inventory` + `Stock Opname` (transaction-heavy, paling kritikal).
4. Sprint 4: hapus facade lama yang sudah tidak dipakai dan rapikan dependency graph.
