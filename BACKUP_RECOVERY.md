# AJ Jewellers — Database & Media Disaster Recovery Protocol

## 1. Objectives

Defines backup, retention, and recovery procedures for AJ Jewellers customer records, product catalogs, orders, PDF tax invoices, product media, and private payment evidence.

---

## 2. MongoDB Atlas Backups

1. **Atlas Snapshots / Point-in-Time Recovery:**
   - Enable automated cloud snapshots on your MongoDB Atlas cluster (`M10+` for continuous Point-in-Time Recovery; manual exports for `M0` Free tier).
2. **Manual Export (`mongodump`):**
   ```bash
   mongodump --uri="$MONGODB_URI" --archive="mongodb-backup-$(date +%F).gz" --gzip
   ```
3. **Database Restore (`mongorestore`):**
   ```bash
   mongorestore --uri="$MONGODB_URI" --archive="mongodb-backup-YYYY-MM-DD.gz" --gzip --drop
   ```

---

## 3. Media, Payment Evidence & Invoice Storage

| Asset Type | Production Storage | Recovery Strategy |
|---|---|---|
| **Product Images & Videos, Review Images** | **Cloudinary** (`aj-jewellers/products`) | Stored persistently outside Render container; back up originals externally or via Cloudinary Media Library export. |
| **Private Payment Evidence Receipts** | **Cloudinary** (`aj-jewellers/evidence`, `type: 'authenticated'`) | Accessible only via authenticated Admin API (`GET /api/orders/:id/payment-evidence/:filename`). |
| **PDF Tax Invoices** | **On-Demand Generation** + optional `/tmp/aj-archives` cache | `GET /api/orders/:id/invoice` regenerates the exact PDF invoice dynamically from MongoDB `Order` + `StoreSettings` using `invoiceGenerator.js`, so Render container restarts never break past invoices. |
| **Local Development Media** | `server/uploads/` & `server/archives/invoices/` | Fallback when `CLOUDINARY_*` env vars are unset; `archiveCleaner.js` prunes archived PDFs older than `127` days daily at `02:00`. |

---

## 4. Incident & Credential Rotation Procedure

1. **Database Connection Failure:** Verify Render logs (`/health`), check MongoDB Atlas cluster status, and ensure Atlas Network Access allows Render outbound connections (`0.0.0.0/0`).
2. **Cloudinary Upload Failure:** Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Render Environment without whitespace or quotes.
3. **Suspected Credential Exposure:** Immediately rotate the affected credential (`MONGODB_URI` password in Atlas, Gmail App Password, `CLOUDINARY_API_SECRET`, or `JWT_SECRET` in Render) and redeploy. Never commit `.env` files to Git.
4. **Data Corruption:** Temporarily pause writes or scale down `aj-jewellers-api`, restore the MongoDB backup via `mongorestore`, verify Admin Dashboard order/inventory integrity, and resume service.
