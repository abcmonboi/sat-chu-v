import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import { barFlanges, designBounds, type Vec3 } from '../lib/geometry'
import type { DesignBody } from '../lib/types'
import { useSettings } from '../store/settings'

const S = 0.001 // mm → m
const unitBox = new THREE.BoxGeometry(1, 1, 1)
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16)

export const STEEL_COLORS: Record<string, string> = {
  'Xám ghi': '#8a96a3',
  'Xanh dương': '#2f6db3',
  'Trắng': '#e8ecef',
  'Đen': '#2b2f33',
  'Mạ kẽm': '#c3ccd3',
}

interface Props {
  design: DesignBody
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  height?: number | string
  showDims?: boolean
}

export default function Viewer3D({ design, selectedId, onSelect, height = '100%', showDims = true }: Props) {
  const [color, setColor] = useState('Xám ghi')
  const [fitKey, setFitKey] = useState(0)
  const bounds = designBounds(design)
  const maxDim = Math.max(...bounds.size, 500)

  return (
    <div className="viewer" style={{ height }}>
      <Canvas
        camera={{ fov: 40, near: 0.01, far: 100, position: [2, 1.6, 3] }}
        onPointerMissed={() => onSelect?.(null)}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#eef2f6']} />
        <hemisphereLight args={['#ffffff', '#b9c3cc', 0.9]} />
        <directionalLight position={[3, 5, 4]} intensity={1.4} />
        <directionalLight position={[-4, 2, -3]} intensity={0.4} />
        <Scene design={design} selectedId={selectedId} onSelect={onSelect} color={STEEL_COLORS[color]} showDims={showDims} />
        <gridHelper
          args={[Math.ceil((maxDim * 3) / 1000) * 1, Math.ceil((maxDim * 3) / 100), '#b8c2cc', '#d6dde4']}
          position={[bounds.center[0] * S, -0.0005 - (design.feet === 'banh-xe' ? 0.06 : design.feet === 'chan-nhua' ? 0.01 : 0), bounds.center[2] * S]}
        />
        <CameraFit center={bounds.center} maxDim={maxDim} fitKey={fitKey} />
      </Canvas>
      <div className="viewer-toolbar">
        <select value={color} onChange={(e) => setColor(e.target.value)} title="Màu sơn">
          {Object.keys(STEEL_COLORS).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button className="btn sm" onClick={() => setFitKey((k) => k + 1)} title="Căn lại góc nhìn">
          ⟳ Căn khung
        </button>
      </div>
      <div className="viewer-hint">Kéo để xoay · Cuộn để phóng to · Chuột phải để di chuyển</div>
    </div>
  )
}

function CameraFit({ center, maxDim, fitKey }: { center: Vec3; maxDim: number; fitKey: number }) {
  const { camera, controls } = useThree()
  const first = useRef(true)
  const last = useRef(maxDim)
  const lastKey = useRef(fitKey)
  useEffect(() => {
    if (!controls) return
    // chỉ căn lại khi mở lần đầu, bấm nút, hoặc kích thước thay đổi nhiều
    const changed = Math.abs(maxDim - last.current) / last.current > 0.35
    if (!first.current && !changed && fitKey === lastKey.current) return
    first.current = false
    last.current = maxDim
    lastKey.current = fitKey
    const c = new THREE.Vector3(center[0] * S, center[1] * S, center[2] * S)
    const dist = maxDim * S * 2.1
    camera.position.set(c.x + dist * 0.75, c.y + dist * 0.55, c.z + dist * 1.05)
    camera.lookAt(c)
    const oc = controls as unknown as OrbitControlsImpl | null
    if (oc) {
      oc.target.copy(c)
      oc.update()
    }
  }, [fitKey, maxDim, controls])
  return <OrbitControls makeDefault enableDamping />
}

function Scene({
  design,
  selectedId,
  onSelect,
  color,
  showDims,
}: Omit<Props, 'height'> & { color: string; showDims: boolean }) {
  const settings = useSettings((s) => s.settings)
  const spec = settings.profiles[design.profile]
  const bounds = designBounds(design)
  const [hover, setHover] = useState<string | null>(null)

  const mats = useMemo(
    () => ({
      steel: new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.55 }),
      hover: new THREE.MeshStandardMaterial({ color: '#f0b84a', metalness: 0.3, roughness: 0.5 }),
      selected: new THREE.MeshStandardMaterial({ color: '#f57c00', metalness: 0.2, roughness: 0.5 }),
      mamTon: new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.6, transparent: true, opacity: 0.85 }),
      vanGo: new THREE.MeshStandardMaterial({ color: '#c89b6d', roughness: 0.8 }),
      rod: new THREE.MeshStandardMaterial({ color: '#dfe5ea', metalness: 0.9, roughness: 0.2 }),
      foot: new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.8 }),
    }),
    [color],
  )

  const interactive = !!onSelect
  const handlers = (id: string) =>
    interactive
      ? {
          onClick: (e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation()
            onSelect?.(id)
          },
          onPointerOver: (e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation()
            setHover(id)
            document.body.style.cursor = 'pointer'
          },
          onPointerOut: () => {
            setHover(null)
            document.body.style.cursor = ''
          },
        }
      : {}
  const matFor = (id: string, base: THREE.Material) =>
    id === selectedId ? mats.selected : id === hover ? mats.hover : base

  const minY = bounds.min[1]
  const footH = design.feet === 'banh-xe' ? 60 : design.feet === 'chan-nhua' ? 10 : 0

  return (
    <group scale={S}>
      {design.bars.map((b) =>
        barFlanges(b, bounds.center, spec).map((bx, i) => (
          <mesh
            key={b.id + i}
            geometry={unitBox}
            position={bx.pos}
            scale={bx.size}
            material={matFor(b.id, mats.steel)}
            {...handlers(b.id)}
          />
        )),
      )}
      {design.panels.map((p) => {
        const t = p.kind === 'van-go' ? 17 : 6
        return (
          <mesh
            key={p.id}
            geometry={unitBox}
            position={[p.x + p.w / 2, p.y + t / 2, p.z + p.d / 2]}
            scale={[p.w, t, p.d]}
            material={matFor(p.id, p.kind === 'van-go' ? mats.vanGo : mats.mamTon)}
            {...handlers(p.id)}
          />
        )
      })}
      {design.rods.map((r) => {
        const half = r.length / 2
        const pos: Vec3 = [r.x, r.y, r.z]
        const rot: Vec3 = [0, 0, 0]
        if (r.axis === 'x') {
          pos[0] += half
          rot[2] = Math.PI / 2
        } else if (r.axis === 'z') {
          pos[2] += half
          rot[0] = Math.PI / 2
        } else pos[1] += half
        return (
          <mesh
            key={r.id}
            geometry={unitCyl}
            position={pos}
            rotation={rot}
            scale={[25, r.length, 25]}
            material={matFor(r.id, mats.rod)}
            {...handlers(r.id)}
          />
        )
      })}
      {footH > 0 &&
        design.bars
          .filter((b) => b.axis === 'y' && Math.abs(b.y - minY) < 1)
          .map((b) => {
            const sx = b.x <= bounds.center[0] ? 1 : -1
            const sz = b.z <= bounds.center[2] ? 1 : -1
            const a = spec.flange
            return (
              <mesh
                key={'f' + b.id}
                geometry={design.feet === 'banh-xe' ? unitCyl : unitBox}
                position={[b.x + (sx * a) / 2, minY - footH / 2, b.z + (sz * a) / 2]}
                rotation={design.feet === 'banh-xe' ? [0, 0, Math.PI / 2] : [0, 0, 0]}
                scale={design.feet === 'banh-xe' ? [footH, 25, footH] : [a, footH, a]}
                material={mats.foot}
              />
            )
          })}
      {showDims && design.bars.length > 0 && <Dims bounds={bounds} />}
    </group>
  )
}

