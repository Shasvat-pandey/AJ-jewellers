# AJ Jewellers — Luxury Heritage E-Commerce Platform

A production-grade, full-stack fine jewellery e-commerce platform built with **React 19**, **Express 5**, and **MongoDB Atlas**. Engineered for fine jewellery boutiques with live bullion price synchronization, dynamic BIS hallmarking, automated PDF tax invoicing, and administrator-verified external settlement workflows.

---

## 🌟 Key Features

- **Live Bullion Synchronization:** Server-authoritative gold and silver market rate calculation with lock-in duration.
- **Dynamic Category & Variant Catalog:** Multi-image responsive WebP variants, purity breakdown, making charges, and stock status tracking.
- **Concierge Appointments:** Book private boutique viewings with live location and automated email notifications.
- **Administrator Verification Workflow:** External UPI and bank transfer payment processing with proof-of-payment image review and status auditing.
- **Automated Tax Invoicing:** Branded PDF invoices generated on-the-fly with PDFKit and archived for compliance.
- **Intelligent Newsletter Engine:** Activity-linked subscriber profiling and personalized curation dispatches.
- **Security-First Architecture:** OWASP Top 10 defenses, strict CORS allowlisting, NoSQL injection filtering, Zod schema validation, and rate limiting.

---

## 🏗️ Architecture & Technology Stack

| Domain | Technology | Description |
|---|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Lucide Icons | Client SPA with route-level code splitting & luxury error boundary |
| **Backend** | Node.js, Express 5 | RESTful API service with helmet, hpp, xss-clean, and mongo-sanitize |
| **Database** | MongoDB Atlas, Mongoose 9 | Cloud database with multi-model architecture and compound indexing |
| **Media Pipeline** | Sharp, Multer | Memory-buffered image processing to responsive WebP variants |
| **Invoicing** | PDFKit, Archiver | Real-time GST invoice generation and ZIP archive consolidation |
| **Deployment** | Render (Web Service + Static Site) | Decoupled cloud architecture with persistent volume attachments |

---

## 🚀 Local Development Setup

### 1. Clone the repository
```bash
git clone https://github.com/your-username/AJ-JEWELLERS-PROJECT.git
cd AJ-JEWELLERS-PROJECT
```

### 2. Configure Environment Variables
Copy `.env.example` in both `server` and `client` directories:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Ensure `server/.env` includes a valid MongoDB connection string and a 32+ character `JWT_SECRET`.

### 3. Install Dependencies
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 4. Run the Development Servers
In separate terminal sessions:

```bash
# Terminal 1: Start Express API Server (Port 5000)
cd server
npm run dev

# Terminal 2: Start Vite Dev Client (Port 5174)
cd client
npm run dev
```

Visit `http://localhost:5174` in your browser.

---

## 🚢 Render Production Deployment

AJ Jewellers is configured for 1-click deployment on [Render](https://render.com) using [`render.yaml`](./render.yaml).

For comprehensive step-by-step instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

### Quick Summary:
1. **Backend Web Service:** Root directory `server`, build command `npm install`, start command `npm start`, health check `/health`.
2. **Frontend Static Site:** Root directory `client`, build command `npm install && npm run build`, publish directory `./dist`.
3. **Critical SPA Rewrite:** In Render Static Site ➔ **Redirects / Rewrites**, add Rewrite `/*` ➔ `/index.html`.
4. **MongoDB Atlas IP Allowlist:** Whitelist `0.0.0.0/0` in Atlas Network Access.

---

## 🔒 Security & Compliance

See [SECURITY.md](./SECURITY.md) for full vulnerability disclosure and defensive controls.
