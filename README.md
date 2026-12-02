<p align="center">
  <img src="./public/favicon.svg" alt="OxidStore Logo" width="88" height="88" />
</p>

<h1 align="center">OxidStore — Storefront Sample</h1>

<p align="center">
  <strong>Official starter template for building custom Storefronts powered by the <a href="https://github.com/oxid-store/oxid-store">OxidStore</a> Headless API.</strong>
</p>

---

Built with **Vue 3 + TypeScript + Vite + Tailwind CSS v4**, this template connects directly to any OxidStore instance and supports **both deployment modes** out of the box:

1. **Direct `.zip` Upload inside OxidStore (`/admin/storefront`)** — zero extra hosting, zero restarts, served right at `/`.
2. **External Headless Deploy (Vercel, Cloudflare Pages, Netlify)** — set `VITE_API_URL=https://api.yourstore.com` and push.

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

## Deploy Option 1 — Upload `.zip` to OxidStore Admin

Leave `VITE_API_URL` empty in `.env` (same-origin mode), then run:

```bash
npm run build:zip
```

This generates `storefront-theme.zip` at the project root. Open your OxidStore **Admin → Storefront (`/admin/storefront`)**, upload `storefront-theme.zip`, and your new storefront goes live at `/` immediately.

## Deploy Option 2 — Vercel / Cloudflare Pages / Netlify

1. Connect this repository to your static host.
2. Set the environment variable:
   ```text
   VITE_API_URL=https://api.yourstore.com
   ```
3. Build command: `npm run build` · Output directory: `dist`.

## Built for AI-Assisted Customization

This repository includes an [`AGENTS.md`](./AGENTS.md) file containing all **OxidStore Headless API** contracts and golden rules (integer cents, `/settings`, variant images, carts, coupons, ACID checkout). Open it in your favorite AI coding tool and ask it to restyle the brand, add landing sections, or build new pages.

## Links

- **OxidStore Core Repository:** [github.com/oxid-store/oxid-store](https://github.com/oxid-store/oxid-store)
- **Full Storefront API Guide:** [oxid-store.github.io/oxid-store/STOREFRONT_GUIDE.html](https://oxid-store.github.io/oxid-store/STOREFRONT_GUIDE.html)
- **Security Guide:** [oxid-store.github.io/oxid-store/SECURITY.html](https://oxid-store.github.io/oxid-store/SECURITY.html)
