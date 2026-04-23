# Gudang Internal System

Aplikasi operasional gudang berbasis role (SUPER_ADMIN, PRODUKSI, GUDANG, DISTRIBUSI) dengan frontend React dan backend NestJS + PostgreSQL.

## Ringkasan Stack
- Frontend: React 18, Vite, TypeScript, Tailwind, Zustand, TanStack Table, Vitest
- Backend: NestJS 10, Drizzle ORM, PostgreSQL, class-validator, throttler, helmet
- Docs & Security: OpenAPI/Swagger, request-id tracing, baseline RBAC/auth guard, script pentest dasar

## Struktur Proyek
- `src/` frontend app
- `backend/src/` backend API
- `backend/drizzle/` migration SQL
- `backend/scripts/` script operasional (termasuk pentest)
- `SYSTEM_MAP.md` peta arsitektur dan flow fungsi inti

## Menjalankan Proyek

### 1) Frontend
```bash
npm install
npm run dev
```

### 2) Backend
```bash
npm --prefix backend install
npm --prefix backend run build
npm --prefix backend run start
```

## Login Default
- Email: `admin@gudang.local`
- Password: `Admin123!`

Ubah lewat `backend/.env`:
- `SUPER_ADMIN_EMAIL`
- `SUPER_ADMIN_PASSWORD`

## Setup PostgreSQL + Drizzle
1. Salin env backend:
```bash
cd backend
# PowerShell
Copy-Item .env.example .env
```

2. Pastikan PostgreSQL aktif dan database `gudang_dev` tersedia.

3. Generate migration:
```bash
npm run db:generate
```

4. Jalankan migration:
```bash
npm run db:migrate
```

5. Seed core data:
```bash
npm run db:seed
```

6. Reset total DB (truncate + seed ulang super admin):
```bash
npm run db:reset
```

7. Drizzle Studio:
```bash
npm run db:studio
```

### Security Regression (basic pentest)
```bash
cd backend
npm run security:pentest
```
Catatan: jalankan pada backend yang fresh start agar hasil rate-limit konsisten.

## Quality Gates
### Root (frontend)
```bash
npm run typecheck
npm run test:run
npm run build
```

### Backend
```bash
npm --prefix backend run build
```

## Fitur Utama
- Auth + RBAC per permission dan role
- Dashboard operasional per role
- Master data (product, variant/SKU, warehouse/location, user, role-permission)
- Inventory flow (inbound, outbound, transfer, adjustment request)
- Stock opname + discrepancy + approval queue
- Audit logs + reports ringkas

