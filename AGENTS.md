# OxidStore Storefront — AI Agent & Engineering Rules

This repository is a custom Storefront built on the **Bangul (`방울`)** design system for **OxidStore** (`https://github.com/oxid-store/oxid-store`).

## Golden Rules (Never Violate)

1. **Monetary values are always integer cents (`i64`):** Never send floating-point amounts to the API. Always format prices with `formatCents(cents)` from `src/lib/api.ts`, which dynamically reads `default_locale` and `default_currency` from `GET /api/v1/storefront/settings`.
2. **Real available stock:** Always check `variant.available_stock` (`stock_quantity - reserved_quantity`) before enabling Add-to-Cart.
3. **Per-variant images:** When a shopper selects a variant with a non-null `variant.image_url`, display `resolveMediaUrl(variant.image_url)` as the main product photo (falling back to `product.images[0].url`).
4. **Always resolve media URLs:** Wrap every image URL in `resolveMediaUrl(url)` from `src/lib/api.ts` so both local `/media/...` and external S3/R2/MinIO URLs work in both same-origin and external-host deployments.
5. **Anonymous & Authenticated Carts:** Persist `cart.id` in `localStorage`. On customer login/register, `saveCustomerAuth()` calls `POST /api/v1/storefront/carts/{id}/attach` automatically.
6. **No Admin links:** Never add links pointing to `/admin` inside the public Storefront UI.
7. **Dual-Mode API Base:** Always use `api()` from `src/lib/api.ts` so the storefront works both as a `.zip` uploaded in `/admin/storefront` (`VITE_API_URL=""`) and as an externally hosted frontend (`VITE_API_URL="https://api.yourstore.com"`).

## Storefront conventions

- Address forms start with the ZIP or postal code.
- Password recovery: `/account/forgot-password` and `/account/reset-password?token=...`. OxidStore e-mails the second path, so every theme must provide it.
- This storefront stays on Vue. Search and AI crawler metadata (SEO/GEO) is planned to be rendered by the OxidStore core into `index.html`, so no server-side rendering framework is needed. It is not available yet.

## Bangul Design System Quick Reference

- Single-file brand & flavor config: `src/store.config.ts`
- Core CSS tokens & components: `src/styles/bangul.css`
- Reusable classes: `.bg-card`, `.bg-card--lift`, `.bg-btn`, `.bg-btn--primary`, `.bg-btn--sm`, `.bg-chip`, `.bg-chip--on`, `.bg-field`, `.bg-bubble`, `.bg-seal`
- Flavors: Acid Lime (`#C6FF1F`), Candy Pink (`#FF4FA3`), Fizzy Soda (`#3DE0FF`), Sweet Yuja (`#FFE14A`)

## Key OxidStore Headless Endpoints

- `GET /api/v1/storefront/settings` — Store name, description, support email, locale, default & accepted currencies, units.
- `GET /api/v1/storefront/collections` — Collections ordered by `position`.
- `GET /api/v1/storefront/products?search=&collection=&page=1&per_page=20` — Active products with `variants`, `images`, `collections`.
- `GET /api/v1/storefront/products/{slug}` — Single product detail.
- `POST /api/v1/storefront/carts`, `POST .../items`, `PATCH .../items/{id}`, `DELETE .../items/{id}`, `POST .../coupon`, `DELETE .../coupon`, `POST .../attach`
- `GET /api/v1/storefront/payment-methods` & `POST /api/v1/storefront/checkout`
- `POST /api/v1/storefront/shipping/rates` quotes services. Checkout sends `shipping_service_code` and `shipping_plugin_slug`; the server calculates shipping and discounts.
- `POST /api/v1/storefront/auth/register`, `POST .../auth/login`, `GET .../auth/me`, `GET /api/v1/storefront/orders`

## Store e-mails (`public/emails/`)

`emails/<key>.html` replaces the look of the store's e-mail with that key (see the README for keys and variables); `_layout.html` wraps them with `{content}`. Only `{variables}` are replaced, with escaped values; use `{link_attr}`-style names inside attributes. Keep inline CSS and tables for mail clients, and keep the Bangul palette (`#f4f9e6`, `#fcfff2`, `#17261d`, `#c6ff1f`, candy `#ff4fa3` `#3de0ff` `#ffe14a`). The folder is never served to visitors.

## Theme version (`public/theme.json`)

OxidStore requires `theme.json` next to `index.html`: `slug`, `name`, `version` (SemVer) and an optional `min_oxidstore_version`. Bump `version` before every upload that changes the theme: the same version with different content is refused. The Admin keeps previous versions for rollback.
