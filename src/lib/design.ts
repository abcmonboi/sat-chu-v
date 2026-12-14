import { getTemplate, sanitizeParams, type Params, type TemplateDef } from '../templates'
import type { Design, DesignBody, Settings } from './types'
import { uid } from './util'

export function designFromTemplate(t: TemplateDef, params: Params, s: Settings, base?: Partial<Design>): Design {
  const p = sanitizeParams(t, params)
  const now = Date.now()
  return {
    id: base?.id ?? uid('d'),
    name: base?.name ?? t.name,
    createdAt: base?.createdAt ?? now,
    updatedAt: now,
    templateId: t.id,
    params: p,
    ...t.build(p, s),
  }
}

export function emptyDesign(name = 'Thiết kế tự do'): Design {
  const now = Date.now()
  return {
    id: uid('d'),
    name,
    createdAt: now,
    updatedAt: now,
    profile: 'V4',
    feet: 'chan-nhua',
    bars: [],
    panels: [],
    rods: [],
  }
}

/** Dựng lại hình học từ template (khi giá trị bước lỗ thay đổi...) — giữ nguyên nếu là thiết kế tự do */
export function rebuild(d: Design, s: Settings): Design {
  const t = getTemplate(d.templateId)
  if (!t || !d.params) return d
  return designFromTemplate(t, d.params, s, d)
}

/** Bỏ liên kết với mẫu để chỉnh sửa tự do */
export function detachTemplate(d: Design): Design {
  const { templateId: _t, params: _p, ...rest } = d
  return { ...rest }
}

export function body(d: Design): DesignBody {
  return { profile: d.profile, feet: d.feet, bars: d.bars, panels: d.panels, rods: d.rods }
}

export function designSummary(d: Design, dims: { w: number; h: number; d: number }): string {
  return `${dims.w}×${dims.d}×${dims.h}mm · ${d.profile}`
}

/** Nhân bản thiết kế qty lần (đặt cách xa nhau) để tối ưu cắt chung cho cả đơn hàng */
export function multiplyBody(d: DesignBody, qty: number): DesignBody {
  if (qty <= 1) return d
  const out: DesignBody = { ...d, bars: [], panels: [], rods: [] }
  for (let i = 0; i < qty; i++) {
    const dx = i * 100000
    out.bars.push(...d.bars.map((b) => ({ ...b, id: `${b.id}_${i}`, x: b.x + dx })))
    out.panels.push(...d.panels.map((p) => ({ ...p, id: `${p.id}_${i}`, x: p.x + dx })))
    out.rods.push(...d.rods.map((r) => ({ ...r, id: `${r.id}_${i}`, x: r.x + dx })))
  }
  return out
}
