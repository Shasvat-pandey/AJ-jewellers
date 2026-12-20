# AJ Jewellers — Production Deployment Guide (Vercel + Render + Cloudinary)

AJ Jewellers runs in a **free (`$0/month`) split-cloud architecture**:

- **Frontend:** Vercel (`client/`, configured by [client/vercel.json](./client/vercel.json))
- **Backend API:** Render Web Service (`server/`, configured by [render.yaml](./render.yaml) using `plan: free`)
- **Database:** MongoDB Atlas (`M0` cluster)
- **Media & Receipts:** Cloudinary (`aj-jewellers/products` public CDN + `aj-jewellers/evidence` `authenticated` private assets)

```
[ Browser ] ──HTTPS──▶ [ Vercel CDN: https://aj-jewellers.vercel.app ]
    │
    └──REST API + Bearer/Cookie──▶ [ Render API: https://aj-jewellers-api.onrender.com ]
                                         ├──▶ [ MongoDB Atlas (TLS) ]
                                         ├──▶ [ Cloudinary (Images/Videos/Evidence) ]
                                         └──▶ [ Gmail SMTP (OTP, Invoices, Alerts) ]
```

---

## 1. Prerequisites

1. **MongoDB Atlas:** Cluster active, database user with `readWrite` role on `aj-jewellers`, and Network Access allowing Render (`0.0.0.0/0` on dynamic free instances).
2. **Cloudinary Account:** Free account with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` copied from **Settings -> API Keys**.
3. **Gmail App Password:** 2FA enabled on sender Gmail account and a 16-character App Password created for `EMAIL_PASS`.
4. **Google Maps Key (Optional):** `VITE_GOOGLE_MAPS_API_KEY` is optional. When omitted, [GoogleDeliveryMap.tsx](./client/src/components/Common/GoogleDeliveryMap.tsx) automatically renders the built-in interactive Leaflet map.

---

## 2. Backend Deployment on Render (Blueprint)

[render.yaml](./render.yaml) configures `aj-jewellers-api` (`rootDir: server`, `plan: free`, `healthCheckPath: /health`).

1. In [Render Dashboard](https://dashboard.render.com), click **New + -> Blueprint** and connect `Shasvat-pandey/AJ-jewellers`.
2. Fill in the required `sync: false` environment variables:
   - `MONGODB_URI`: Atlas `mongodb+srv://...` URI (no surrounding quotes)
   - `CLIENT_URL`: Your Vercel URL (`https://aj-jewellers.vercel.app`, comma-separated if adding custom domains, **no trailing slash**)
   - `EMAIL_USER` & `EMAIL_PASS`: Gmail sender and App Password
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `SERVER_URL`: *(Optional)* Leave blank unless attaching a custom API domain — Render automatically supplies `RENDER_EXTERNAL_URL`.
3. `JWT_SECRET` (`generateValue: true`), `NODE_ENV=production`, `PORT=10000`, `UPLOADS_DIR=/tmp/aj-uploads`, and `ARCHIVES_DIR=/tmp/aj-archives` are auto-configured.
4. Click **Apply** and wait until status shows **Live**.

> **Important Note on Render Free Tier:** Local container storage (`/tmp`) resets on restarts/sleep. Because Cloudinary handles product media, videos, review photos, and payment receipts, and `/api/orders/:id/invoice` regenerates PDF invoices dynamically from MongoDB, zero critical user data depends on `/tmp`. *(Note: `/api/orders/admin/export-archive` ZIP attachments only bundle PDFs generated during the active container uptime, while CSV records pull full 4-month data from MongoDB.)*

---

## 3. Frontend Deployment on Vercel

[client/vercel.json](./client/vercel.json) configures Vite (`npm run build` -> `dist`), SPA rewrites (`/(.*) -> /index.html`), and immutable caching for `/assets/(.*)`. [client/.vercelignore](./client/.vercelignore) excludes `node_modules`, `dist`, and `.env*`.

### Option A: GitHub Integration (Vercel Dashboard)
1. Click **Add New -> Project** in [Vercel](https://vercel.com) and import `Shasvat-pandey/AJ-jewellers`.
2. Set **Root Directory** to `client`.
3. Add **Environment Variable**:
   - `VITE_API_BASE` = `https://aj-jewellers-api.onrender.com` *(exact Render URL, no trailing `/`)*
4. Click **Deploy**.

### Option B: Vercel CLI (When Vercel & GitHub Use Separate Accounts)
```powershell
npx vercel login
npx vercel deploy --cwd client --project aj-jewellers --yes --prod --build-env VITE_API_BASE=https://aj-jewellers-api.onrender.com
```
Persist `VITE_API_BASE` in **Vercel -> Project Settings -> Environment Variables (Production)** so subsequent dashboard redeploys keep the value.

---

## 4. Keep Render Free Awake (Eliminate Cold-Start Delays)

Render Free spins down after 15 minutes with no external inbound requests.
1. Create a free monitor on [UptimeRobot](https://uptimerobot.com) or `cron-job.org`.
2. Set **HTTP(S)** monitor URL to `https://aj-jewellers-api.onrender.com/health` every **5 minutes**.
3. Ensure only one Free Web Service runs in the Render workspace (750 free hours/month covers `31 days x 24h = 744h`).

---

## 5. Initial Admin Bootstrap (New Databases Only)

If deploying against a fresh empty database, run once locally against `MONGODB_URI`:
```bash
cd server
ADMIN_INITIAL_EMAIL="admin@ajjewellers.in" ADMIN_INITIAL_PASSWORD="StrongUniquePassword#2026" node seedAdmin.js
```

---

## 6. Post-Deployment Verification

- `GET https://aj-jewellers-api.onrender.com/health` -> `{"status":"ok","database":"connected"}`
- Storefront (`https://aj-jewellers.vercel.app`) loads products, rates, and deep links (`/collections`, `/about`, `F5` refresh) with `0` CORS errors.
- Admin login at `/admin-loginxyz` saves and updates products cleanly with `https://res.cloudinary.com/...` image URLs.
