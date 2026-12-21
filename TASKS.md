# AJ Jewellers — Task Tracker & Roadmap (`TASKS.md`)

## 1. Completed Milestones

- [x] **Core E-Commerce Storefront:** Home hero carousel, category browsing, Bridal Vault, Everyday Gold, Gold Rate page, search, bag, wishlist, legal pages, and customer account portal.
- [x] **Security Hardening (`SEC-01`–`SEC-16`):** Retired Razorpay (`410 Gone`), enforced server-authoritative pricing & rate locks, isolated admin/customer tokens, locked down private payment evidence, added sanitized admin audit logs, and removed dev backdoors.
- [x] **UX & Auth Fixes:** Prevented Edit Profile modal from opening on returning logins, cleared login form credential history on logout, added button liquid-wave transitions, and fixed mobile hero media loading.
- [x] **Full Security & Release Audit Remediation:**
  - Fixed admin `ReviewsView`, `AppointmentsView`, and `CustomersView` to use admin storage (`getAdminUser` / `getAdminToken`).
  - Protected `POST /api/newsletter/sync-activity` with `protect`, rate limiter, and Zod validation.
  - Added `server/utils/sanitize.js` (`escapeRegex`, `escapeHtml`, `safeErrorMessage`), removed `.passthrough()`, added field allowlists, replaced `xss-clean`, removed `?token=` URL queries, and fixed `/our-collections` -> `/collections` 404.
  - Patched all `npm audit` critical/high advisories (`mongoose@9.13.6`, `vite@8.4.4`, `react-router@7.18.8`).
- [x] **Free Production Deployment (`$0/mo`):**
  - Configured backend-only free Render Blueprint ([render.yaml](./render.yaml)) live at `https://aj-jewellers-api.onrender.com`.
  - Configured Vercel frontend ([client/vercel.json](./client/vercel.json), [client/.vercelignore](./client/.vercelignore)) live at `https://aj-jewellers.vercel.app`.
  - Integrated persistent Cloudinary storage ([cloudinaryService.js](./server/services/cloudinaryService.js)) for product images, videos, review photos, and `authenticated` private payment evidence, plus improved upstream upload error surfacing (`d05d599`).
- [x] **Documentation & Repository Cleanup:** Consolidated root `.md` docs into 7 clean files (`README.md`, `PRD.md`, `ARCHITECTURE.md`, `RULES.md`, `DESIGN.md`, `TASKS.md`, `MEMORY.md`) and removed unused `client/src/assets/*` media (`~26 MB`), dead client hooks/barrel files, duplicate root `signature/`, legacy scripts, and redundant `.md` files.

---

## 2. Immediate Launch Verification (In Progress / User Action)

- [x] **Verify Live Cloudinary Uploads:** Confirm `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` on Render (`aj-jewellers-api`) match Cloudinary Dashboard cleanly (no `"Root"` placeholder or whitespace) after commit `d05d599` goes live.
- [x] **Migrate / Re-upload Legacy Product Photos:** Re-upload images & videos in Admin Inventory (`https://aj-jewellers.vercel.app/admin-loginxyz`) for existing products created locally before Cloudinary was added (so MongoDB records move from `/uploads/...` to `https://res.cloudinary.com/...`).
- [x] **UptimeRobot Cold-Start Prevention:** Add free 5-minute HTTP monitor on `https://aj-jewellers-api.onrender.com/health`.
- [x] **Vercel Settings Persistence:** Verify `VITE_API_BASE` = `https://aj-jewellers-api.onrender.com` is saved in Vercel Project Settings -> Environment Variables (Production) and redeploy cleanly.

---

## 3. Post-Launch Engineering Backlog

- [ ] **TypeScript CI Coverage (`M-02`):** Install `typescript` and `typescript-eslint` in `client/`, update `client/eslint.config.js` to lint `**/*.{ts,tsx}`, and add `"typecheck": "tsc --noEmit"`.
- [ ] **Profile Update Fallback (`M-03`):** Add `Admin`/`Customer` collection lookup + explicit address field allowlist in `PUT /api/users/:id`.
- [ ] **Bootstrap Script Fix (`L-01`):** Fix double bcrypt hashing when creating a missing `admin@aj.com` from scratch in `server/scripts/syncAdminAndCustomers.js`.
- [ ] **Server Archive Dependency Upgrade:** Evaluate major upgrade `archiver@8.0.0` in `server/` to clear remaining moderate `glob` advisory.
- [ ] **Bundle Video Optimization:** Optionally move bundled `client/src/assets/videos/intro*.mp4` (`~18 MB` total) to Cloudinary/CDN to shrink initial frontend deploy artifact size.
