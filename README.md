# AJ Jewellers — Luxury Heritage E-Commerce Platform

A production-ready full-stack fine jewellery e-commerce platform built with **React 19**, **Express 5**, **MongoDB Atlas**, and **Cloudinary**. Engineered for fine jewellery boutiques featuring live bullion market rate lock-in, server-authoritative pricing, automated PDF tax invoicing, administrator-verified settlement workflows, and a full luxury storefront + admin dashboard.

---

## Live Deployment

- **Frontend (Vercel):** `https://aj-jewellers.vercel.app`
- **Backend API (Render):** `https://aj-jewellers-api.onrender.com` (`GET /health`)
- **Media Storage:** Cloudinary CDN + authenticated private receipt storage (with local `/uploads` fallback in offline development)

---

## Key Features

- **Server-Authoritative Bullion Pricing & Rate Lock:** Calculates item prices from live database metal rates (`24K`, `22K`, `18K`, `14K` Gold, `Silver`), making charges, diamond value, and GST with time-bounded lock validation.
- **Dynamic Catalog & Multi-Variant Support:** Responsive image sets (`original`, `400w`, `800w`, `1600w` WebP), multi-video galleries (`MP4`/`WebM`), purity/weight/stock variants, and automatic stock status synchronization.
- **Bank Transfer, UPI & Boutique Cash Settlements:** Online card gateways (Razorpay) are intentionally decommissioned (`410 Gone`). Admins review uploaded private payment evidence and verify settlements (`Pending` -> `Awaiting Verification` -> `Paid`).
- **Automated GST Tax Invoicing:** Branded PDF invoices generated dynamically via PDFKit, emailed on order/delivery milestones, and downloadable on demand.
- **Concierge Appointments & Personalized Newsletter:** Internal private-viewing scheduling (`POST /api/appointments`) and curated newsletter dispatches (`POST /api/newsletter/*`) driven by authenticated customer search history.
- **Defense-in-Depth Security:** Helmet headers, strict CORS allowlisting, JWT auth + `HttpOnly`/`Secure`/`SameSite` cookies, Zod schema validation, NoSQL sanitization (`express-mongo-sanitize`), `hpp`, rate limiting, and explicit HTML/regex sanitization.

---

## Technology Stack

| Layer | Technologies | Notes |
|---|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router 7, Lucide Icons, Leaflet / Google Maps | Route-level lazy loading, `ErrorBoundary`, `aj_admin_*` / `aj_jewellers_*` token isolation |
| **Backend** | Node.js, Express 5, Mongoose 9, Zod 4, Helmet, Express Rate Limit | Strict CORS, HPP, MongoDB query sanitization, centralized error handling |
| **Media & Storage** | Sharp, Multer (memory), Cloudinary SDK v2 | Image EXIF-stripping + responsive CDN transforms + private `authenticated` receipts |
| **Email & PDFs** | Nodemailer (Gmail SMTP), PDFKit, Archiver, json2csv | Escaped HTML emails, on-demand tax invoices, 4-month admin archive ZIP export |
| **Hosting** | Vercel (`client/vercel.json`) + Render Free (`render.yaml`) + MongoDB Atlas | Split-host `$0` production architecture |

---

## Project Documentation Index

| Document | Purpose |
|---|---|
| [PRD.md](./PRD.md) | Product requirements, personas, core flows, and out-of-scope boundaries |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System topology, folder map, API endpoints, and database schema catalog |
| [DESIGN.md](./DESIGN.md) | Heritage Luxury palette, typography, CSS animations, and UI standards |
| [RULES.md](./RULES.md) | Engineering, security, auth-separation, and deployment rules |
| [TASKS.md](./TASKS.md) | Completed milestones, launch verification tasks, and post-launch backlog |
| [MEMORY.md](./MEMORY.md) | Architecture decisions, deployment gotchas, and environment inventory |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Step-by-step Vercel + Render + Cloudinary + MongoDB Atlas setup |
| [SECURITY.md](./SECURITY.md) | Security controls (`SEC-01`–`SEC-16` + post-audit hardening) |
| [TESTING.md](./TESTING.md) | Automated unit/DB test suites, build/lint commands, and QA checklist |
| [BACKUP_RECOVERY.md](./BACKUP_RECOVERY.md) | MongoDB Atlas backups, Cloudinary recovery, and incident response |

---

## Local Development Setup

### 1. Clone & Configure Environment
```bash
git clone https://github.com/Shasvat-pandey/AJ-jewellers.git
cd AJ-JEWELLERS-PROJECT
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Fill in `MONGODB_URI`, a 32+ character `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, and optionally `CLOUDINARY_*` inside `server/.env` (leave `client/.env` defaults for local Vite proxy).

### 2. Install & Run
```bash
# Terminal 1 — Backend API (Port 5000)
cd server
npm install
npm run dev

# Terminal 2 — Frontend Client (Port 5174)
cd client
npm install
npm run dev
```
Visit `http://localhost:5174` (Vite proxies `/api` and `/uploads` to `http://localhost:5000`).
