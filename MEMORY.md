# AJ Jewellers — Project Memory & Operational Notes (`MEMORY.md`)

Key facts, architecture decisions, and hard-won debugging lessons so future sessions never repeat mistakes.

---

## 1. Live Infrastructure & Repositories

- **GitHub Repo:** `https://github.com/Shasvat-pandey/AJ-jewellers.git` (Branch: `main`)
- **Frontend Host (Vercel):** `https://aj-jewellers.vercel.app` (Vercel account `strikeanime3-7653`, deployed via `vercel deploy --cwd client --prod` because Vercel and GitHub use separate emails).
- **Backend Host (Render Free):** `https://aj-jewellers-api.onrender.com` (Blueprint managed from `render.yaml`, `rootDir: server`, `plan: free`).
- **Database:** MongoDB Atlas (`aj-jewellers` database, IP access requires `0.0.0.0/0` for Render dynamic IPs).
- **Media Storage:** Cloudinary (`aj-jewellers/products` public CDN, `aj-jewellers/evidence` `type: 'authenticated'` private storage).

---

## 2. Environment Variable Inventory (Names Only — Never Store Values Here)

- **Render (`aj-jewellers-api`):** `NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `SERVER_URL` *(optional — falls back to Render's built-in `RENDER_EXTERNAL_URL`)*, `EMAIL_USER`, `EMAIL_PASS`, `NOREPLY_EMAIL`, `UPLOADS_DIR`, `ARCHIVES_DIR`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **Vercel (`aj-jewellers`):** `VITE_API_BASE` (`https://aj-jewellers-api.onrender.com`, no trailing `/`), optional `VITE_GOOGLE_MAPS_API_KEY` (automatically falls back to Leaflet when absent).

---

## 3. Critical Architectural Decisions & Gotchas

1. **Why Existing Local `/uploads/...` Photos 404 on Render:**
   - Products uploaded locally before Cloudinary was integrated stored relative `/uploads/products/...` paths pointing to `server/uploads/` on the developer's PC (git-ignored). Re-uploading via Admin Dashboard on Render writes permanent `https://res.cloudinary.com/...` URLs into MongoDB.
2. **Do Not Use Vercel API Rewrites for `/api/*`:**
   - Vercel rewrites cap request bodies at `4.5 MB`, whereas `upload.js` permits `8 MB` images and `50 MB` videos. Keep direct `VITE_API_BASE` requests from Vercel to Render with `CLIENT_URL` configured in Render CORS.
3. **Render Free Tier Behavior:**
   - Render Free wipes `/tmp/aj-uploads` and `/tmp/aj-archives` on restarts/sleep and sleeps after 15m idle. Keeping `CLOUDINARY_*` configured preserves all uploads permanently, PDF invoices regenerate dynamically from MongoDB (`GET /api/orders/:id/invoice`), and an external 5m `/health` ping (UptimeRobot) prevents cold starts within the `750h/mo` free quota (1 service max).
4. **Error Status Forwarding Bug (Fixed in `d05d599`):**
   - `imagePipeline.js` previously set `err.statusCode` while `server.js` checked `err.status || 500`, masking upload/Cloudinary failures behind generic HTTP `500`. Always set both `status` and `statusCode`, and keep `CLOUDINARY_*` env values trimmed without `"Root"` label confusion.
5. **Auth Storage Separation (`client/src/utils/api.ts`):**
   - Customer auth uses `aj_jewellers_token` / `aj_jewellers_user`; Admin auth uses `aj_admin_token` / `aj_admin_user`. Admin dashboard components must never gate data fetches on `useAuth().user`.
6. **Vercel CLI Upload Behavior on Windows:**
   - `client/src/assets` contains `~50 MB` (including unused `.png` hero files and two `.mp4` videos). On slow connections, run `vercel deploy` with `--debug` and `NODE_OPTIONS="--dns-result-order=ipv4first"` if Node IPv6 stalls, and keep `client/.vercelignore` intact.
7. **Windows Shell Quirks:**
   - Workspace shell is Windows PowerShell 5.1 (`;` + `$LASTEXITCODE` instead of `&&`).
