import { ref } from 'vue'
import { resolveMediaUrl } from './api'

export type Overlay = 'menu' | 'search' | 'bag' | 'mobile' | null

export const overlay = ref<Overlay>(null)
export const openOverlay = (name: Overlay) => (overlay.value = name)
export const closeOverlay = () => (overlay.value = null)

export interface Toast {
  title: string
  detail: string
  image?: string | null
  /** A plain notice: no photo and no "View bag" button. */
  plain?: boolean
}

export const toast = ref<Toast | null>(null)
let toastTimer: number | undefined

export function showToast(next: Toast) {
  toast.value = next
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (toast.value = null), 4500)
}

/** A short message that has nothing to do with the bag. */
export const notify = (title: string, detail = '') => showToast({ title, detail, plain: true })

export interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  /** An action that cannot be undone: focus starts on the safe button. */
  danger?: boolean
}

export const confirmState = ref<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)

/** Asks before an action, in a dialog of the store instead of the browser's. Resolves `true` when confirmed. */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  confirmState.value?.resolve(false)
  return new Promise((resolve) => {
    confirmState.value = { ...options, resolve }
  })
}

export function answerConfirm(ok: boolean) {
  const current = confirmState.value
  confirmState.value = null
  current?.resolve(ok)
}

/** "Pop to bag": a bubble carrying the product flies to the bag button, then the button pops. */
export function popToBag(from: HTMLElement | null, imageUrl: string | null | undefined) {
  const target = document.querySelector<HTMLElement>('[data-bag-button]')
  if (!from || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const size = Math.min(a.width, a.height, 220)
  const ball = document.createElement('div')
  ball.className = 'bg-flyer'
  ball.style.width = ball.style.height = `${size}px`
  ball.style.left = `${a.left + a.width / 2 - size / 2}px`
  ball.style.top = `${a.top + a.height / 2 - size / 2}px`
  if (imageUrl) ball.style.backgroundImage = `url("${resolveMediaUrl(imageUrl).replace(/"/g, '%22')}")`
  document.body.appendChild(ball)

  const dx = b.left + b.width / 2 - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  ball.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.2}px) scale(0.6)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.4 },
    ],
    { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
  ).onfinish = () => {
    ball.remove()
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], {
      duration: 360,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    })
  }
}
