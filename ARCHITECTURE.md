# AJ Jewellers — System Architecture (`ARCHITECTURE.md`)

## 1. High-Level Topology

AJ Jewellers uses a decoupled MERN architecture running on a `$0/month` split-cloud topology:

```mermaid
flowchart LR
    User["Customer / Admin Browser"] -->|HTTPS SPA| Vercel["Vercel Static CDN\nhttps://aj-jewellers.vercel.app"]
    User -->|REST API + Bearer JWT / Cookie| Render["Render Free Web Service (Express 5)\nhttps://aj-jewellers-api.onrender.com"]
    Render -->|Mongoose 9 TLS| Atlas[("MongoDB Atlas\nDatabase: aj-jewellers")]
    Render -->|Images / Videos / Private Evidence| Cloudinary["Cloudinary Cloud\n(CDN + Authenticated Receipts)"]
    Render -->|Nodemailer SMTP| Gmail["Gmail SMTP\n(OTP, Invoices, Alerts, Newsletter)"]
    Uptime["UptimeRobot (Optional /health ping)"] -->|GET /health every 5m| Render
```

---

## 2. Repository Layout

```text
AJ-JEWELLERS-PROJECT/
├── client/                          # React 19 + Vite 8 + Tailwind CSS v4 SPA (Vercel rootDir)
│   ├── public/                      # Static icons, banners, robots.txt, sitemap.xml
│   ├── src/
│   │   ├── assets/                  # Bundled hero WebP images, categories, promos, intro MP4 videos
│   │   ├── components/
│   │   │   ├── Admin/
│   │   │   │   ├── Components/      # AddProductForm, InventoryView, OrdersView, ReviewsView,
│   │   │   │   │                    # AppointmentsView, CustomersView, SettingsView, ImageCropper
│   │   │   │   ├── Dashboard/       # AdminDashboard.tsx
│   │   │   │   └── Pages/           # AdminLogin.tsx
│   │   │   ├── Common/
│   │   │   │   ├── context/         # AuthContext.tsx, ToastContext.tsx
│   │   │   │   └── *.tsx            # AdminRoute, AuthModal, ErrorBoundary, Navbar, Footer,
│   │   │   │                        # Hero, Goldratebanner, CountingRate, GoogleDeliveryMap, Trustbadges
│   │   │   └── User/
│   │   │       ├── Components/      # Privateviewing, CategoryScroll, Collectionsplit,
│   │   │       │                    # Instagramfeed, IntroSplash, ProductGallery, ProductImage,
│   │   │       │                    # ReviewCarousel, ReviewModal
│   │   │       └── Pages/           # Home, NotFoundPage, AboutPage, Bridalvaultpage, CareGuidePage,
│   │   │                            # CategoryDetailPage, Ourcollectionspage, GoldRatePage,
│   │   │                            # EverydayGoldPage, ProductDetailPage, BagPage, CheckoutPage,
│   │   │                            # OrderConfirmedPage, SearchPage, WishlistPage, FavouritesGrid,
│   │   │                            # Legal/{Contact,Faq,Privacy,Refund,Shipping,Terms},
│   │   │                            # Account/{AccountPage,LoginPage,SignupPage,AppointmentsPage,modals/,tabs/}
│   │   ├── hooks/                   # useAdminAuth.ts, useLocalAuth.ts
│   │   ├── types/                   # index.ts shared TypeScript types
│   │   └── utils/                   # api.ts, imageUrl.ts, price.ts, wishlist.ts
│   ├── eslint.config.js             # ESLint flat config
│   ├── tailwind.config.ts           # Brand color & typography theme
│   ├── tsconfig.json                # TypeScript config
│   ├── vercel.json                  # Vercel Vite build, SPA rewrite, asset cache headers
│   ├── .vercelignore                # Excludes node_modules, dist, .env* on CLI uploads
│   └── vite.config.js               # Local dev/preview proxy to http://localhost:5000
├── server/                          # Node.js + Express 5 REST API (Render rootDir)
│   ├── config/db.js                 # MongoDB Atlas connection (serverSelectionTimeoutMS: 10000)
│   ├── fonts/dejavu-fonts-ttf-2.37/ # Embedded TTF fonts for PDFKit invoice rendering
│   ├── middleware/
│   │   ├── auditMiddleware.js       # Admin write audit logging with sensitive key redaction
│   │   ├── authMiddleware.js        # protect, admin, optionalProtect (Bearer + Cookie)
│   │   ├── imagePipeline.js         # Sharp validation/transcoding + video magic-byte & cloud upload
│   │   ├── upload.js                # Multer memoryStorage gate (7 images <=8MB, 2 videos <=50MB)
│   │   └── validate.js              # Generic Zod request validator
│   ├── models/                      # 11 Mongoose models (listed in Section 4)
│   ├── routes/                      # 8 Express routers (listed in Section 3)
│   ├── scripts/                     # syncAdminAndCustomers.js
│   ├── services/
│   │   ├── archiveCleaner.js        # Daily 02:00 cron deleting local invoice caches >127 days
│   │   ├── cloudinaryService.js     # Cloudinary buffer upload, transforms, signed private URLs, destroy
│   │   ├── imageService.js          # Sharp media processing + Cloudinary/local fallback + cleanup
│   │   ├── invoiceGenerator.js      # Branded A4 PDF invoice builder via PDFKit
│   │   ├── newsletterService.js     # Personalized recommendation & HTML email builder
│   │   └── razorpay.js              # Retired payment gateway stub
│   ├── test/                        # payment.test.js, authSeparation.test.js, loop analysis scripts
│   ├── utils/sanitize.js            # escapeRegex, escapeHtml, safeErrorMessage
│   ├── validators/schema.js         # Strict Zod input validation schemas
│   ├── seedAdmin.js                 # Env-driven admin creation/update utility
│   ├── set-logo.js                  # CLI helper for default StoreSettings logo
│   └── server.js                    # Express initialization, security middleware, routes, graceful shutdown
├── render.yaml                      # Render Blueprint (backend-only aj-jewellers-api, plan: free)
└── *.md                             # Root engineering, product, security & operations docs
```

