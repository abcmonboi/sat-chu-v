import type { Axis, Bar, DesignBody, FeetKind, PanelKind, ProfileId, Rod, Panel } from '../lib/types'
import { snap } from '../lib/util'

/** Công cụ dựng thiết kế từ các thao tác cấp cao (cột, tầng, ống treo...) */
export class Builder {
  bars: Bar[] = []
  panels: Panel[] = []
  rods: Rod[] = []
  private n = 0
  readonly pitch: number
  profile: ProfileId
  feet: FeetKind

  constructor(profile: ProfileId, feet: FeetKind, pitch: number) {
    this.profile = profile
    this.feet = feet
    this.pitch = pitch
  }

  private id(p: string) {
    return `${p}${++this.n}`
  }

  /** Làm tròn cao độ theo bước lỗ */
  h(v: number) {
    return snap(v, this.pitch)
  }

  bar(axis: Axis, x: number, y: number, z: number, length: number) {
    if (length <= 0) return
    this.bars.push({ id: this.id('b'), axis, x, y, z, length: Math.round(length) })
  }

  post(x: number, z: number, height: number, y0 = 0) {
    this.bar('y', x, y0, z, height)
  }

  /** 4 cột góc của khung chữ nhật */
  posts(x0: number, z0: number, w: number, d: number, height: number) {
    this.post(x0, z0, height)
    this.post(x0 + w, z0, height)
    this.post(x0, z0 + d, height)
    this.post(x0 + w, z0 + d, height)
  }

  /**
   * Một tầng: vòng 4 thanh ngang tại cao độ y, tuỳ chọn mặt kệ và thanh đỡ giữa.
   * sides: bật/tắt từng cạnh (front = z0, back = z0+d, left = x0, right = x0+w)
   */
  level(
    y: number,
    x0: number,
    z0: number,
    w: number,
    d: number,
    opts: {
      panel?: PanelKind | 'none'
      midX?: number[]
      sides?: Partial<Record<'front' | 'back' | 'left' | 'right', boolean>>
    } = {},
  ) {
    const s = { front: true, back: true, left: true, right: true, ...opts.sides }
    if (s.front) this.bar('x', x0, y, z0, w)
    if (s.back) this.bar('x', x0, y, z0 + d, w)
    if (s.left) this.bar('z', x0, y, z0, d)
    if (s.right) this.bar('z', x0 + w, y, z0, d)
    for (const mx of opts.midX ?? []) this.bar('z', x0 + mx, y, z0, d)
    if (opts.panel && opts.panel !== 'none') this.panel(opts.panel, x0, y, z0, w, d)
  }

  panel(kind: PanelKind, x: number, y: number, z: number, w: number, d: number) {
    this.panels.push({ id: this.id('p'), kind, x, y, z, w, d })
  }

  rod(axis: Axis, x: number, y: number, z: number, length: number) {
    this.rods.push({ id: this.id('r'), axis, x, y, z, length: Math.round(length) })
  }

  /** Các cao độ chia đều từ bottom đến top, làm tròn theo bước lỗ */
  levels(count: number, bottom: number, top: number): number[] {
    if (count <= 1) return [this.h(top)]
    const out: number[] = []
    for (let i = 0; i < count; i++) out.push(this.h(bottom + ((top - bottom) * i) / (count - 1)))
    return out
  }

  /** Vị trí cột/thanh giữa để nhịp không vượt maxSpan */
  static midPositions(w: number, count: number): number[] {
    const out: number[] = []
    for (let i = 1; i <= count; i++) out.push(Math.round((w * i) / (count + 1)))
    return out
  }

  done(): DesignBody {
    return { profile: this.profile, feet: this.feet, bars: this.bars, panels: this.panels, rods: this.rods }
  }
}
