import { computeBom } from './bom'
import type { Quote, Settings } from './types'
import { roundPrice } from './util'

export interface QuoteLine {
  itemId: string
  material: number
  unitPrice: number
  qty: number
  total: number
}

export interface QuoteTotals {
  lines: QuoteLine[]
  material: number
  itemsTotal: number
  total: number
}

export function quoteTotals(q: Quote, s: Settings): QuoteTotals {
  const lines = q.items.map((it) => {
    const material = computeBom(it.design, s).total
    const unitPrice = roundPrice(material * (1 + q.markup / 100))
    return { itemId: it.id, material, unitPrice, qty: it.qty, total: unitPrice * it.qty }
  })
  const material = lines.reduce((t, l) => t + l.material * l.qty, 0)
  const itemsTotal = lines.reduce((t, l) => t + l.total, 0)
  return {
    lines,
    material,
    itemsTotal,
    total: Math.max(0, itemsTotal + q.assemblyFee + q.shippingFee - q.discount),
  }
}

export const STATUS_LABEL: Record<Quote['status'], string> = {
  moi: 'Mới',
  'da-gui': 'Đã gửi khách',
  'da-chot': 'Đã chốt',
  'dang-lam': 'Đang làm',
  'hoan-thanh': 'Hoàn thành',
  huy: 'Huỷ',
}
