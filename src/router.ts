import { createRouter, createWebHistory } from 'vue-router'

import HomeView from './views/HomeView.vue'
import ProductView from './views/ProductView.vue'
import CartView from './views/CartView.vue'
import CheckoutView from './views/CheckoutView.vue'
import AccountView from './views/AccountView.vue'
import InfoView from './views/InfoView.vue'
import PasswordView from './views/PasswordView.vue'
import CatalogView from './views/CatalogView.vue'
import OrderView from './views/OrderView.vue'
import FavoritesView from './views/FavoritesView.vue'
import NotFoundView from './views/NotFoundView.vue'
import { INFO_PAGES } from './content/pages'

const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/shop', name: 'shop', component: CatalogView },
    { path: '/c/:slug', name: 'collection', component: CatalogView },
    { path: '/p/:slug', name: 'product', component: ProductView },
    { path: '/cart', name: 'cart', component: CartView },
    { path: '/checkout', name: 'checkout', component: CheckoutView },
    { path: '/account', name: 'account', component: AccountView },
    { path: '/orders/:id', name: 'order', component: OrderView },
    { path: '/favourites', name: 'favourites', component: FavoritesView },
    // The reset link sent by OxidStore points here: keep this path.
    { path: '/account/forgot-password', name: 'forgot-password', component: PasswordView },
    { path: '/account/reset-password', name: 'reset-password', component: PasswordView },
    ...INFO_PAGES.map((page) => ({
      path: `/${page.slug}`,
      name: page.slug,
      component: InfoView,
      meta: { slug: page.slug },
    })),
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
  ],
  scrollBehavior(to, from) {
    // Typing a new search or filter keeps the scroll position.
    return to.path === from.path ? false : { top: 0 }
  },
})

export default router
