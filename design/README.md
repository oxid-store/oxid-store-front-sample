# Bangul Storefront: design

Source file: `bangul-storefront.figcraft` (open with FigCraft). PNG previews are in `exports/`.

## Pages in the file

| Page | Content |
| :--- | :--- |
| 00 Foundations | Color, flavors, type, shape, spacing, motion spec |
| 01 Components | Product cards (desktop and mobile), navigation, footer, buttons, chips, fields, toast, alert |
| 02 Desktop (1440) | Home (Night and Day + Candy Pink), mega menu, search, collection, product, added toast, cart sheet, checkout, Pix, paid, sign in, orders, loading, 404, offline |
| 03 Mobile (390) | Home, menu, product, cart sheet, search |
| 04 Motion | "Pop to bag" storyboard and hero bubble float, linked as prototypes |
| 05 Store assets | Product and collection images, exported to `assets/` |

Main screens are linked as a clickable prototype.

## Tokens

Variable collections `Theme` (Night, Day) and `Flavor` (Acid Lime, Candy Pink, Fizzy Soda, Sweet Yuja).
Fonts: Bagel Fat One (display) and Comfortaa 500/700 (everything else).

## Motion

| Name | Spec | Where |
| :--- | :--- | :--- |
| Spring | `cubic-bezier(.34, 1.56, .64, 1)`, 360 ms | Hover and press |
| Press | scale `1.04, .97`, then `.94, 1.05` | Filled controls |
| Card lift | `translateY(-5px)`, art scale 1.05 | Product card hover |
| Bubble bob | -10 px, -2deg to 3deg, 5.2 s, offset delays | Hero bubbles |
| Wobble | `border-radius` morph, 6 s | Seal, hero bubble |
| Sheet in | `translateX(100%)` to 0, 420 ms spring; scrim 200 ms | Cart sheet |
| Pop to bag | art flies to the bag, 520 ms; count scales 1.4 to 1 | After a successful add |
| Search | scale .96 to 1, 240 ms | Search overlay |
| Marquee | linear, 24 s loop, pause on hover | Announcement band |
| Reduced motion | no loops, 120 ms fades | `prefers-reduced-motion` |

## Design versus API

The Vue storefront implements this design. Where the API has no data, the code uses `src/store.config.ts` or leaves the element out. No QR code is rendered, the free shipping bar is off by default, and shipping options appear only with an active shipping plugin and a dispatch ZIP set in the store.

These parts of the design are not backed by the endpoints listed in `AGENTS.md`. Decide how to feed each one before building it.

| Element | Note |
| :--- | :--- |
| Category art and product counts | Collections have no image or count field |
| Mega menu subcategories | Collections are a flat list |
| Sort, "Load more" | Sort has no documented parameter; pagination uses `page` and `per_page` |
| Color swatches | Must be derived from `variant.attributes` or the variant title |
| Free shipping bar, announcement, promo banner, marquee | Static content, belongs in `src/store.config.ts`; the free shipping rule must match the real shipping charge |
| "Goes well with" | No related products endpoint; could reuse the product's collection |
| Details, shipping and care accordions | Only `description` and `metadata` exist |
| Shipping options | `POST /api/v1/storefront/shipping/rates`; checkout sends the chosen `shipping_service_code` |
| Confirmation email sentence on the paid screen | Not documented; confirm or remove |
| Footer pages | Built in Vue from `src/content/pages.ts` with sample text; no screen in the design file yet |
| Offline and 404 screens | Need new routes or states |

## Placeholders

- Store name, products, prices and orders are fictional.
- Product art is vector illustration. Real stores show `variant.image_url` or `product.images[0].url` through `resolveMediaUrl()`.
- The QR code is decorative. Render the real `payment_payload`.

## Not designed yet

Mobile checkout, mobile account, tablet breakpoints, and hover or focus variants as component states.
