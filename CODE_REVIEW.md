# Code Review & Quality Assessment

**Review Date**: 23 April 2026  
**Reviewer**: AI Code Review  
**Project**: Gudang Internal System

## Executive Summary

Proyek Gudang memiliki foundation yang solid dengan implementasi RBAC, error handling, dan security baseline yang baik. Beberapa perbaikan telah dilakukan untuk meningkatkan type safety dan konsistensi error handling. Masih ada beberapa area yang perlu improvement untuk production readiness.

---

## ✅ Kekuatan Implementasi

### 1. Authentication & Authorization
- **Permission Guard Global**: Implementasi solid dengan caching role-permission
- **Session Management**: In-memory session dengan token-based auth
- **RBAC**: Role-based access control dengan granular permissions
- **Location**: `backend/src/common/permission.guard.ts`, `backend/src/data.store.ts`

### 2. Error Handling
- **ApiErrorFilter**: Comprehensive error filter dengan fallback codes
- **Request Tracking**: X-Request-Id untuk correlation
- **Standardized Codes**: ERROR_CODES constant untuk konsistensi
- **Location**: `backend/src/common/api-error.filter.ts`, `backend/src/common/error-codes.ts`

### 3. Data Validation
- **DTO Validation**: class-validator + class-transformer
- **Nested Validation**: ValidateNested untuk complex objects
- **Type Safety**: Strong typing dengan TypeScript
- **Location**: `backend/src/dto/*.dto.ts`

### 4. Frontend State Management
- **Zustand Store**: Lightweight state management
- **Persistence**: LocalStorage dengan migration strategy
- **Type Safety**: Typed store dengan TypeScript
- **Location**: `src/store/auth-store.ts`

### 5. API Client
- **Centralized**: Single apiRequest function
- **Auto Logout**: Automatic logout pada 401
- **Request ID**: Correlation tracking
- **Location**: `src/api/client.ts`

### 6. Security Baseline
- ✅ Helmet middleware
- ✅ CORS whitelist
- ✅ Rate limiting (100 req/min global, 5 req/min login)
- ✅ Bearer token validation
- ✅ Password hashing (bcryptjs)

---

## ⚠️ Issues Identified

### Backend Issues

#### 1. Type Safety di Service Layer ✅ FIXED
**Location**: `backend/src/inventory.service.ts`, `backend/src/stock-opname.service.ts`

**Issue**: Parameter `actor` dan `role` menggunakan `any` type
```typescript
// Before
createInbound(payload: InboundDto, actor: any, ip: string)

// After (FIXED)
createInbound(payload: InboundDto, actor: CurrentActor, ip: string)
```

**Status**: ✅ Fixed - Replaced dengan proper interfaces

---

#### 2. Error Code Inconsistency ✅ FIXED
**Location**: `backend/src/inventory.controller.ts`, `backend/src/stock-opname.controller.ts`

**Issue**: Beberapa endpoint menggunakan string literal vs ERROR_CODES constant
```typescript
// Before
code: "UNAUTHORIZED"

// After (FIXED)
code: ERROR_CODES.UNAUTHORIZED
```

**Status**: ✅ Fixed - Standardized di semua controllers

---

#### 3. Session Management ⚠️ PENDING
**Location**: `backend/src/data.store.ts:113-114`

**Issue**: 
- Session cache in-memory tanpa cleanup mechanism
- Memory leak risk pada long-running server
- Tidak scalable untuk multi-instance deployment

**Recommendation**:
```typescript
// Option 1: TTL-based cleanup
private cleanupExpiredSessions() {
  const now = Date.now();
  for (const [token, session] of this.sessions.entries()) {
    if (session.expiresAt < now) {
      this.sessions.delete(token);
    }
  }
}

// Option 2: Redis integration (recommended for production)
import { Redis } from 'ioredis';
private redis = new Redis(process.env.REDIS_URL);
```

**Priority**: 🔴 Critical (untuk production)

---

#### 4. Inconsistent Permission Checking ⚠️ PENDING
**Location**: `backend/src/inventory.controller.ts:106-108`

**Issue**: Async permission check di controller, seharusnya di guard

**Current**:
```typescript
const canViewAll = await this.store.hasPermissionForRole(role, "inventory_transactions:view");
```

**Recommendation**: Pindahkan ke PermissionGuard atau buat custom decorator
```typescript
@RequirePermissionForTransactionType()
async transactions(@Query() query: InventoryTransactionsQueryDto) {
  // Logic tanpa manual permission check
}
```

**Priority**: 🟡 Medium

---

#### 5. Missing Audit Trail ⚠️ PENDING
**Location**: `backend/src/approvals.controller.ts`

**Issue**: Approval operations tidak tercatat di audit log

