import type { Axis, Bar, DesignBody, ProfileSpec, Rod } from './types'

export type Vec3 = [number, number, number]

const AXES: Axis[] = ['x', 'y', 'z']
const TOL = 1

export function axisIndex(a: Axis): number {
  return AXES.indexOf(a)
}

export function barStart(b: Bar | Rod): Vec3 {
  return [b.x, b.y, b.z]
}

export function barEnd(b: Bar | Rod): Vec3 {
  const p = barStart(b)
  p[axisIndex(b.axis)] += b.length
  return p
}

export interface Bounds {
  min: Vec3
  max: Vec3
  size: Vec3
  center: Vec3
}

export function designBounds(d: DesignBody): Bounds {
  const pts: Vec3[] = []
  for (const b of d.bars) pts.push(barStart(b), barEnd(b))
  for (const r of d.rods) pts.push(barStart(r), barEnd(r))
  for (const p of d.panels) pts.push([p.x, p.y, p.z], [p.x + p.w, p.y, p.z + p.d])
  if (!pts.length) return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0], center: [0, 0, 0] }
  const min: Vec3 = [Infinity, Infinity, Infinity]
  const max: Vec3 = [-Infinity, -Infinity, -Infinity]
  for (const p of pts)
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p[i])
      max[i] = Math.max(max[i], p[i])
    }
  const size: Vec3 = [max[0] - min[0], max[1] - min[1], max[2] - min[2]]
  const center: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
  return { min, max, size, center }
}

/** Giao điểm của 2 thanh (khác trục) nếu có. */
function intersect(a: Bar, b: Bar): Vec3 | null {
  if (a.axis === b.axis) return null
  const ia = axisIndex(a.axis)
  const ib = axisIndex(b.axis)
  const k = 3 - ia - ib
  const sa = barStart(a)
  const sb = barStart(b)
  if (Math.abs(sa[k] - sb[k]) > TOL) return null
  // Toạ độ theo trục của a lấy từ b và ngược lại
  const pa = sb[ia]
  const pb = sa[ib]
  if (pa < sa[ia] - TOL || pa > sa[ia] + a.length + TOL) return null
  if (pb < sb[ib] - TOL || pb > sb[ib] + b.length + TOL) return null
  const p: Vec3 = [0, 0, 0]
  p[ia] = pa
  p[ib] = pb
  p[k] = sa[k]
  return p
}

function isEndpoint(b: Bar, p: Vec3): boolean {
  const i = axisIndex(b.axis)
  const s = barStart(b)[i]
  return Math.abs(p[i] - s) <= TOL || Math.abs(p[i] - (s + b.length)) <= TOL
}

export interface JointInfo {
  point: Vec3
  barIds: string[]
}

export interface Analysis {
  joints: JointInfo[]
  /** Số mối nối (mỗi thanh thêm vào một điểm = 1 mối) */
  connections: number
  /** Số vị trí nên bắt ke góc */
  corners: number
  /** Các thanh không nối với thanh nào */
  loose: string[]
  /** Số cột chạm sàn (để tính chân/bánh xe) */
  floorPosts: number
}

export function analyze(d: DesignBody): Analysis {
  const map = new Map<string, JointInfo>()
  const key = (p: Vec3) => p.map((v) => Math.round(v)).join(',')
  const bars = d.bars
  for (let i = 0; i < bars.length; i++)
    for (let j = i + 1; j < bars.length; j++) {
      const p = intersect(bars[i], bars[j])
      if (!p) continue
      const k = key(p)
      let jt = map.get(k)
      if (!jt) {
        jt = { point: p, barIds: [] }
        map.set(k, jt)
      }
      for (const b of [bars[i], bars[j]]) if (!jt.barIds.includes(b.id)) jt.barIds.push(b.id)
    }
  const joints = [...map.values()]
  const byId = new Map(bars.map((b) => [b.id, b]))
  let connections = 0
  let corners = 0
  const connected = new Set<string>()
  for (const jt of joints) {
    connections += jt.barIds.length - 1
    jt.barIds.forEach((id) => connected.add(id))
    const members = jt.barIds.map((id) => byId.get(id)!)
    const postEnds = members.some((b) => b.axis === 'y' && isEndpoint(b, jt.point))
    if (postEnds) corners += members.filter((b) => b.axis !== 'y' && isEndpoint(b, jt.point)).length
  }
  const minY = Math.min(...bars.map((b) => b.y), Infinity)
  const floorPosts = bars.filter((b) => b.axis === 'y' && Math.abs(b.y - minY) <= TOL).length
  return {
    joints,
    connections,
    corners,
    loose: bars.length > 1 ? bars.filter((b) => !connected.has(b.id)).map((b) => b.id) : [],
    floorPosts,
  }
}

export interface Box {
  pos: Vec3
  size: Vec3
}

function box(x1: number, x2: number, y1: number, y2: number, z1: number, z2: number): Box {
  return {
    pos: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2],
    size: [Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)],
  }
}

/**
 * Hình học 2 cánh của thanh V để vẽ 3D. Hướng cánh tự xoay vào trong (về tâm thiết kế),
 * thanh ngang có cánh nằm ở trên để đỡ mặt kệ.
 */
export function barFlanges(b: Bar, center: Vec3, spec: ProfileSpec): Box[] {
  const a = spec.flange
  const t = Math.max(spec.thickness, 1.5)
  const dir = (v: number, c: number) => (v <= c + TOL ? 1 : -1)
  const sx = dir(b.x, center[0])
  const sz = dir(b.z, center[2])
  const sy = b.y < a ? 1 : -1
  const L = b.length
  if (b.axis === 'y') {
    const { x, y, z } = b
    return [box(x, x + sx * a, y, y + L, z, z + sz * t), box(x, x + sx * t, y, y + L, z, z + sz * a)]
  }
  if (b.axis === 'x') {
    const z = b.z + sz * t
    const { x, y } = b
    return [box(x, x + L, y, y + sy * a, z, z + sz * t), box(x, x + L, y, y + sy * t, z, z + sz * a)]
  }
  const x = b.x + sx * t
  const y = b.y + sy * t
  const { z } = b
  return [box(x, x + sx * t, y, y + sy * a, z, z + L), box(x, x + sx * a, y, y + sy * t, z, z + L)]
}

export function axisLabel(a: Axis): string {
  return a === 'y' ? 'Cột đứng' : a === 'x' ? 'Thanh ngang (rộng)' : 'Thanh ngang (sâu)'
}

/** Các cao độ có thanh ngang — dùng cho hướng dẫn lắp */
export function levelHeights(d: DesignBody): number[] {
  const ys = new Set<number>()
  for (const b of d.bars) if (b.axis !== 'y') ys.add(Math.round(b.y))
  return [...ys].sort((a, b) => a - b)
}
