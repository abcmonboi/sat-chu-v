import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Customer, Design, Quote } from '../lib/types'
import { uid } from '../lib/util'

interface QuotesState {
  quotes: Quote[]
  counter: number
  create: (init?: { customer?: Partial<Customer>; designs?: Design[]; note?: string; markup?: number }) => string
  update: (id: string, fn: (q: Quote) => Quote) => void
  remove: (id: string) => void
}

export const useQuotes = create<QuotesState>()(
  persist(
    (set, get) => ({
      quotes: [],
      counter: 0,
      create: (init = {}) => {
        const n = get().counter + 1
        const now = Date.now()
        const q: Quote = {
          id: uid('q'),
          code: 'BG-' + String(n).padStart(4, '0'),
          customer: { name: '', phone: '', address: '', ...init.customer },
          items: (init.designs ?? []).map((d) => ({ id: uid('i'), design: d, qty: 1 })),
          markup: init.markup ?? 20,
          assemblyFee: 0,
          shippingFee: 0,
          discount: 0,
          status: 'moi',
          note: init.note ?? '',
          createdAt: now,
          updatedAt: now,
        }
        set((st) => ({ quotes: [q, ...st.quotes], counter: n }))
        return q.id
      },
      update: (id, fn) =>
        set((st) => ({
          quotes: st.quotes.map((q) => (q.id === id ? { ...fn(q), updatedAt: Date.now() } : q)),
        })),
      remove: (id) => set((st) => ({ quotes: st.quotes.filter((q) => q.id !== id) })),
    }),
    { name: 'satv-quotes' },
  ),
)
