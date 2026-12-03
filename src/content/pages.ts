/**
 * Institutional pages linked in the footer.
 * Everything here is SAMPLE TEXT: replace it with your store's real information.
 * Policies and terms are legal commitments, so have them reviewed before going live.
 */
export interface InfoSection {
  heading: string
  body: string
}

export interface InfoPage {
  slug: string
  group: 'Store' | 'Help' | 'Legal'
  title: string
  intro: string
  sections: InfoSection[]
  /** Optional call to action shown under the text */
  action?: { label: string; to: string }
  /** Show the support email from the store settings */
  showSupportEmail?: boolean
}

export const INFO_PAGES: InfoPage[] = [
  {
    slug: 'about',
    group: 'Store',
    title: 'about us',
    intro: 'Bright everyday things, made in small batches.',
    sections: [
      { heading: 'What we sell', body: 'Drinkware, wear, bags, sound and home goods in colours that are hard to miss.' },
      { heading: 'How we work', body: 'We release in small drops. When something sells out, the product page says so.' },
    ],
    action: { label: 'Browse the shop', to: '/' },
  },
  {
    slug: 'ecommerce',
    group: 'Store',
    title: 'how shopping works',
    intro: 'From your bag to a paid order.',
    sections: [
      { heading: 'Your bag', body: 'Your bag is saved in this browser. If you sign in, it is linked to your account.' },
      { heading: 'Checkout', body: 'Enter your email and address, then choose a payment method. Items are held for 30 minutes.' },
      { heading: 'Coupons', body: 'Add a coupon code in your bag before checkout.' },
    ],
    action: { label: 'Open your bag', to: '/cart' },
  },
  {
    slug: 'contact',
    group: 'Help',
    title: 'contact us',
    intro: 'Questions about a product or an order? Write to us.',
    sections: [{ heading: 'Before you write', body: 'Include your order number so we can find your purchase.' }],
    showSupportEmail: true,
  },
  {
    slug: 'track-order',
    group: 'Help',
    title: 'track an order',
    intro: 'Your orders and their status are in your account.',
    sections: [{ heading: 'Sign in', body: 'Use the same email you used at checkout.' }],
    action: { label: 'Go to your account', to: '/account' },
  },
  {
    slug: 'shipping',
    group: 'Help',
    title: 'shipping',
    intro: 'Sample shipping policy. Replace with your real terms.',
    sections: [
      { heading: 'Dispatch time', body: 'State how many business days you need to send an order.' },
      { heading: 'Rates and regions', body: 'List where you deliver and how shipping is priced.' },
    ],
  },
  {
    slug: 'returns',
    group: 'Legal',
    title: 'returns and refunds',
    intro: 'Sample returns policy. Replace with your real terms.',
    sections: [
      { heading: 'Return window', body: 'State the deadline and the conditions required by the law where you sell.' },
      { heading: 'Refunds', body: 'Explain how and when the money is returned.' },
    ],
    showSupportEmail: true,
  },
  {
    slug: 'privacy',
    group: 'Legal',
    title: 'privacy policy',
    intro: 'Sample privacy policy. Replace with your real policy.',
    sections: [
      { heading: 'Data collected', body: 'List what you collect, such as name, email and shipping address, and why.' },
      { heading: 'Browser storage', body: 'This storefront keeps your bag id, sign-in token and theme choice in local storage.' },
      { heading: 'Your rights', body: 'Explain how to request access, correction or deletion of personal data.' },
    ],
    showSupportEmail: true,
  },
  {
    slug: 'terms',
    group: 'Legal',
    title: 'terms of use',
    intro: 'Sample terms. Replace with your real terms.',
    sections: [
      { heading: 'Orders', body: 'Describe when an order is accepted and when it can be cancelled.' },
      { heading: 'Prices and stock', body: 'Prices and availability can change until the order is placed.' },
    ],
  },
]

export const INFO_GROUPS = (['Store', 'Help', 'Legal'] as const).map((name) => ({
  name,
  pages: INFO_PAGES.filter((page) => page.group === name),
}))
