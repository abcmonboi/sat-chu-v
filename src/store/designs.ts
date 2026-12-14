import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Design } from '../lib/types'
import { uid } from '../lib/util'

interface DesignsState {
  designs: Design[]
  /** Lưu (thêm mới hoặc ghi đè theo id), trả về id */
  save: (d: Design) => string
  remove: (id: string) => void
  duplicate: (id: string) => string | undefined
}

export const useDesigns = create<DesignsState>()(
  persist(
    (set, get) => ({
      designs: [],
      save: (d) => {
        const now = Date.now()
        const exists = get().designs.some((x) => x.id === d.id)
        const saved = { ...d, updatedAt: now, createdAt: exists ? d.createdAt : now }
        set((st) => ({
          designs: exists ? st.designs.map((x) => (x.id === d.id ? saved : x)) : [saved, ...st.designs],
        }))
        return d.id
      },
      remove: (id) => set((st) => ({ designs: st.designs.filter((d) => d.id !== id) })),
      duplicate: (id) => {
        const src = get().designs.find((d) => d.id === id)
        if (!src) return
        const now = Date.now()
        const copy = { ...structuredClone(src), id: uid('d'), name: src.name + ' (bản sao)', createdAt: now, updatedAt: now }
        set((st) => ({ designs: [copy, ...st.designs] }))
        return copy.id
      },
    }),
    { name: 'satv-designs' },
  ),
)
