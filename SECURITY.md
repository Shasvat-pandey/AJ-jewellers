# AJ Jewellers — Application Security Policy & Controls

## 1. Security Architecture Overview

AJ Jewellers enforces defense-in-depth across client state separation, request validation, authentication, media handling, and deployment configuration. All original pre-deployment controls (`SEC-01`–`SEC-16`) plus the full post-audit hardening pass are active in `main`.

---

## 2. Core Controls Matrix (`SEC-01` through `SEC-16`)

| ID | Control | Implementation | Status |
|---|---|---|---|
| **SEC-01** | Decommissioned Online Payment Gateways | `/api/payment/*` returns `HTTP 410 Gone`; `server/services/razorpay.js` safely stubbed. | **ACTIVE** |
| **SEC-02** | Server-Forced Unpaid Initial Orders | Order creation forces `paymentStatus: 'Pending'`; `orderSchema` strips client payment forgery fields. Only admins verify payment via `PUT /api/orders/:id/verify-payment`. | **ACTIVE** |
| **SEC-03** | Server-Authoritative Pricing & Rate Lock | `POST /api/orders` computes metal rates, making charges, diamond values, and GST solely from MongoDB records; expired gold-rate locks are rejected (`400`). | **ACTIVE** |
| **SEC-04** | BOLA & Privilege-Escalation Prevention | `PUT /api/users/:id` restricts edits to self or admin; only admins can modify `role` or `status`. | **ACTIVE** |
| **SEC-05** | Secret & Environment Hygiene | Zero credentials in Git; `.gitignore` and `.vercelignore` block `.env*`; sanitized `.env.example` templates provided. | **ACTIVE** |
| **SEC-06** | Strict CORS Allowlist | Origin must match `CLIENT_URL` / `ALLOWED_ORIGINS` (`localhost`/tunnel domains permitted only when `NODE_ENV !== 'production'`). Allows `GET, POST, PUT, PATCH, DELETE, OPTIONS` with `credentials: true`. | **ACTIVE** |
| **SEC-07** | No Dev Backdoors / Static OTPs | OTPs are 6-digit CSPRNG codes hashed with `bcryptjs` and TTL-indexed (`600s`); rate limited in production. | **ACTIVE** |
| **SEC-08** | Startup `JWT_SECRET` Enforcement | Server refuses startup if `JWT_SECRET` is missing, or `< 32` characters in production. | **ACTIVE** |
| **SEC-09** | Internal Appointment Pipeline | Private viewing requests persist internally (`POST /api/appointments`) with Zod validation and rate limiting. | **ACTIVE** |
| **SEC-10** | Admin Route & API RBAC | Frontend `AdminRoute.tsx` guards UI rendering; every admin API independently verifies JWT + `role === 'admin'`. | **ACTIVE** |
| **SEC-11** | Sanitized Admin Audit Logs | `auditMiddleware.js` persists admin write operations while redacting `password`, `token`, `otp`, `secret`, `creditCard`, `authorization`, and SMTP credentials. | **ACTIVE** |
| **SEC-12** | Strong Admin Bootstrap Policy | `seedAdmin.js` rejects weak/short passphrases (`< 10` chars or defaults) and requires `ADMIN_INITIAL_PASSWORD` via env. | **ACTIVE** |
| **SEC-13** | Private Payment Evidence Storage | Public static `/uploads/evidence` access returns `403`. Receipts upload via memory to Cloudinary (`type: 'authenticated'`) or private disk and stream solely via `protect, admin` `GET /api/orders/:id/payment-evidence/:filename`. | **ACTIVE** |
| **SEC-14** | Production Error Masking | Internal `500` database/stack traces are masked in production (`safeErrorMessage`); only safe `4xx` / `502` upload diagnostics surface cleanly. | **ACTIVE** |
| **SEC-15** | Admin / Customer Session Separation | Frontend isolates `aj_admin_token` / `aj_admin_user` from `aj_jewellers_token` / `aj_jewellers_user` (`client/src/utils/api.ts`). | **ACTIVE** |
| **SEC-16** | Configurable DNS Resolution | `DNS_SERVERS` env override in production; dev fallback (`8.8.8.8`, `8.8.4.4`) active only outside production. | **ACTIVE** |

---

## 3. Post-Audit Security Hardening

- **Eliminated URL Query JWTs:** Removed `req.query.token` acceptance from `server/middleware/authMiddleware.js`; invoice PDFs, payment evidence, and admin archive ZIPs now fetch via `Authorization: Bearer` headers (`openAuthenticatedFile` in `client/src/utils/api.ts`).
- **Authenticated Activity Sync & Contact Rate Limiting:** `POST /api/newsletter/sync-activity` requires `protect`, `subscribeLimiter`, Zod `syncActivitySchema`, and derives target email strictly from `req.user.email`. `POST /api/users/contact` applies `contactLimiter` + `contactSchema`.
- **ReDoS & HTML Injection Defenses:** Replaced deprecated `xss-clean` with explicit shared helpers in `server/utils/sanitize.js` (`escapeRegex`, `escapeHtml`, `safeErrorMessage`) applied across MongoDB `$regex` filters and every transactional/newsletter HTML email template.
- **Least-Privilege Schema & Allowlisting:** Removed `.passthrough()` from Zod schemas (`server/validators/schema.js`) and added explicit field allowlists (`pickProductFields` in `productRoutes.js`, explicit object picks in `settingsRoutes.js`).
- **Dependency Hygiene:** Patched `server/` (`mongoose@9.13.6`, `mongodb@7.9.1`, `cross-spawn@7.1.2` -> `0` critical/high advisories) and `client/` (`vite@8.4.4`, `react-router@7.18.8`, `eslint@10.17.0` -> `0` vulnerabilities).

---

## 4. Reporting a Vulnerability

Report security findings privately to `security@ajjewellers.in`. Do not post live credentials, `.env` files, or API secrets in GitHub issues or screenshots; rotate affected credentials immediately in MongoDB Atlas, Gmail, Cloudinary, and Render if accidental exposure occurs.
