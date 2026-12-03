# Vibe Coding Your Own OxidStore Storefront

This starter template is designed so you can **rebrand, redesign, and launch your own store in minutes** using any AI coding assistant (Antigravity, Claude Code, Cursor, OpenCode, Windsurf).

---

## 1. The 5-Second Rebrand (No AI Needed)

Open [`src/store.config.ts`](./src/store.config.ts) to customize:
- `defaultFlavor`: `'lime'` (`#C6FF1F`), `'pink'` (`#FF4FA3`), `'soda'` (`#3DE0FF`), or `'yuja'` (`#FFE14A`) — or add your own brand hex!
- `defaultTheme`: `'dark'` (night-first Bangul) or `'light'` (milk-white day mode).
- `hero`: Hangul seal, eyebrow badge, headline, and subtitle.
- `announcement`: top promo banner text.

> Your **store name, currency, locale, and support email** are automatically synced from your OxidStore backend (`Admin → Settings`).

---

## 2. Where Everything Lives (File Map for Vibe Coders)

| What you want to change | File |
| :--- | :--- |
| Brand copy, flavor, hero text, promo bar | `src/store.config.ts` |
| Colors, bubble glow, fonts, card radii | `src/styles/bangul.css` |
| App layout | `src/App.vue` |
| Header, footer, menus, search, bag sheet, product cards | `src/components/` |
| Footer pages text | `src/content/pages.ts` |
| Home hero, collections, product grid, promo banner | `src/views/HomeView.vue` |
| Shop and collection listing | `src/views/CatalogView.vue` |
| Product gallery, per-variant image swap, SKU selector | `src/views/ProductView.vue` |
| Shopping bag, quantities, coupon input | `src/views/CartView.vue` |
| Shipping address, payment methods, checkout | `src/views/CheckoutView.vue` |
| Customer sign-in, register, order history | `src/views/AccountView.vue` |
| OxidStore API client & currency formatter | `src/lib/api.ts` |

---

## 3. Ready-to-Paste AI Prompts

Copy any of these into your AI coding tool to customize your store instantly:

### Rebrand to a New Niche
> "Rebrand this storefront for a minimalist specialty coffee roastery called **Kuro Roast**. Update `src/store.config.ts` with a warm amber flavor (`#F59E0B`), coffee-focused hero copy, and keep all OxidStore API logic in `src/lib/api.ts` untouched."

### Add a Free-Shipping Progress Bar in the Bag
> "In `src/views/CartView.vue`, add a Bangul glossy progress bar showing how much more the shopper needs to spend to unlock free shipping (threshold: `10000` cents = $100), formatted with `formatCents()`."

### Add a Featured Collection Banner on Home
> "In `src/views/HomeView.vue`, add a split editorial banner below the hero showcasing the first collection returned by `listCollections()` with a direct filter button."

### Switch to a Totally Different Visual Style
> "Replace `src/styles/bangul.css` with a crisp Swiss editorial light theme (white background, 1px black borders, serif headings) while preserving every route, component, and API call from `AGENTS.md`."

---

## 4. Ship Your Custom Storefront to Production

### Option A — Upload `.zip` directly into OxidStore Admin (Zero Extra Hosting)
```bash
npm run build:zip
```
Upload the generated `storefront-theme.zip` in **OxidStore Admin → Storefront (`/admin/storefront`)**. Your custom storefront goes live at `/` immediately — zero restarts, and OxidStore Core updates never overwrite it. The GitHub workflow **Storefront ZIP** builds the same file (see [README](./README.md)).

### Option B — Deploy Externally (Vercel / Cloudflare Pages / Netlify)
Set `VITE_API_URL=https://api.yourstore.com` in your hosting provider's environment variables, build with `npm run build`, and publish `dist/`.
