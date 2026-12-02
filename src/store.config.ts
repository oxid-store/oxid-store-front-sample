/**
 * ============================================================================
 * STOREFRONT VIBE-CODER CONFIG (Edit this single file to rebrand your store!)
 * ============================================================================
 * Store name, currency, locale, and support email are automatically synced
 * from your OxidStore backend (`GET /api/v1/storefront/settings`).
 */

export interface FlavorPreset {
  id: string
  name: string
  hangul: string
  hex: string
  onHex: string
}

export const FLAVOR_PRESETS: FlavorPreset[] = [
  { id: 'lime', name: 'Acid Lime', hangul: '라임', hex: '#C6FF1F', onHex: '#17261D' },
  { id: 'pink', name: 'Candy Pink', hangul: '핑크', hex: '#FF4FA3', onHex: '#17261D' },
  { id: 'soda', name: 'Fizzy Soda', hangul: '소다', hex: '#3DE0FF', onHex: '#17261D' },
  { id: 'yuja', name: 'Sweet Yuja', hangul: '유자', hex: '#FFE14A', onHex: '#17261D' },
]

export const STORE_CONFIG = {
  /** Default Bangul flavor id: 'lime' | 'pink' | 'soda' | 'yuja' */
  defaultFlavor: 'lime',
  /** Night-first by default ('dark' | 'light') */
  defaultTheme: 'dark' as 'dark' | 'light',
  /** Show floating Bangul Flavor & Day/Night switcher in header (great for demos!) */
  showFlavorSwitcher: true,

  hero: {
    hangulSeal: '방울',
    eyebrow: 'SWEET & SOUR DROP · NEW SEASON',
    headline: 'fresh drops, zero friction.',
    subtitle:
      'Built on OxidStore Headless API — fast Rust checkout, real-time stock, per-variant photos, and coupons out of the box.',
    ctaLabel: 'Browse Catalog',
  },

  announcement: 'FREE SHIPPING OVER $100 · USE COUPON CODE AT CART',
  footerTagline: 'Crafted with Bangul · Powered by OxidStore',
}