---

## 3. API & Request Lifecycle

### Global Middleware Chain ([server/server.js](./server/server.js))
1. `helmet({ crossOriginResourcePolicy: false })`
2. Strict `cors()` allowlist from `CLIENT_URL` / `ALLOWED_ORIGINS` (`methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`, `credentials: true`)
3. `cookieParser()`
4. `auditLog` (records admin non-GET writes after `res.finish` with redacted secrets)
5. `express.json({ limit: '10kb' })`
6. `express-mongo-sanitize` & `hpp()`
7. Protected evidence route `GET /api/orders/:id/payment-evidence/:filename` (`protect, admin`) — streams local file or proxies signed Cloudinary `authenticated` download URL.
8. Static `/uploads` (explicitly blocks `/evidence` paths with `403`, adds `Cross-Origin-Resource-Policy: cross-origin`).
9. Domain routers + `/health` (`/api/health`) + 404 handler + centralized error handler (`err.status || err.statusCode || 500`, masking internal `500` details in production).

### Endpoint Groups

| Base Path | Router | Auth / Key Notes |
|---|---|---|
| `/health`, `/api/health` | Inline in `server.js` | Public; reports service status, Mongoose `readyState`, uptime. |
| `/api/products` | [productRoutes.js](./server/routes/productRoutes.js) | Public `GET` (`escapeRegex`, optional `page`/`limit`); `protect, admin` `POST`/`PUT`/`DELETE` with `multiUpload` + `imagePipeline` + `productSchema`. |
| `/api/orders` | [orderRoutes.js](./server/routes/orderRoutes.js) | `protect` checkout (`POST /validate-cart`, `POST /` transactional stock & server pricing), `GET /`, `GET /:id`, `GET /:id/invoice`, `POST /:id/return`; `protect, admin` evidence upload, payment verification, order status/return status, resend email, `/admin/export-archive`. |
| `/api/users` | [userRoutes.js](./server/routes/userRoutes.js) | Rate-limited `POST /send-otp`, `/register`, `/login`, `/contact`; `POST /logout`; `protect` `GET /me`, `PUT /:id`; `protect, admin` `GET /`, `GET /customers`, `GET /admins`, `PUT /:id/status`. |
| `/api/reviews` | [reviewRoutes.js](./server/routes/reviewRoutes.js) | Public `GET /product/:productId` (Approved); `protect` `POST /` (verified delivered purchase only) & `GET /my`; `protect, admin` `GET /`, `PATCH /:id/status`, `DELETE /:id`. |
| `/api/appointments` | [appointmentRoutes.js](./server/routes/appointmentRoutes.js) | Rate-limited `optionalProtect` `POST /`; `protect` `GET /my`, `PUT /:id/cancel`; `protect, admin` `GET /`, `PUT /:id/status`. |
| `/api/newsletter` | [newsletterRoutes.js](./server/routes/newsletterRoutes.js) | Rate-limited `POST /subscribe` (`optionalProtect`); `protect` `POST /sync-activity`; `protect, admin` `GET /subscribers`. |
| `/api/settings` | [settingsRoutes.js](./server/routes/settingsRoutes.js) | Public `GET /`; `protect, admin` `PUT /` with allowlisted market rates, business info, and notifications. |
| `/api/payment` | [paymentRoutes.js](./server/routes/paymentRoutes.js) | Always returns `HTTP 410 Gone`. |

