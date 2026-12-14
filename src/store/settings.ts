import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_SETTINGS } from '../lib/defaults'
import type { Settings } from '../lib/types'

interface SettingsState {
  settings: Settings
  update: (fn: (s: Settings) => Settings) => void
  reset: () => void
}

/** Gộp sâu với mặc định để thêm trường mới không làm hỏng dữ liệu cũ */
function withDefaults(s: Partial<Settings> | undefined): Settings {
  const d = DEFAULT_SETTINGS
  return {
    ...d,
    ...s,
    profiles: {
      V3: { ...d.profiles.V3, ...s?.profiles?.V3 },
      V4: { ...d.profiles.V4, ...s?.profiles?.V4 },
      V5: { ...d.profiles.V5, ...s?.profiles?.V5 },
    },
    prices: { ...d.prices, ...s?.prices },
    shop: { ...d.shop, ...s?.shop },
  }
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      update: (fn) => set((st) => ({ settings: fn(st.settings) })),
      reset: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: 'satv-settings',
      merge: (persisted, current) => ({
        ...current,
        settings: withDefaults((persisted as Partial<SettingsState> | undefined)?.settings),
      }),
    },
  ),
)
