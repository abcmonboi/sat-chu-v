import { describe, expect, it } from 'vitest'
import { TEMPLATES, getTemplate, sanitizeParams } from '../templates'
import { computeBom } from './bom'
import { planCuts } from './cutting'
import { DEFAULT_SETTINGS } from './defaults'
import { designFromTemplate, multiplyBody } from './design'
import { analyze } from './geometry'
import { decodeShare, encodeShare } from './share'

const S = DEFAULT_SETTINGS

describe('planCuts', () => {
  it('xếp đoạn vào cây 3m với hao hụt vết cắt', () => {
    const plan = planCuts(
      [1800, 1000, 1000, 600, 400].map((length) => ({ length, label: 'A' })),
      3000,
      3,
    )
    expect(plan.stocks.length).toBe(2)
    for (const s of plan.stocks) expect(s.used).toBeLessThanOrEqual(3000)
  })

  it('đoạn đúng bằng cây không tốn vết cắt', () => {
    const plan = planCuts([{ length: 3000, label: 'A' }], 3000, 3)
    expect(plan.stocks.length).toBe(1)
    expect(plan.cuts).toBe(0)
    expect(plan.totalWaste).toBe(0)
  })

  it('thanh dài hơn cây được chia nhỏ và cần bản nối', () => {
    const plan = planCuts([{ length: 4000, label: 'A' }], 3000, 3)
    expect(plan.splices).toBe(1)
    expect(plan.stocks.length).toBe(2)
  })
})

describe('kệ 4 tầng mặc định', () => {
  const t = getTemplate('ke-4-tang')!
  const d = designFromTemplate(t, t.defaults, S)
  const bom = computeBom(d, S)

  it('có 4 cột và 16 thanh ngang', () => {
    expect(d.bars.filter((b) => b.axis === 'y')).toHaveLength(4)
    expect(d.bars.filter((b) => b.axis !== 'y')).toHaveLength(16)
    expect(d.panels).toHaveLength(4)
  })

  it('tính mối nối, ốc và ke góc', () => {
    const a = analyze(d)
    expect(a.connections).toBe(32)
    expect(a.loose).toHaveLength(0)
    expect(a.floorPosts).toBe(4)
    expect(bom.bolts).toBe(32 * S.boltsPerJoint + 4 * S.boltsPerPanel)
    expect(a.corners).toBe(8)
  })

  it('cắt được từ 7 cây 3m', () => {
    expect(bom.cutPlan.stocks.length).toBe(7)
    expect(bom.dims).toEqual({ w: 1000, d: 400, h: 1800 })
  })

  it('cao độ tầng làm tròn theo bước lỗ', () => {
    for (const b of d.bars) if (b.axis !== 'y') expect(b.y % S.profiles.V4.holePitch).toBe(0)
  })
})

describe('tất cả mẫu', () => {
  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s dựng hợp lệ', (_id, t) => {
    const d = designFromTemplate(t, t.defaults, S)
    const bom = computeBom(d, S)
    expect(d.bars.length).toBeGreaterThan(4)
    expect(bom.analysis.loose).toEqual([])
    expect(bom.total).toBeGreaterThan(0)
    expect(Number.isFinite(bom.total)).toBe(true)
    for (const b of d.bars) expect(b.length).toBeGreaterThan(0)
  })

  it('có ít nhất 15 mẫu với id không trùng', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(15)
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
  })
})

describe('tham số & chia sẻ', () => {
  it('sanitizeParams giới hạn trong khoảng', () => {
    const t = getTemplate('ke-3-tang')!
    const p = sanitizeParams(t, { width: 99999, levels: 2.6, profile: 'V9', shelf: 'van-go' })
    expect(p.width).toBe(3000)
    expect(p.levels).toBe(3)
    expect(p.profile).toBe('V4')
    expect(p.shelf).toBe('van-go')
  })

  it('mã hoá / giải mã link chia sẻ', () => {
    const t = getTemplate('tu-treo-quan-ao')!
    const d = designFromTemplate(t, t.defaults, S)
    const back = decodeShare(encodeShare({ v: 1, design: d, request: { name: 'A', phone: '1', address: '', note: '' } }))
    expect(back?.design.bars).toEqual(d.bars)
    expect(back?.request?.name).toBe('A')
    expect(decodeShare('rac')).toBeNull()
  })

  it('nhân số lượng giữ nguyên số mối nối mỗi sản phẩm', () => {
    const t = getTemplate('ke-kho')!
    const d = designFromTemplate(t, t.defaults, S)
    const one = analyze(d).connections
    expect(analyze(multiplyBody(d, 3)).connections).toBe(one * 3)
  })
})