**Recommendation**:
```typescript
@Post(":id/approve")
async approve(@Param("id") id: string, @Req() req: RequestWithActor) {
  const result = await this.store.approve(id, actor, ip);
  await this.store.recordAudit("Approval", "Approve", actor, ip, { approvalId: id });
  return result;
}
```

**Priority**: 🟡 Medium

---

#### 6. Stock Opname State Machine ⚠️ PENDING
**Location**: `backend/src/data.store.ts` (stock opname methods)

**Issue**: No validation untuk state transitions (DRAFT -> SUBMITTED -> CLOSED)

**Recommendation**:
```typescript
private validateOpnameStateTransition(
  currentStatus: OpnameStatus, 
  targetStatus: OpnameStatus
): void {
  const validTransitions = {
    DRAFT: ["SUBMITTED"],
    SUBMITTED: ["CLOSED"],
    CLOSED: []
  };
  
  if (!validTransitions[currentStatus]?.includes(targetStatus)) {
    throw new BadRequestException({
      message: `Invalid state transition from ${currentStatus} to ${targetStatus}`,
      code: ERROR_CODES.INVALID_STATE_TRANSITION
    });
  }
}
```

**Priority**: 🟡 Medium

---

### Frontend Issues

#### 1. Type Mismatch di Auth Store ⚠️ PENDING
**Location**: `src/store/auth-store.ts:8`

**Issue**: `currentUser?.permissions` typed sebagai `Permission[]` tapi backend return `string[]`

**Recommendation**: Ensure backend selalu return typed permissions atau add type guard
```typescript
import type { Permission } from "../constants/permissions";

interface AuthState {
  currentUser: AuthMe | null;
  hasPermission: (permission: Permission) => boolean;
}

// Type guard
function isPermission(value: string): value is Permission {
  return Object.values(PERMISSIONS).includes(value as Permission);
}
```

**Priority**: 🟡 Medium

---

#### 2. Missing Error Boundary di Routes ⚠️ PENDING
**Location**: `src/app/app-routes.tsx`

**Issue**: Route-level error handling tidak ada

**Recommendation**:
```tsx
<Route 
  path={APP_ROUTES.INBOUND} 
  element={
    <RouteErrorBoundary>
      {withPermission(PERMISSIONS.INBOUND_CREATE, <InboundPage />)}
    </RouteErrorBoundary>
  } 
/>
```

**Priority**: 🟡 Medium

---

#### 3. Hardcoded API Paths ⚠️ PENDING
**Location**: `src/api/repositories/inventory-repository.ts:48`

**Issue**: Query string construction manual

**Current**:
```typescript
path: "/api/inventory/transactions?type=inbound"
```

**Recommendation**:
```typescript
function buildApiPath(base: string, params?: Record<string, string>): string {
  if (!params) return base;
  const query = new URLSearchParams(params).toString();
  return `${base}?${query}`;
}

// Usage
path: buildApiPath("/api/inventory/transactions", { type: "inbound" })
```

**Priority**: 🟢 Low

---

#### 4. Permission Sync Mismatch ⚠️ PENDING
**Location**: `src/constants/permissions.ts` vs `backend/src/domain.ts`

**Issue**: Frontend dan backend permissions harus sync manual

**Recommendation**: Generate frontend constants dari backend OpenAPI schema
```bash
# Add script to package.json
"generate:types": "openapi-typescript http://localhost:3001/api/docs-json -o src/types/api-schema.ts"
```

**Priority**: 🟡 Medium

---

## 📋 Recommendations by Priority

### Priority 1 - Critical (Production Blockers)
- [ ] **Session Cleanup Mechanism**: Implement TTL-based cleanup atau Redis
- [ ] **Input Sanitization**: Add sanitization untuk note fields
- [ ] **CSRF Protection**: Implement CSRF tokens untuk form submissions

### Priority 2 - High (Quality & Maintainability)
- [ ] **State Machine Validation**: Implement untuk stock opname workflow
- [ ] **Audit Trail**: Add untuk approval operations
- [ ] **Permission Guard Refactor**: Move permission checks dari controller ke guard
- [ ] **Route Error Boundaries**: Add error boundaries per feature

### Priority 3 - Medium (Developer Experience)
- [ ] **Type Generation**: Generate frontend types dari OpenAPI
- [ ] **Query Builder**: Implement untuk API calls
- [ ] **Error State Management**: Comprehensive error handling di frontend
- [ ] **Type Guards**: Add untuk runtime type validation

### Priority 4 - Low (Nice to Have)
- [ ] **Pagination**: Add di list endpoints
- [ ] **Caching Strategy**: Implement untuk frequently accessed data
- [ ] **Database Indexing**: Optimize query performance
- [ ] **Component Documentation**: Add Storybook atau similar

---

## 🔍 Testing Coverage

### Current State
- **Unit Tests**: Minimal (hanya vitest setup)
- **Integration Tests**: Tidak ada
- **E2E Tests**: Tidak ada
- **Coverage**: Unknown (no coverage reports)

