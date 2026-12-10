# Store flows

What each part of the shop must do. All routes start with `/api/v1/storefront`. "Customer" means the
customer token is needed; `api()` sends it. The full reference is the
[Storefront Guide](https://oxid-store.github.io/oxid-store/STOREFRONT_GUIDE.html).

## Starting up

`GET /settings` gives the store name, locale, currency, support e-mail, whether to show the cookie
notice, the tracking scripts and whether customers can send messages. `initStorefront()` does this.

## Catalog

- `GET /collections`, `GET /manufacturers`
- `GET /products?search=&collection=&manufacturer=&page=&per_page=`
- `GET /products/{slug}`

A variant has `price_cents`, `compare_at_price_cents` (show "sale" when higher than the price),
`available_stock` and sometimes its own `image_url`, which replaces the main photo when chosen.

## Bag

`POST /carts` creates one; keep its `id` in the browser. Then `POST|PATCH|DELETE
/carts/{id}/items[/{item_id}]`, `POST|DELETE /carts/{id}/coupon`, and `POST /carts/{id}/attach`
after sign-in. See `ensureCart()` and the functions next to it.

## Checkout

1. `GET /payment-methods`. Each has `slug`, `methods` (`pix`, `boleto`, `credit_card`),
   `requires_document` and `card_form`.
2. `POST /shipping/rates` with `dest_zip` and the items. Digital-only bags have no shipping.
3. `GET /address/{zip}` fills the address when it can. Keep every field editable.
4. `POST /checkout` with `cart_id`, `payment_plugin_id`, `customer_email`, `shipping_address`,
   `shipping_service_code`, `shipping_plugin_slug`, and:
   - `payment_method`, when the plugin lists `methods`;
   - `customer_name` and `customer_document`, when `requires_document`;
   - `card`, only when `card_form` is true and the method is `credit_card`
     (`CardForm.vue` builds it; billing address fields appear when it differs from delivery).
5. Go to `/orders/{id}`.

A refused card still creates the order. It waits for payment, with the reason in
`payment_payload.notice`.

## The order page

Stock is held until `reservation_expires_at`. Show what `payment_payload` brings:

| Key | Show |
| :--- | :--- |
| `copy_paste`, `qr_code_image` (base64 PNG) | Pix code and QR |
| `digitable_line`, `boleto_url` | Boleto |
| `payment_url`, `checkout_url`, `url` | Button to the gateway's page |
| `card_brand`, `card_last_digits` | The card charged |
| `notice` | Why the last try failed |

With no `payment_external_id` there is no charge yet: `POST /orders/{id}/pay` creates one. Its body
is optional and takes `card`, `payment_method`, `customer_name`, `customer_document`, `save_card`.

Status: `pending_payment`, `paid`, `processing`, `shipped`, `delivered`, `returned`, `canceled`.

| Status | The customer can |
| :--- | :--- |
| `pending_payment` | Pay, or cancel |
| `paid` | Cancel (`POST /orders/{id}/cancel`): refunded and back to stock |
| `processing` | Ask to cancel with a message |
| `shipped` | Confirm arrival (`POST /orders/{id}/received`) |
| `delivered` | Request a return, download files |

- `GET /orders/{id}/after-sales`: shipments with tracking, returns, refunds.
- `POST /orders/{id}/returns` with `reason` and `items`; `POST /returns/{id}/cancel`.
- `GET|POST /orders/{id}/messages`, only while `customer_messages_enabled`.
- `GET /orders/{id}/downloads`: signed links of digital products.

## Account

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /auth/password/forgot`, `POST /auth/password/reset` (page `/account/reset-password?token=`)
- `PATCH /account/profile`, `POST /account/password` (answers a new token: store it)
- `/account/addresses`: list, add, change, delete, set default
- `GET /orders`

## Subscriptions

1. `GET /subscription-plans`; offer a plan on the product of its `variant_id`. A product with
   `subscription_only` shows no price, stock or bag button anywhere: only its plans.
2. Customer: `POST /subscriptions` with `plan_id` and `payment_plugin_id` answers `order_id`.
3. Open that order. It has no payment method yet, so `pay` sends `payment_method` and, when the
   plugin asks, `customer_name` and `customer_document`.
4. Paying by card, offer `save_card`: renewals are then charged to it. Without it the customer pays
   each renewal order.
5. `GET /subscriptions` gives `status`, `current_period_end`, `open_order_id` and `auto_charge`.
   `POST /subscriptions/{id}` with `action`: `pause`, `resume`, `cancel_at_period_end`,
   `keep_subscription`, `cancel_now`.

## Privacy (LGPD and GDPR)

Required, and already done in `lib/privacy.ts` and `CookieNotice.vue`: ask before tracking, record
the choice (`POST /privacy/consent`), show `GET /pages/privacy` and `/pages/terms` as plain text,
and let the customer download (`GET /account/export`) and delete (`POST /account/delete`) their data.
