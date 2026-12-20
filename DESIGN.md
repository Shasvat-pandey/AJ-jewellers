# AJ Jewellers — Design System & UI Specification (`DESIGN.md`)

## 1. Aesthetic Direction

**Luxury Heritage Atelier:** Warm deep maroon surfaces paired with antique gold accents, parchment-cream reading cards, refined serif headings, and fluid metallic wave button transitions. Designed to evoke bridal craftsmanship and heirloom trust without visual clutter.

---

## 2. Color Palette

Defined in [client/tailwind.config.ts](./client/tailwind.config.ts) and [client/src/index.css](./client/src/index.css):

| Token / Usage | Hex | Role |
|---|---|---|
| `maroon` (`DEFAULT`) | `#3B0E17` | Base page / hero canvas background |
| `maroon.deep` | `#2A0A10` | Deepest header, hallmark strip, admin sidebar, footer |
| `brand-burgundy` | `#4A0E1B` | Primary headings, CTAs, borders, active admin highlights |
| `gold` | `#C9A24B` | Accents, hairline dividers, icons, borders, hover fill |
| `brand-gold` | `#D4AF37` | Highlight gold / hover crest accents |
| `ivory` | `#F3E9D8` | Primary light typography on dark maroon surfaces |
| `brand-light` / Cards | `#FDFBF7` / `#FDFBF4` | Light storefront sections, checkout, account & invoice cards |
| `rose` | `#E7C9B8` | Subtle warm highlights |
| Muted Body Copy | `#7A6A5C` | Secondary labels, specs, timestamps on light backgrounds |

---

## 3. Typography

Loaded via Google Fonts in [client/src/index.css](./client/src/index.css):

- **Display / Headings / Serif:** `"Cormorant Garamond", serif` (weights `400`, `500`, `600`, `700` + italic) — used for titles, prices, hero headlines, and luxury editorial sections.
- **UI Labels & Controls (`font-jost` utility / body font variables):** Configured in Tailwind theme (`"Cormorant Garamond"` / `Jost` font-face import with uppercase `tracking-[0.15em]`–`[0.25em]` micro-labels).
- **Script Accent (`--font-script`):** `"Alex Brush", cursive` — decorative heritage signature touches.

---

## 4. Signature Interactive Effects ([client/src/index.css](./client/src/index.css))

- **`.btn-wave` / `.btn-wave-gold`:** Primary luxury liquid-wave hover button for dark/maroon buttons. Pseudo-elements (`::before`, `::after`) sweep a `#D4AF37` / `#C9A24B` circular wave upward on hover while shifting text & SVG stroke to `#2A0A10` and adding a gold shadow.
- **`.btn-wave-burgundy`:** Reverse liquid-wave hover button for ivory/gold buttons, sweeping `#3B0E17` / `#4A0E1B` upward and shifting text/icons to `#FDFBF4`.
- **`.product-img-skeleton`:** Fixed-aspect shimmering skeleton (`rgba(74,14,27,0.06)` -> `rgba(201,162,75,0.18)`) preventing layout shift (CLS) while product WebP images load.
- **Hero Carousel Keyframes:** `heroSlideInFromRight`, `heroSlideOutToLeft`, `heroContentFadeUp`, `heroCircleTimer`.
- **Gold Rate Ticker:** `.animate-marquee` (28s linear infinite horizontal banner).
- **Accessibility:** `@media (prefers-reduced-motion: reduce)` collapses animations/transitions to `0.001ms`.

---

## 5. Layout, Media & Map Standards

- **Image Aspect & Responsive Sources:** Storefront cards use `<ProductImage>` with `srcSet` (`400w`, `800w`, `1600w`) and lazy-loaded media; product gallery supports multi-image zoom plus multi-video (`MP4`/`WebM`) switching.
- **Image Cropping (`ImageCropper.tsx`):** Admin product uploads pass through `react-easy-crop` exporting `800×800` square JPEGs before hitting Sharp + Cloudinary.
- **Delivery Map (`GoogleDeliveryMap.tsx`):** Unified Map/Satellite switcher, floating selected-location card (`4` decimal lat/lng coordinates), GPS locate action, and automatic Leaflet fallback styled in `#4A0E1B` + `#C9A24B` when `VITE_GOOGLE_MAPS_API_KEY` is omitted.
- **Responsive Breakpoints:** Designed cleanly across Mobile (`320px–425px` with slide-out drawer nav), Tablet (`768px`), Laptop (`1024px–1366px`), and Desktop (`1440px+`).
