# AJ Jewellers — Render Production Deployment Guide

This document provides complete, production-grade instructions for deploying the **AJ Jewellers** MERN stack application on [Render](https://render.com).

---

## 1. Architecture Overview on Render

AJ Jewellers is structured as a decoupled two-tier production architecture:

| Component | Render Service Type | Root Directory | Build Command | Start / Publish |
|---|---|---|---|---|
| **Backend API** | **Web Service** (Node) | `server` | `npm install` | `npm start` (or `node server.js`) |
| **Frontend UI** | **Static Site** | `client` | `npm install && npm run build` | `./dist` |

```
[ Browser / Client ]
        │
        ├──────────────────────► [ Render Static Site: aj-jewellers-web ]
        │                        (Vite React 19 SPA, Tailwind v4, SPA Rewrites)
        │
        └─────── /api/* ───────► [ Render Web Service: aj-jewellers-api ]
                                 (Express 5, JWT Auth, Sharp Media Pipeline)
                                        │
                                        ├──────► [ MongoDB Atlas (TLS 1.3) ]
                                        │
                                        └──────► [ Render Persistent Disk: /var/data/uploads ]
```

---

## 2. Prerequisites

1. **GitHub Repository:** The project repository must be pushed to GitHub.
2. **MongoDB Atlas Account:** An active MongoDB Atlas cluster (M0 free or M10+).
3. **Render Account:** An account on [render.com](https://render.com).

---

## 3. MongoDB Atlas Configuration (Crucial)

Render uses dynamic IP address pools on both free and standard instances. If you do not configure network access, your backend will fail to connect with a `connection timeout` error.

1. Log in to [MongoDB Atlas Console](https://cloud.mongodb.com).
2. In the left navigation, go to **Security** ➔ **Network Access**.
3. Click **Add IP Address**.
4. Select **Allow Access from Anywhere** (`0.0.0.0/0`).
5. Confirm that your database user has read/write privileges on the `aj-jewellers` database.
6. Copy your connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.hbczv7d.mongodb.net/aj-jewellers?retryWrites=true&w=majority
   ```

---

## 4. Step-by-Step Render Deployment

### Method A: One-Click Blueprint Deployment (Recommended)

The repository includes a ready-to-use [`render.yaml`](./render.yaml) file:

1. In your Render Dashboard, click **New +** ➔ **Blueprint**.
2. Select your `AJ-JEWELLERS-PROJECT` repository.
3. Render will automatically detect both the backend (`aj-jewellers-api`) and frontend (`aj-jewellers-web`) services, wire their environment variables, and configure disk storage.
4. Fill in the required secrets (`MONGODB_URI`, `EMAIL_USER`, `EMAIL_PASS`, `VITE_GOOGLE_MAPS_API_KEY`).
5. Click **Apply**.

---

### Method B: Manual Service Setup

#### Step 1: Deploy Backend Web Service (`aj-jewellers-api`)

1. In Render Dashboard, click **New +** ➔ **Web Service**.
2. Connect your GitHub repository.
3. Configure the service settings:
   - **Name:** `aj-jewellers-api`
   - **Region:** Singapore / Frankfurt / Oregon (select region closest to your users)
   - **Root Directory:** `server`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
4. Add **Environment Variables** in the Environment tab:
   | Variable | Value | Notes |
   |---|---|---|
   | `NODE_ENV` | `production` | Enables production security and error masking |
   | `PORT` | `10000` | Render binds traffic to this port |
   | `MONGODB_URI` | `mongodb+srv://...` | Your MongoDB Atlas connection URI |
   | `JWT_SECRET` | *32+ random characters* | Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `CLIENT_URL` | `https://aj-jewellers-web.onrender.com` | URL of your frontend static site (comma-separated if multiple) |
   | `EMAIL_USER` | `your-email@gmail.com` | Transporter email for customer invoices & booking alerts |
   | `EMAIL_PASS` | `your-app-password` | Gmail App Password or SMTP key |
   | `NOREPLY_EMAIL` | `no-reply@ajjewellers.in` | Store notification sender |
   | `UPLOADS_DIR` | `/var/data/uploads` | Path to persistent disk |
5. Add a **Persistent Disk** (Starter plan & above):
   - **Name:** `aj-jewellers-uploads`
   - **Mount Path:** `/var/data/uploads`
   - **Size:** `10 GB`
6. Click **Create Web Service**. Wait for the initial build and verify logs show:
   ```
   ✅ MongoDB Connected Successfully
   🚀 AJ Jewellers server running on port 10000
   ```
7. Copy your backend service URL (e.g. `https://aj-jewellers-api.onrender.com`).

---

#### Step 2: Deploy Frontend Static Site (`aj-jewellers-web`)

1. In Render Dashboard, click **New +** ➔ **Static Site**.
2. Connect your GitHub repository.
3. Configure the settings:
   - **Name:** `aj-jewellers-web`
   - **Root Directory:** `client`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `./dist`
4. Add **Environment Variables**:
   | Variable | Value | Notes |
   |---|---|---|
   | `VITE_API_BASE` | `https://aj-jewellers-api.onrender.com` | Your deployed backend URL (No trailing slash) |
   | `VITE_GOOGLE_MAPS_API_KEY` | *Your Google Maps API key* | Optional: for boutique map locator |
5. **CRITICAL: Configure SPA Routing Rewrite Rule**:
   - In your Static Site dashboard, navigate to **Redirects / Rewrites**.
   - Click **Add Rule**:
     - **Type:** `Rewrite`
     - **Source:** `/*`
     - **Destination:** `/index.html`
   > ⚠️ **Without this rule**, reloading any route like `/collections` or `/account` will return a 404 error!
6. Click **Create Static Site**.

---

## 5. Post-Deployment Verification Checklist

| Check | Action | Expected Result |
|---|---|---|
| **Health Check** | Visit `https://<api-url>/health` | `{"status":"ok","service":"aj-jewellers-api","database":"connected"}` |
| **Store Settings** | Visit `https://<api-url>/api/settings` | Returns store metadata, bullion rates, and business info |
| **Catalog API** | Visit `https://<api-url>/api/products` | Returns JSON catalog list |
| **SPA Landing** | Visit `https://<web-url>/` | Landing page renders with intro splash and hero carousel |
| **SPA Deep Links** | Refresh `https://<web-url>/collections` | Page reloads cleanly without 404 |
| **CORS Policy** | Check Network tab in DevTools | API calls succeed with `Access-Control-Allow-Origin: https://<web-url>` |
| **User Authentication** | Register a test account / Log in | Receives JWT token, updates profile cleanly |
| **Payment & Invoices** | Place an order and download invoice | Generates valid branded PDF invoice via `/api/orders/:id/invoice` |
