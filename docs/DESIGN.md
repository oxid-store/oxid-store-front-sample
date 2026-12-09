# Making it look like your store

## Without code

`src/store.config.ts` changes the flavour (colour), light or dark, hero, announcement, banner, perks
and collection art. Store name, currency, language of prices and support e-mail come from the OxidStore
Admin.

## Colours and shapes

`src/styles/bangul.css` holds the tokens (`--color-canvas`, `--color-card`, `--color-ink`,
`--color-primary`, fonts) and the classes the pages use: `bg-card`, `bg-card--lift`, `bg-btn`,
`bg-btn--primary`, `bg-btn--sm`, `bg-chip`, `bg-chip--on`, `bg-field`, `bg-pill`, `bg-price`,
`bg-soft`, `bg-error`, `bg-bubble`, `bg-seal`.

To change the whole look, keep the class names and rewrite what they do. Components then follow
without edits.

## Layout and pages

Pages are in `src/views/`, shared pieces in `src/components/`. A new page needs a route in
`src/router.ts`; to have search engines find it, also declare it in `public/theme.json` under
`pages` (`path`, `title`, `description`, `content`).

## What a redesign keeps

- Every state a page already handles: loading, empty, error, sold out, offline.
- Keyboard use, visible focus, `alt` text, `aria-label` on icon buttons, enough contrast.
- Small screens first: most shoppers are on a phone.
- The rules in [`AGENTS.md`](../AGENTS.md).

## Prompts that work

Say what the store is, what to change and what stays. Examples:

> This store sells specialty coffee and is called Kuro Roast. Read AGENTS.md and docs/DESIGN.md.
> Change `src/store.config.ts` and the tokens in `src/styles/bangul.css` to a warm amber identity.
> Do not touch `src/lib/`. Run `npm run build`.

> Redesign the product page (`src/views/ProductView.vue`) with large photos and the buy button always
> visible on phones. Keep the variant, stock, subscription and favourite behaviour. Run
> `npm run build`.

> Translate every visible text and the e-mails in `public/emails/` to Brazilian Portuguese. Change no
> logic, no `{variables}` and no route.
