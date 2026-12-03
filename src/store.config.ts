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
    headline: 'fresh drops, zero friction.',
    subtitle: 'Bright everyday things in small batches. New colours land every Friday.',
    ctaLabel: 'Shop the drop',
    /** Floating products. `slug` links to a real product and shows its live price; `art` lives in /public/art. */
    features: [
      { slug: 'soda-pop-bottle', art: '/art/bottle.png' },
      { slug: 'lime-fizz-cap', art: '/art/cap.png' },
      { slug: 'candy-drop-tee', art: '/art/tee.png' },
    ],
  },

  announcement: 'USE COUPON YUJA15 FOR 15% OFF',
  /** Scrolling band under the hero. Empty list hides it. */
  marquee: ['New drop every Friday', 'Use YUJA15 for 15% off', 'Bright things, small batches'],

  /** Promo banner on the home page. Set to `null` to hide. The coupon must exist in OxidStore. */
  promo: {
    title: 'sweet yuja week',
    text: '15% off everything yellow, sour and shiny.',
    code: 'YUJA15',
    art: '/collections/home.png',
  } as null | { title: string; text: string; code: string; art: string },

  perks: [
    { title: 'Live stock', text: 'What you see is what is left. Sold out items say so before you add them.' },
    { title: 'Bag that stays', text: 'Close the tab and come back. Your bag is saved, signed in or not.' },
    { title: 'Quick checkout', text: 'Email, address, payment. Your items are held while you pay.' },
  ],

  /**
   * Colour and tile art per collection slug. OxidStore collections have no image field, so
   * unlisted slugs get a colour from the palette and the cover of their first product.
   */
  collections: {
    drinkware: { color: '#3DE0FF', art: '/collections/drinkware.png' },
    wear: { color: '#FF4FA3', art: '/collections/wear.png' },
    carry: { color: '#FFE14A', art: '/collections/carry.png' },
    sound: { color: '#9B7BFF', art: '/collections/sound.png' },
    home: { color: '#FF9A3D', art: '/collections/home.png' },
  } as Record<string, { color: string; art?: string }>,

  /**
   * Free shipping progress bar in the bag, in integer cents. Keep `null` unless your shipping
   * rules really give free shipping above this amount.
   */
  freeShippingCents: null as number | null,

  /**
   * Your dispatch ZIP, only for OxidStore 0.0.3-alpha and older. Newer releases read it from
   * Admin → Settings, so it can stay empty.
   */
  shippingOriginZip: '',

  footerTagline: 'Crafted with Bangul · Powered by OxidStore',
}
