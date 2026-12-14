import { analyze, axisLabel, designBounds, type Analysis } from './geometry'
import { planCuts, type CutPlan } from './cutting'
import type { Axis, DesignBody, Settings } from './types'
import { formatNum, roundPrice } from './util'

export interface CutGroup {
  label: string
  length: number
  count: number
  axes: Axis[]
}

export interface BomLine {
  key: string
  name: string
  unit: string
  qty: number
  unitPrice: number
  total: number
  note?: string
}

export interface BomResult {
  lines: BomLine[]
  total: number
  cutGroups: CutGroup[]
  cutPlan: CutPlan
  analysis: Analysis
  bolts: number
  warnings: string[]
  dims: { w: number; h: number; d: number }
  /** Tải trọng tham khảo mỗi tầng (kg) */
  loadRef: number | null
  totalBarLength: number
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function letterFor(i: number): string {
  return i < LETTERS.length ? LETTERS[i] : 'Z' + (i - LETTERS.length + 1)
}

export function computeBom(d: DesignBody, s: Settings): BomResult {
  const spec = s.profiles[d.profile]
  const pr = s.prices
  const warnings: string[] = []

  // Nhóm các đoạn cắt theo chiều dài
  const groupMap = new Map<number, CutGroup>()
  for (const b of d.bars) {
    const len = Math.round(b.length)
    if (len <= 0) continue
    const g = groupMap.get(len) ?? { label: '', length: len, count: 0, axes: [] }
    g.count++
    if (!g.axes.includes(b.axis)) g.axes.push(b.axis)
    groupMap.set(len, g)
  }
  const cutGroups = [...groupMap.values()].sort((a, b) => b.length - a.length)
  cutGroups.forEach((g, i) => (g.label = letterFor(i)))
  const pieces = cutGroups.flatMap((g) => Array.from({ length: g.count }, () => ({ length: g.length, label: g.label })))
  const cutPlan = planCuts(pieces, spec.stockLength, s.kerf)
  const totalBarLength = pieces.reduce((t, p) => t + p.length, 0)

  const analysis = analyze(d)
  const bolts = analysis.connections * s.boltsPerJoint + d.panels.length * s.boltsPerPanel

  const lines: BomLine[] = []
  const add = (l: Omit<BomLine, 'total'>) => {
    if (l.qty > 0) lines.push({ ...l, total: l.qty * l.unitPrice })
  }

  add({
    key: 'bar',
    name: `Sắt V lỗ ${spec.name}, dày ${spec.thickness}mm, cây ${spec.stockLength / 1000}m`,
    unit: 'cây',
    qty: cutPlan.stocks.length,
    unitPrice: spec.pricePerBar,
    note: `${pieces.length} đoạn, tổng ${formatNum(totalBarLength / 1000, 2)}m, hao hụt ${formatNum(cutPlan.totalWaste)}mm`,
  })
  add({ key: 'bolt', name: 'Bộ ốc vít M8 (bulong + tán)', unit: 'bộ', qty: bolts, unitPrice: pr.bolt })
  add({ key: 'corner', name: 'Ke góc tam giác', unit: 'cái', qty: analysis.corners, unitPrice: pr.corner })
  add({ key: 'splice', name: 'Bản nối thanh', unit: 'cái', qty: cutPlan.splices, unitPrice: pr.splice })

  const panelGroups = new Map<string, { kind: string; w: number; d: number; count: number }>()
  for (const p of d.panels) {
    const k = `${p.kind}|${Math.round(p.w)}|${Math.round(p.d)}`
    const g = panelGroups.get(k) ?? { kind: p.kind, w: Math.round(p.w), d: Math.round(p.d), count: 0 }
    g.count++
    panelGroups.set(k, g)
  }
  for (const [k, g] of panelGroups) {
    const area = (g.w * g.d) / 1e6
    const perM2 = g.kind === 'mam-ton' ? pr.mamTonPerM2 : pr.vanGoPerM2
    add({
      key: 'panel-' + k,
      name: `${g.kind === 'mam-ton' ? 'Mâm tôn' : 'Ván gỗ'} ${g.w}×${g.d}mm`,
      unit: 'tấm',
      qty: g.count,
      unitPrice: roundPrice(area * perM2),
    })
  }

  const rodLen = d.rods.reduce((t, r) => t + r.length, 0)
  if (rodLen > 0) {
    add({
      key: 'rod',
      name: 'Ống inox treo Φ25',
      unit: 'm',
      qty: Math.round(rodLen / 100) / 10,
      unitPrice: pr.rodPerM,
      note: `${d.rods.length} ống`,
    })
    add({ key: 'rod-bracket', name: 'Bát đỡ ống', unit: 'cái', qty: d.rods.length * 2, unitPrice: pr.rodBracket })
  }

  if (d.feet === 'chan-nhua')
    add({ key: 'feet', name: 'Chân nhựa bịt cột', unit: 'cái', qty: analysis.floorPosts, unitPrice: pr.chanNhua })
  if (d.feet === 'banh-xe')
    add({ key: 'feet', name: 'Bánh xe (có khoá)', unit: 'cái', qty: analysis.floorPosts, unitPrice: pr.banhXe })

  add({ key: 'cut', name: 'Công cắt', unit: 'vết', qty: cutPlan.cuts, unitPrice: pr.cutFee })

  const total = lines.reduce((t, l) => t + l.total, 0)

  // Cảnh báo
  const bounds = designBounds(d)
  const [w, h, dep] = bounds.size
  const loadedSpans = d.panels.map((p) => Math.max(p.w, p.d))
  const maxPanelSpan = Math.max(0, ...loadedSpans)
  if (maxPanelSpan > spec.maxSpan)
    warnings.push(
      `Nhịp ${formatNum(maxPanelSpan)}mm vượt khuyến nghị của ${spec.id} (${formatNum(spec.maxSpan)}mm) — nên thêm cột giữa/thanh đỡ giữa hoặc dùng loại sắt lớn hơn.`,
    )
  if (cutPlan.splices > 0)
    warnings.push(`Có thanh dài hơn cây ${spec.stockLength}mm — cần ${cutPlan.splices} bản nối, kết cấu yếu hơn.`)
  if (analysis.loose.length)
    warnings.push(`${analysis.loose.length} thanh chưa nối với thanh nào — kiểm tra lại vị trí.`)
  const base = Math.min(w || Infinity, dep || Infinity)
  if (h > 0 && base > 0 && base !== Infinity && h / base > 4)
    warnings.push('Kệ cao và hẹp (cao > 4 lần chiều sâu) — nên bắt vít cố định vào tường để chống đổ.')
  for (const b of d.bars)
    if (b.length < 50 && b.length > 0) {
      warnings.push(`Có thanh ${axisLabel(b.axis).toLowerCase()} quá ngắn (${b.length}mm).`)
      break
    }

  let loadRef: number | null = null
  if (d.panels.length) {
    loadRef = Math.round(spec.loadPerLevel * Math.min(1.2, spec.maxSpan / Math.max(maxPanelSpan, 1)))
  }

  return {
    lines,
    total,
    cutGroups,
    cutPlan,
    analysis,
    bolts,
    warnings,
    dims: { w: Math.round(w), h: Math.round(h), d: Math.round(dep) },
    loadRef,
    totalBarLength,
  }
}
