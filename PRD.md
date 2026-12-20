# AJ Jewellers — Product Requirements Document (`PRD.md`)

## 1. Product Vision & Scope

**AJ Jewellers** is a luxury heritage fine jewellery e-commerce web application built for direct-to-consumer jewellery sales, live bullion-indexed pricing, boutique appointment scheduling, and administrator-verified external bank/cash settlements.

- **Target Deployment:** Free split-host cloud stack (`Vercel` SPA frontend + `Render` Express API + `MongoDB Atlas` + `Cloudinary` media).
- **Live URLs:** Frontend `https://aj-jewellers.vercel.app` · Backend API `https://aj-jewellers-api.onrender.com`.

---

## 2. User Personas

| Persona | Entry Points | Primary Needs |
|---|---|---|
| **Boutique Customer** | `/`, `/collections`, `/products/:productId`, `/bag`, `/checkout`, `/account`, `/visit-us` | Browse hallmarked gold/diamond/silver pieces, lock live gold rates before checkout, track deliveries with GPS pins, download GST tax invoices, submit verified purchase reviews, manage saved addresses, and book private viewings. |
| **Store Administrator** | `/admin-loginxyz`, `/admin-dashboard` | Manage product catalog (images, multi-video galleries, metal/weight/stock variants), update live bullion market rates and bank details, review private payment evidence (`UTR`/receipts), confirm payments, manage returns/resizing, moderate reviews, manage appointments, suspend/reactivate customers, and export 4-month compliance archives. |

---

## 3. Core Functional Requirements (Implemented)

### 3.1 Catalog, Bullion Rate Lock & Dynamic Pricing
- **Catalog Filtering & Search:** Filter by category, keyword search (`$regex`-escaped), favorites, bridal vault, everyday collections, and optional pagination (`page`, `limit <= 100`).
- **Live Market Rates (`StoreSettings.marketRates`):** `rate24k`, `rate22k`, `rate18k`, `silver`, `diamond`, and configurable `lockDurationMinutes` (`default: 15`).
- **Server-Authoritative Pricing (`POST /api/orders`, `POST /api/orders/validate-cart`):** Item price = `(Metal Rate × Weight) + Diamond Value + Making Charges (%) + GST (%)` (or fixed `price` when weight is absent). Client prices and expired rate locks are never trusted.
- **Inventory & Variant Hooks:** MongoDB transactions (`mongoose.startSession`) deduct stock atomically at order placement and restore stock idempotently once upon cancellation (`inventoryRestocked` guard).

### 3.2 Authentication & Account Management
- **OTP Registration:** Email verification (`POST /api/users/send-otp`) issues bcrypt-hashed 6-digit OTPs with 10-minute TTL (`Otp.js`).
- **Dual-Context Isolation:** Customer sessions (`aj_jewellers_token` / `aj_jewellers_user`) and Admin sessions (`aj_admin_token` / `aj_admin_user`) are strictly separated. Admin credentials cannot authenticate via customer portals.
- **Account Portal (`/account`):** Profile overview, edit profile modal (`?complete=1` gated strictly for incomplete new profiles), saved multi-address book, wishlist, order tracking timeline, invoice downloads, appointment status, review history, and logout cleanup.

### 3.3 Checkout, Payments & Tax Invoicing
- **Supported Payment Methods:**
  1. **Cash / Cash on Delivery / Pay at Boutique**
  2. **Bank Transfer / External UPI** (displays store `bankDetails`: account name, number, bank, IFSC, UPI ID from `StoreSettings`)
- **Delivery Location Capture:** Interactive doorstep pin (`GoogleDeliveryMap` with automatic Leaflet fallback when `VITE_GOOGLE_MAPS_API_KEY` is omitted), landmark, and Google Maps link.
- **Order Lifecycle:** `Pending` / `Processing` -> `Shipped` -> `Delivered` / `Cancelled`; payment lifecycle: `Pending` -> `Awaiting Verification` (evidence attached) -> `Paid` / `Failed` / `Refunded`.
- **Returns & Resizing (`POST /api/orders/:id/return`):** Customers can request `Return` or `Resizing` on `Delivered` orders; admins approve/reject via `PUT /api/orders/:id/return-status`.
- **PDF Invoices (`GET /api/orders/:id/invoice`):** Generated on demand via PDFKit (`invoiceGenerator.js`) showing pending vs. paid stamps, itemized specs, and optional locked rate metadata; automatically emailed upon `Delivered` + `Paid`.

### 3.4 Customer Engagement & Concierge
- **Verified Product Reviews:** Restricted to authenticated customers with a `Delivered` order containing that product (max 1 review per user/product); admin moderation (`Pending`, `Approved`, `Rejected`, delete).
- **Private Viewing Appointments (`/visit-us`):** Authenticated or guest booking with store email notification and customer cancellation support.
- **Personalized Newsletter Engine:** Captures subscriber interests/search history (`POST /api/newsletter/subscribe` & authenticated `POST /api/newsletter/sync-activity` with 2-hour cooldown) and emails matching catalog picks.
- **Contact Concierge (`/contact`):** Rate-limited, Zod-validated inquiry submission forwarded to store email with HTML escaping.

---

## 4. Non-Functional Requirements

- **Security:** `JWT_SECRET >= 32` chars in production, `HttpOnly`/`Secure`/`SameSite` cookies + Bearer headers, strict CORS allowlist, Zod validation, `express-mongo-sanitize`, `hpp`, rate limiters on auth/OTP/contact/order/appointment/newsletter routes, and private payment evidence restricted behind `protect, admin`.
- **Media Reliability:** Sharp validation (`300px`–`6000px`, EXIF stripping, `<= 8 MB`), video magic-byte verification (`<= 50 MB`), and Cloudinary persistence across container restarts.
- **Accessibility & UX:** Error boundary fallback, reduced-motion CSS support, responsive mobile/tablet/desktop layouts, and skeleton loading states.

---

## 5. Explicitly Out of Scope

- **Online Payment Gateways (Razorpay / Stripe / Card Processors):** Permanently decommissioned. `/api/payment/*` returns `HTTP 410 Gone`, and `services/razorpay.js` is a retired stub.
- **Multi-Currency / International Shipping Zones:** Prices, GST (`3%` default), 10-digit mobile numbers, and 6-digit pincodes are scoped to **INR (`₹`) / India**.
- **Native Mobile Apps / SSR:** Client is a client-rendered React 19 Vite SPA.
