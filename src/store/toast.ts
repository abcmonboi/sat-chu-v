import { create } from 'zustand'

interface ToastState {
  msg: string | null
  show: (msg: string) => void
}

let timer: ReturnType<typeof setTimeout> | undefined

export const useToast = create<ToastState>()((set) => ({
  msg: null,
  show: (msg) => {
    clearTimeout(timer)
    set({ msg })
    timer = setTimeout(() => set({ msg: null }), 2500)
  },
}))

export const toast = (msg: string) => useToast.getState().show(msg)
