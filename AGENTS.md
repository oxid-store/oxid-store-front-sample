# OxidStore Storefront — Engineering & API Rules

This project is a custom Storefront for **OxidStore** (`https://github.com/oxid-store/oxid-store`).

## Golden Rules

1. **Monetary values are always integer cents (`i64`):** Never send floating-point amounts to the API. Always format prices with `formatCents(cents)` from `src/lib/api.ts`, which reads `default_locale` and `default_currency` from `GET /api/v1/storefront/settings`.
2. **Real available stock:** Always check `variant.available_stock` (`stock_quantity - reserved_quantity`) before allowing Add to Cart.
3. **Per-variant images:** When a user selects a variant with a non-null `variant.image_url`, display `variant.image_url` as the main product image (falling back to `product.images[0].url`).
4. **Anonymous & Authenticated Carts:** Persist `cart.id` in `localStorage`. On login/register, call `POST /api/v1/storefront/carts/{id}/attach` with the customer JWT.
5. **No Admin links:** Never add links pointing to `/admin` inside the public Storefront UI.
6. **Dual-Mode API Base:** Always go through `api()` in `src/lib/api.ts` so the storefront works both as a same-origin `.zip` uploaded to `/admin/storefront` (`VITE_API_URL=""`) and as an externally hosted frontend (`VITE_API_URL="https://api.yourstore.com"`).

## Key Storefront Endpoints

- `GET /api/v1/storefront/settings` — Store name, description, support email, locale, default & accepted currencies, units.
- `GET /api/v1/storefront/collections` — Collections ordered by `position`.
- `GET /api/v1/storefront/products?search=&collection=&page=1&per_page=20` — Active products with `variants`, `images`, `collections`.
- `GET /api/v1/storefront/products/{slug}` — Single product detail.
- `POST /api/v1/storefront/carts`, `POST .../items`, `PATCH .../items/{id}`, `POST .../coupon`, `POST .../attach`
- `GET /api/v1/storefront/payment-methods` & `POST /api/v1/storefront/checkout`
- `POST /api/v1/storefront/auth/register`, `POST .../auth/login`, `GET .../auth/me`, `GET /api/v1/storefront/orders`