/** Nhãn chữ vẽ bằng sprite (không dùng DOM) — luôn quay về phía camera */
function Label({ pos, text, size }: { pos: Vec3; text: string; size: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')!
    const font = 'bold 44px Segoe UI, Arial, sans-serif'
    ctx.font = font
    const w = Math.ceil(ctx.measureText(text).width) + 28
    c.width = w
    c.height = 64
    ctx.font = font
    ctx.fillStyle = 'rgba(31, 78, 121, 0.9)'
    ctx.beginPath()
    ctx.roundRect(0, 0, w, 64, 12)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 14, 34)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return { t, aspect: w / 64 }
  }, [text])
  useEffect(() => () => tex.t.dispose(), [tex])
  return (
    <sprite position={pos} scale={[size * tex.aspect, size, 1]} renderOrder={10}>
      <spriteMaterial map={tex.t} depthTest={false} transparent />
    </sprite>
  )
}

function Dims({ bounds }: { bounds: ReturnType<typeof designBounds> }) {
  const { min, max, size } = bounds
  const h = Math.max(...size) * 0.035
  return (
    <>
      <Label pos={[(min[0] + max[0]) / 2, min[1], min[2] - h * 1.5]} text={'R ' + Math.round(size[0])} size={h} />
      <Label pos={[max[0] + h * 2.5, min[1], (min[2] + max[2]) / 2]} text={'S ' + Math.round(size[2])} size={h} />
      <Label pos={[min[0] - h * 2.5, (min[1] + max[1]) / 2, min[2]]} text={'C ' + Math.round(size[1])} size={h} />
    </>
  )
}
