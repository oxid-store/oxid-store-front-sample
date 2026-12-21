# Rules for building on this storefront

This repository is a template: a complete store front for [OxidStore](https://github.com/oxid-store/oxid-store),
meant to be copied and redesigned into your own, usually with an AI coding assistant. These are the
rules the assistant follows. Read this file, then the one that matches the task:

| Task | Read |
| :--- | :--- |
| Change anything about buying, paying, accounts or orders | [`docs/STORE_FLOWS.md`](./docs/STORE_FLOWS.md) |
| Change colours, layout, copy, brand | [`docs/DESIGN.md`](./docs/DESIGN.md) |
| Change the e-mails | [`docs/EMAILS.md`](./docs/EMAILS.md) |
| Analytics, events, tags | [`docs/ANALYTICS.md`](./docs/ANALYTICS.md) |
| Add scripts, dependencies or anything that renders outside data | [`SECURITY.md`](./SECURITY.md) |
| Publish | [`README.md`](./README.md) |

## How the pieces fit

The store (products, prices, stock, orders, payments, customers) lives in the OxidStore server. This
repository is only the pages. It calls the public API under `/api/v1/storefront` and holds no secret
and no business rule: the server recalculates every price, discount and shipping cost.

Stack: Vue 3 with `<script setup lang="ts">`, vue-router, Tailwind CSS 4 and Vite. No state library:
shared state is plain `ref`s exported by `src/lib/`.

## Where things are

| Path | What it holds |
| :--- | :--- |
| `src/lib/api.ts` | `api()`, the response types, cart, sign-in, orders, `formatCents`, `resolveMediaUrl` |
| `src/lib/catalog.ts` | Collections, product search, sold out and sale helpers |
| `src/lib/privacy.ts` | Cookie consent, tracking scripts, legal pages |
| `src/lib/analytics.ts` | E-commerce events, sent only with consent |
| `src/lib/saved.ts` | Favourites and recently viewed (browser only) |
| `src/lib/ui.ts` | `notify`, `askConfirm`, overlays |
| `src/router.ts` | Every route |
| `src/views/` | One file per page |
| `src/components/` | Header, menus, bag, cards; `account/` and `order/` for those pages |
| `src/store.config.ts` | Brand copy, flavour, hero, banners, perks |
| `src/styles/bangul.css` | Colours, fonts and the `bg-*` classes |
| `src/content/pages.ts` | Text of the footer pages (sample text: replace it) |
| `public/theme.json` | Theme name and version |
| `public/emails/` | The look of the store's e-mails |

## Never break these

1. **Money is integer cents.** Send integers, show them with `formatCents()`.
2. **Call the API through `api()`.** It adds the base address and the customer token, so the theme
   works both uploaded to the store and hosted elsewhere.
3. **Wrap image addresses in `resolveMediaUrl()`.**
4. **Check `variant.available_stock`** before offering to buy.
5. **Never compute a price, discount or shipping to send to the server.** Send the choice
   (`coupon_code`, `shipping_service_code`), show what the server answers.
6. **Card data goes only in the body of checkout or `pay`.** Never put it in `localStorage`, a URL,
   a log, analytics or any state that outlives the form.
7. **Ask before saving a card** (`save_card`), with a way to refuse.
8. **Keep these paths.** E-mails and search engines point at them: `/p/:slug`, `/c/:slug`,
   `/orders/:id`, `/account`, `/account/reset-password`, `/privacy`, `/terms`.
9. **Keep `<div id="app"></div>` empty** in `index.html`. The server writes the SEO text there.
10. **Never insert server or catalog text as HTML** (`v-html`).
11. **Load no tracking script before consent**, and none from `index.html`.
12. **No links to `/admin`.**
13. **Price on request: use `priceRequestLink()`.** The store setting `price_request_url` can be a
    web page, a `mailto:` or a `tel:` link, not only WhatsApp. Open `http(s)` links in a new tab with
    `rel="noopener noreferrer"`, and label the button "Ask for the price" ("Ask on WhatsApp" only
    for `wa.me` links). `whatsapp_number` is the old setting, used when there is no link.
13. **Read only the documented keys of `payment_payload`** and follow only `https://` links from it.
14. **Do not write code for one payment or shipping plugin by name.** The server says what each one
    needs (`methods`, `requires_document`, `card_form`).
15. **Card installments.** Show the installment picker only when the chosen method is `credit_card`,
    the method has `supports_installments` and `GET /api/v1/storefront/installments?total_cents=` returns
    more than one option. Send only the number (`installments`), show the "Installment fee" line when
    `installment_fee_cents > 0`, and never compute a fee.

## Working on it

```bash
npm install
npm run dev        # http://localhost:5174, proxying the store at http://localhost:5150
npm run build      # type check and build: must pass before any change is done
npm run build:zip  # the file uploaded in Admin → Storefront
```

- Before publishing a change, raise `version` in `public/theme.json`. The same version with
  different content is refused.
- The exact request and response of every route is at `/api/openapi.json` on a running store. The
  types in `src/lib/api.ts` are what this theme uses. Do not invent fields.
- To pay a test order without a gateway, use the built-in `pix-mock` method.
- The visible text is in English and the e-mails are in Portuguese. Translate both to the store's
  language.
