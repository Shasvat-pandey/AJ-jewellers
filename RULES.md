# AJ Jewellers — Engineering, Security & Coding Rules (`RULES.md`)

Follow these mandatory rules for every code change, review, and deployment on this project.

---

## 1. Security & Trust Boundaries

1. **Zero Client Trust on Money & Payment State:**
   - Never read product price, tax, shipping, or `paymentStatus` from `req.body`. Always recompute prices from MongoDB `Product` + `StoreSettings.marketRates` in `POST /api/orders`, and initialize orders with `paymentStatus: 'Pending'`.
2. **Never Expose Tokens in URLs:**
   - Never re-introduce `?token=` / `req.query.token` JWT auth. Protected downloads (tax invoices, payment evidence, admin archive ZIP) must use `openAuthenticatedFile()` with `Authorization: Bearer` headers or `HttpOnly` cookies.
3. **Preserve Admin / Customer Separation:**
   - Admin views (`client/src/components/Admin/**`) must read `getAdminUser()` / `getAdminToken()` from `client/src/utils/api.ts` — **never** customer `useAuth()` (`AuthContext.tsx`).
   - Do not expose admin credentials, debug endpoints, or stack traces in `NODE_ENV=production` responses (`safeErrorMessage` in `server/utils/sanitize.js`).
4. **Sanitize Every Dynamic Input & HTML Output:**
   - Validate request bodies using strict Zod schemas in `server/validators/schema.js` **without `.passthrough()`**, and explicitly pick allowed fields in routes (`pickProductFields`, `cleanMarketRates`, etc.).
   - Escape all user-provided strings passed into MongoDB `$regex` via `escapeRegex()` and all strings interpolated into HTML emails via `escapeHtml()` from `server/utils/sanitize.js`.
   - Never re-introduce `xss-clean` middleware (it mutates JSON inputs and causes double HTML escaping).
5. **Private Evidence Protection:**
   - Payment evidence must never be served via static `/uploads`. Always route uploads to Cloudinary `type: 'authenticated'` (or local `evidenceDir` in offline dev) and stream solely through `GET /api/orders/:id/payment-evidence/:filename` gated by `protect, admin`.
6. **Zero Secrets in Git or Client Bundles:**
   - Never commit `.env`, `.env.local`, `.vercel`, private keys, or database passwords. Only use `VITE_*` variables for non-secret client configuration (`VITE_API_BASE`, optional `VITE_GOOGLE_MAPS_API_KEY`).

---

## 2. Architecture & Code Quality

7. **No Duplicated Helpers:**
   - Reuse `server/utils/sanitize.js` (`escapeRegex`, `escapeHtml`, `safeErrorMessage`), `server/services/cloudinaryService.js`, `client/src/utils/api.ts` (`openAuthenticatedFile`, `getAdminUser`, `getAuthToken`), and `client/src/utils/imageUrl.ts`.
8. **Preserve Media Contract:**
   - Product and review image records must always normalize to `{ original, thumbnail, medium, large, alt }` via `normalizeImageEntry()` so `ProductImage` and `buildSrcSet()` work identically for Cloudinary URLs and local `/uploads/...` fallbacks.
9. **Case-Safe Imports for Linux Deployments:**
   - Render and Vercel build on case-sensitive Linux containers. Verify exact filename casing on every relative `import` / `require`.
10. **Preserve Design Language:**
    - Do not replace the Heritage Maroon (`#3B0E17` / `#4A0E1B`) and Antique Gold (`#C9A24B` / `#D4AF37`) UI language, Cormorant Garamond typography, or `.btn-wave-gold` / `.btn-wave-burgundy` button interactions unless explicitly asked.

---

## 3. Environment & Command Conventions

11. **Windows PowerShell Shell Syntax:**
    - Use `;` and check `$LASTEXITCODE` instead of Bash `&&` / `||` when running verification scripts on Windows PowerShell 5.1.
12. **Pre-Push Verification Gate:**
    - Before pushing backend or frontend changes to `main`, run:
      - `npm test --prefix server`
      - `npm run lint --prefix client`
      - `npm run build --prefix client`
13. **Never Modify Live Production Data Destructively:**
    - Never run `seedAdmin.js` or `syncAdminAndCustomers.js` against production `MONGODB_URI` unless intentionally provisioning or syncing accounts.
