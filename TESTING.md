# AJ Jewellers — Automated & Manual Testing Guide

## 1. Automated Verification Commands

### Backend Security & Contract Suite (`server/test/payment.test.js`)
Validates `SEC-01`–`SEC-16` assertions, Zod schemas (`orderSchema`, `verifyPaymentSchema`, `appointmentSchema`, `userUpdateSchema`), server-authoritative jewellery pricing, gold rate lock expiry, CORS allowlisting, audit log redaction, and idempotent order cancellation restock (`13` tests):

```powershell
npm test --prefix server
```

### Live Auth Separation & MongoDB Check (`server/test/authSeparation.test.js`)
Connects to `MONGODB_URI` from `server/.env` and verifies `Admin`, `Customer`, and JWT role separation:

```powershell
# Optional: pass ADMIN_INITIAL_PASSWORD to also verify Test 3 password hash
node server/test/authSeparation.test.js
```

### Backend Syntax & Audit Checks
```powershell
Get-ChildItem -Path server -Filter *.js -Recurse | Where-Object { $_.FullName -notmatch 'node_modules' } | ForEach-Object { node -c $_.FullName; if ($LASTEXITCODE -ne 0) { throw $_.FullName } }
npm audit --prefix server
```

### Frontend Lint, Production Build & Audit
```powershell
npm run lint --prefix client
npm run build --prefix client
npm audit --prefix client
```

*(Note: Live DB diagnostic scripts also exist at `server/test/addressLoopAnalysis.js` and `server/test/newsletterLoopAnalysis.js` — avoid running `newsletterLoopAnalysis.js` against production Atlas since it inserts a test subscriber record.)*

---

## 2. Live Pre-Release & Post-Deploy Checklist

- [ ] **Health & DB:** `GET https://aj-jewellers-api.onrender.com/health` returns `{"status":"ok","database":"connected"}`.
- [ ] **CORS Enforcement:** Requests from `https://aj-jewellers.vercel.app` receive `Access-Control-Allow-Origin`; unknown origins are rejected.
- [ ] **SPA Deep Links:** Direct navigation & browser refresh (`F5`) on `/collections`, `/account`, `/visit-us`, `/admin-loginxyz` render cleanly without 404.
- [ ] **Media Persistence (Cloudinary):** Uploading/updating a product image or video in `/admin-dashboard` saves `https://res.cloudinary.com/...` URLs that survive backend restarts.
- [ ] **Auth & Session Hygiene:** Customer login (`AuthModal` / `/login`) and admin login (`/admin-loginxyz`) operate independently; logout clears tokens and form state cleanly.
- [ ] **Checkout & Invoicing:** Cash & Bank Transfer options show store bank details from `StoreSettings`, price calculations match server totals, and authenticated Blob invoice PDF downloads succeed without exposing `?token=` in URLs.
- [ ] **Private Evidence Isolation:** Public `/uploads/evidence/*` returns `403`; admin `"View Proof"` in Orders downloads via `GET /api/orders/:id/payment-evidence/:filename` with `Authorization: Bearer`.
