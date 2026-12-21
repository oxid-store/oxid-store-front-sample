<p align="center">
  <img src="./public/favicon.svg" alt="OxidStore Logo" width="88" height="88" />
</p>

<h1 align="center">OxidStore — Bangul Storefront Starter</h1>

<p align="center">
  <strong>Official vibe-coder starter template for building custom Storefronts powered by the <a href="https://github.com/oxid-store/oxid-store">OxidStore</a> Headless API — styled with the Bangul (방울) bubble design system.</strong>
</p>

---

Built with **Vue 3 + TypeScript + Vite + Tailwind CSS v4**, this starter comes ready with:

- **Bangul (`방울`) Design System:** Night-first obsidian-green canvas, soap-film iridescent cards, glossy "filled means bubble" controls, and a live **Flavor Switcher** (Acid Lime, Candy Pink, Fizzy Soda, Sweet Yuja) + Day/Night toggle.
- **Complete E-Commerce Flows:** Store settings sync (name, currency, locale), search, **Collections filter**, **Compare-at-price SALE badges**, **per-variant image switching**, **Coupon apply/remove**, ACID checkout, and customer account/order history.
- **Vibe-Coder Kit:** 1-file rebranding in [`src/store.config.ts`](./src/store.config.ts), copy-paste AI prompts in [`docs/DESIGN.md`](./docs/DESIGN.md), and rules for assistants in [`AGENTS.md`](./AGENTS.md).
- **Dual-Mode Deploy:** Upload a `.zip` straight into **OxidStore Admin (`/admin/storefront`)** or deploy externally to **Vercel / Cloudflare Pages / Netlify**.

## Pages

Home, shop (`/shop`), collection (`/c/:slug`), product (`/p/:slug`), bag, checkout, account, password recovery, 404 and the footer pages edited in [`src/content/pages.ts`](./src/content/pages.ts). Menu, search and bag open as overlays. The design source is in [`design/`](./design/README.md).

## Sample catalog images

With products already created in your store, upload the sample images using an MCP token with the `catalog` scope (needs an OxidStore with `POST /api/v1/mcp/media`):

```bash
OXID_MCP_TOKEN=your_token python3 scripts/upload-images.py
```

## Quick Start

Make sure you have an OxidStore backend running locally (`http://localhost:5150`) or remotely.

```bash
git clone https://github.com/oxid-store/oxid-store-front-sample.git
cd oxid-store-front-sample
cp .env.example .env

npm install
npm run dev
```

Open `http://localhost:5174` — Vite automatically proxies `/api` and `/media` to `VITE_API_TARGET` (`http://localhost:5150`).

## Deploy Option 1 — Upload `.zip` to OxidStore Admin (Zero Extra Hosting)

Run (Node 22 or newer; the build always uses same-origin mode, whatever `.env` says):

```bash
npm run build:zip
```

Upload the generated `storefront-theme.zip` in **OxidStore Admin → Storefront (`/admin/storefront`)**. Your custom storefront goes live at `/` immediately.

### Or download it from GitHub

The **Storefront ZIP** workflow builds the theme on every push to `main` and on pull requests:

- Open the run in the **Actions** tab and download the `storefront-theme` artifact.
- Push a tag such as `v1.0.0` to publish a release with `storefront-theme.zip` attached.

## Deploy Option 2 — Vercel / Cloudflare Pages / Netlify

1. Connect this repository to your static host.
2. Set the environment variable:
   ```text
   VITE_API_URL=https://api.yourstore.com
   ```
3. Build command: `npm run build` · Output directory: `dist`.

## Make it yours with an AI assistant

Download or clone this repository, open it in your coding assistant and describe your store. The
assistant reads [`AGENTS.md`](./AGENTS.md) (rules and file map), [`docs/STORE_FLOWS.md`](./docs/STORE_FLOWS.md)
(what buying, paying and accounts must do), [`docs/DESIGN.md`](./docs/DESIGN.md) (look, with prompts
to copy) [`docs/EMAILS.md`](./docs/EMAILS.md) and [`docs/ANALYTICS.md`](./docs/ANALYTICS.md) (dataLayer and
GA4 events).

## Links

- [OxidStore](https://github.com/oxid-store/oxid-store)
- [Storefront API Guide](https://oxid-store.github.io/oxid-store/STOREFRONT_GUIDE.html)
- [Security Guide](https://oxid-store.github.io/oxid-store/SECURITY.html)
- [Security rules for theme developers](./SECURITY.md)

## Store e-mails (`public/emails/`)

The theme brings the look of every e-mail the store sends, in the Bangul style. See
[`docs/EMAILS.md`](./docs/EMAILS.md).

## Theme version (`public/theme.json`)

OxidStore requires `theme.json` next to `index.html`: `slug`, `name`, `version` (SemVer) and an optional `min_oxidstore_version`. Bump `version` before every upload that changes the theme: the same version with different content is refused. The Admin keeps previous versions for rollback.

## License

[MIT](./LICENSE). OxidStore itself is licensed under AGPL-3.0; a theme that only uses the public API
may use any license. The OxidStore name and logo are not covered by this license.
