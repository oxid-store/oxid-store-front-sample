# Security rules for this theme

A theme uploaded to OxidStore runs on the same origin as the Admin (`/admin`). Its JavaScript can
read the Admin session and act as the store owner. Treat every line of code and every dependency in
a theme as if it had full Admin access.

## Rules

- Do not use `v-html` or `innerHTML` with data from the API or the URL.
- Do not load third-party scripts outside the cookie consent flow.
- Do not register a service worker.
- Do not read or write the Admin's entries in `localStorage`.
- Do not put keys or secrets in the source or in environment variables used by the build. Everything
  in a theme is public.
- Do not trust prices, discounts or totals computed in the browser. Show what the server returns.
- Add dependencies only when needed, and run `npm audit` before you build the `.zip`.

## If you run a store

Upload only themes whose source and author you trust.

To report a vulnerability in OxidStore itself, follow the
[Security Guide](https://oxid-store.github.io/oxid-store/SECURITY.html).
