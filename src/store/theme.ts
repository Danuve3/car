import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeStore {
  isDark: boolean
  toggle: () => void
}

export const useTheme = create<ThemeStore>()(
  persist(
    (set) => ({
      isDark: true,
      toggle: () =>
        set((s) => {
          const next = !s.isDark
          if (next) {
            document.documentElement.classList.remove('light')
          } else {
            document.documentElement.classList.add('light')
          }
          return { isDark: next }
        }),
    }),
    { name: 'car-theme' }
  )
)

export function initTheme() {
  const stored = localStorage.getItem('car-theme')
  if (stored) {
    const parsed = JSON.parse(stored)
    if (!parsed?.state?.isDark) {
      document.documentElement.classList.add('light')
    }
  }
}
