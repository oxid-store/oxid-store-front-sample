# Analytics and the dataLayer

The store already records the e-commerce events of Google Analytics 4. Turn them on in the OxidStore
Admin, in **Settings**, by adding a tracking script in the **analytics** category:

| You use | Script address |
| :--- | :--- |
| Google Tag Manager | `https://www.googletagmanager.com/gtm.js?id=GTM-XXXXXXX` |
| Google Analytics 4 directly | `https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX` |

Use one of the two. Do not paste Google's snippet in `index.html`: it would run before consent.

## Events

| Event | When |
| :--- | :--- |
| `view_item_list` | Products shown on the home, shop, collection or search page |
| `search` | A search results page opens |
| `view_item` | A product page opens |
| `add_to_cart`, `remove_from_cart` | The bag changes, from anywhere |
| `view_cart` | Bag page or bag panel |
| `begin_checkout` | Checkout opens |
| `add_shipping_info`, `add_payment_info` | The order is sent |
| `order_placed` | The order exists, paid or not (a custom event) |
| `purchase` | Once per order, when it is seen as paid |

With Tag Manager each one is `{ event, ecommerce }` in `dataLayer`: create a "Custom Event" trigger
with the same name and a GA4 tag with "Send Ecommerce data" from the data layer. With GA4 directly
nothing else is needed.

Values are in units of the currency (`129.9`), and `currency` comes from the store settings.

## Rules

- Nothing is recorded before the visitor accepts analytics cookies. Events from before that are not
  replayed.
- Never put an e-mail, name, document, phone or address in an event.
- Send events only through `src/lib/analytics.ts` (`track`), which checks consent.

## What this cannot count

`purchase` needs the customer's browser to see the paid order. Someone who pays a Pix or boleto and
never comes back, or buys without an account, is not counted. Use `order_placed` to compare, and the
Admin for the real revenue. For exact figures in an analytics tool, send the `order.paid` webhook of
OxidStore to it from a server.

## Adding an event

> Read AGENTS.md and docs/ANALYTICS.md. Record `add_to_wishlist` when a product is favourited, in
> `src/lib/analytics.ts`, with the same item shape. Run `npm run build`.
