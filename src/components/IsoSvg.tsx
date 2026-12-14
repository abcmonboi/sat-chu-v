import { barEnd, barStart, type Vec3 } from '../lib/geometry'
import type { DesignBody } from '../lib/types'

const C = Math.cos(Math.PI / 6)
const project = ([x, y, z]: Vec3): [number, number] => [(x - z) * C, (x + z) * 0.5 - y]

/** Hình chiếu trục đo (isometric) dạng nét — nhẹ, dùng cho thẻ mẫu và bản in */
export default function IsoSvg({
  design,
  height = 140,
  stroke = '#1f4e79',
  labels,
}: {
  design: DesignBody
  height?: number | string
  stroke?: string
  /** Nhãn theo chiều dài thanh (vd. mã đoạn cắt A, B, C) — hiển thị trên từng thanh */
  labels?: Map<number, string>
}) {
  const lines = design.bars.map((b) => [project(barStart(b)), project(barEnd(b))] as const)
  const rods = design.rods.map((r) => [project(barStart(r)), project(barEnd(r))] as const)
  const panels = design.panels.map((p) =>
    (
      [
        [p.x, p.y, p.z],
        [p.x + p.w, p.y, p.z],
        [p.x + p.w, p.y, p.z + p.d],
        [p.x, p.y, p.z + p.d],
      ] as Vec3[]
    ).map(project),
  )
  const pts = [...lines.flat(), ...rods.flat(), ...panels.flat()]
  if (!pts.length) {
    return (
      <svg viewBox="0 0 100 60" style={{ height, width: '100%' }}>
        <text x="50" y="32" textAnchor="middle" fontSize="8" fill="#889">
          Chưa có thanh nào
        </text>
      </svg>
    )
  }
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const w = Math.max(...xs) - minX
  const h = Math.max(...ys) - minY
  const pad = Math.max(w, h) * 0.08 + 20
  const sw = Math.max(w, h) / 120
  return (
    <svg
      viewBox={`${minX - pad} ${minY - pad} ${w + pad * 2} ${h + pad * 2}`}
      style={{ height, width: '100%' }}
      preserveAspectRatio="xMidYMid meet"
    >
      {panels.map((poly, i) => (
        <polygon
          key={'p' + i}
          points={poly.map((p) => p.join(',')).join(' ')}
          fill={design.panels[i].kind === 'van-go' ? '#e3c39d' : '#c9d6e2'}
          fillOpacity={0.75}
          stroke="none"
        />
      ))}
      {lines.map(([a, b], i) => (
        <line key={'b' + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      ))}
      {rods.map(([a, b], i) => (
        <line
          key={'r' + i}
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke="#8a99a8"
          strokeWidth={sw * 1.2}
          strokeDasharray={`${sw * 3} ${sw}`}
        />
      ))}
      {labels &&
        design.bars.map((b, i) => {
          const [a, c] = lines[i]
          return (
            <text
              key={'t' + i}
              x={(a[0] + c[0]) / 2}
              y={(a[1] + c[1]) / 2}
              fontSize={sw * 6}
              fontWeight={700}
              fill="#c0392b"
              textAnchor="middle"
            >
              {labels.get(Math.round(b.length)) ?? b.length}
            </text>
          )
        })}
    </svg>
  )
}