### Recommendations
```bash
# Add to package.json
"test:unit": "vitest run --coverage",
"test:integration": "vitest run --config vitest.integration.config.ts",
"test:e2e": "playwright test"
```

**Priority Test Coverage**:
1. Auth flow (login, logout, token refresh)
2. Inventory transactions (inbound, outbound, transfer)
3. Approval workflow (submit, approve, reject)
4. Stock opname flow (create, submit, close)
5. Permission guard (role-based access)

---

## 📊 Performance Considerations

### Current Issues
1. **DataStoreService**: ~2700 lines, monolithic
2. **In-memory Session**: Not scalable
3. **No Pagination**: List endpoints return all records
4. **No Caching**: Repeated DB queries

### Recommendations
1. **Modularize DataStore**: Split by domain (auth, inventory, opname, etc.)
2. **Redis Integration**: For session and caching
3. **Pagination**: Add offset/limit to all list endpoints
4. **Query Optimization**: Add database indexes
5. **Response Caching**: Cache frequently accessed data

---

## 🔐 Security Audit

### Current Security Measures
- ✅ Helmet middleware
- ✅ CORS whitelist (production enforced)
- ✅ Rate limiting (global + login specific)
- ✅ Bearer token validation
- ✅ Password hashing (bcryptjs, 10 rounds)
- ✅ Input validation (class-validator)

### Security Gaps
- ⚠️ **CSRF Protection**: Missing untuk form submissions
- ⚠️ **Input Sanitization**: Note fields tidak di-sanitize
- ⚠️ **SQL Injection**: Drizzle ORM safe, tapi perlu audit
- ⚠️ **XSS Protection**: Frontend tidak sanitize user input
- ⚠️ **Session Fixation**: No session rotation after login
- ⚠️ **Brute Force**: Login rate limit bisa di-bypass dengan IP rotation

### Recommendations
```typescript
// 1. CSRF Protection
import { csurf } from 'csurf';
app.use(csurf({ cookie: true }));

// 2. Input Sanitization
import { sanitize } from 'class-sanitizer';
@Sanitize()
note?: string;

// 3. Session Rotation
async login(email: string, password: string, ip: string): Promise<AuthMe> {
  // ... existing login logic
  const oldToken = this.findExistingSession(userId);
  if (oldToken) this.sessions.delete(oldToken);
  const newToken = this.issueSession(actor);
  return { ...actor, authToken: newToken };
}
```

---

## 📝 Documentation Gaps

### Missing Documentation
1. **API Endpoints**: Approval workflow tidak terdokumentasi
2. **Database Schema**: No ER diagram atau schema docs
3. **Frontend Components**: No component API documentation
4. **Deployment Guide**: No production deployment instructions
5. **Architecture Decision Records**: Limited ADR documentation

### Recommendations
1. Expand OpenAPI documentation untuk semua endpoints
2. Generate ER diagram dari Drizzle schema
3. Add JSDoc comments untuk public APIs
4. Create deployment guide (Docker, Kubernetes, etc.)
5. Document architectural decisions di `docs/adr/`

---

## ✅ Fixes Applied

### 1. Type Safety Improvements
- ✅ `inventory.service.ts`: Replaced `any` dengan `CurrentActor`, `Permission`, `Role`
- ✅ `stock-opname.service.ts`: Replaced `any` dengan `CurrentActor`
- ✅ All service methods have proper type annotations

### 2. Error Code Standardization
- ✅ `inventory.controller.ts`: All error codes use `ERROR_CODES` constant
- ✅ `stock-opname.controller.ts`: All error codes use `ERROR_CODES` constant
- ✅ Consistent error handling across backend

### 3. Validation
- ✅ `stock-opname.dto.ts`: Already has `@ValidateNested()` and `@Type()` (verified)

---

## 📈 Next Steps

### Immediate (This Sprint)
1. Implement session cleanup mechanism
2. Add audit trail untuk approval operations
3. Add input sanitization untuk note fields

### Short Term (Next Sprint)
1. Implement state machine validation
2. Add route-level error boundaries
3. Generate frontend types dari OpenAPI
4. Add integration tests untuk critical flows

### Long Term (Next Quarter)
1. Modularize DataStoreService
2. Implement Redis untuk session dan caching
3. Add pagination di semua list endpoints
4. Comprehensive test coverage (>80%)
5. Performance optimization dan database indexing

---

## Conclusion

Proyek Gudang memiliki foundation yang solid dengan implementasi security dan error handling yang baik. Perbaikan type safety dan error code standardization telah dilakukan. Focus area berikutnya adalah session management, audit trail, dan testing coverage untuk production readiness.

**Overall Assessment**: 🟢 Good (dengan beberapa improvements needed untuk production)