---

## 4. Database Models (`server/models/`)

| Model | Collection | Key Purpose & Indexes |
|---|---|---|
| `User` | `users` | Unified user account (`role`, `status`, bcrypt pre-save hook, `addresses[]`, `notifications`); indexed on `role`, `status`, unique `email`. |
| `Admin` | `admins` | Isolated admin records (`role: 'admin'` immutable); indexed on unique `email`, `status`. |
| `Customer` | `customers` | Isolated customer mirror (`role: 'customer'` immutable); indexed on unique `email`, `status`. |
| `Product` | `products` | Jewellery SKU, metal/weight/makingCharges/GST, `variants[]`, responsive `images[]`, `videoUrls[]`; auto-calculates stock/status via pre-hooks; indexed on `{ category, status }`, `{ createdAt: -1 }`, unique `sku`. |
| `Order` | `orders` | Order items, server-calculated totals, locked gold rate metadata, delivery GPS coords, `paymentStatus`/`orderStatus`, `evidence[]` (local or Cloudinary metadata), `history[]`, `returnRequest`, `inventoryRestocked` guard. |
| `Review` | `reviews` | Verified product rating, comment, `images[]`, moderation `status`; indexed on `{ product, status }`, `{ product, user }`. |
| `Appointment` | `appointments` | Private viewing booking (`customerName`, `phone`, `userLocation`, `preferredDate`, `interests`, `status`); indexed on `status`, `preferredDate`, `createdAt`. |
| `StoreSettings` | `storesettings` | Singleton store bullion rates, lock window, business info, bank details, and notification toggles. |
| `NewsletterSubscriber` | `newsletter_subscribers` | Email, accumulated `searchHistory[]`, cooldown `lastEmailSentAt`; indexed on unique `email`, `isActive`. |
| `Otp` | `otps` | Hashed 6-digit registration codes with `expires: 600` TTL index. |
| `AuditLog` | `auditlogs` | Redacted admin write-action audit trail (`adminId`, `action`, `endpoint`, `payload`, `ipAddress`). |

---

## 5. Frontend State & Auth Flow

- **API Resolution ([client/src/utils/api.ts](./client/src/utils/api.ts)):** Uses `import.meta.env.VITE_API_BASE` in production (ignoring loopback URLs if opened from a remote domain) and falls back to relative `""` for Vite proxy in dev/preview.
- **Session Separation:** Customer logins (`AuthContext.tsx`) write `aj_jewellers_token` / `aj_jewellers_user` and reject admin accounts; Admin login (`AdminLogin.tsx`) writes `aj_admin_token` / `aj_admin_user`. All file/PDF/evidence downloads call `openAuthenticatedFile()` using `Authorization: Bearer` headers and Blob URLs.
- **Media Resolution ([client/src/utils/imageUrl.ts](./client/src/utils/imageUrl.ts)):** Passes through full `https://` Cloudinary URLs untouched while prefixing `/uploads/...` relative paths with `API_BASE` (stripping stale `localhost` origins).
