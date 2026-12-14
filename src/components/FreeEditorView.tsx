import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { FEET_LABEL, PANEL_LABEL } from '../lib/defaults'
import { computeBom, type BomResult } from '../lib/bom'
import { axisLabel, designBounds } from '../lib/geometry'
import type { Axis, Bar, Design, FeetKind, Panel, PanelKind, ProfileId, Rod } from '../lib/types'
import { snap, uid } from '../lib/util'
import { useSettings } from '../store/settings'
import { Builder } from '../templates/builder'
import BomPanel from './BomPanel'
import { Field, NumField } from './Fields'
import Viewer3D from './Viewer'

type Kind = 'bar' | 'panel' | 'rod'

function findEl(d: Design, id: string | null): { kind: Kind; el: Bar | Panel | Rod } | null {
  if (!id) return null
  const b = d.bars.find((x) => x.id === id)
  if (b) return { kind: 'bar', el: b }
  const p = d.panels.find((x) => x.id === id)
  if (p) return { kind: 'panel', el: p }
  const r = d.rods.find((x) => x.id === id)
  if (r) return { kind: 'rod', el: r }
  return null
}

/** Trình thiết kế tự do: thêm/sửa từng thanh theo toạ độ, bám theo bước lỗ */
export default function FreeEditorView({
  initial,
  actions,
}: {
  initial: Design
  actions: (design: Design, bom: BomResult) => ReactNode
}) {
  const settings = useSettings((s) => s.settings)
  const [hist, setHist] = useState<{ past: Design[]; cur: Design; future: Design[] }>({
    past: [],
    cur: initial,
    future: [],
  })
  const design = hist.cur
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [snapOn, setSnapOn] = useState(true)
  const pitch = settings.profiles[design.profile].holePitch
  const step = snapOn ? pitch : 1
  const sn = (v: number) => (snapOn ? snap(v, pitch) : Math.round(v))

  const bom = useMemo(() => computeBom(design, settings), [design, settings])
  const bounds = designBounds(design)

  const commit = useCallback((fn: (d: Design) => Design) => {
    setHist((h) => ({ past: [...h.past.slice(-60), h.cur], cur: fn(h.cur), future: [] }))
  }, [])
  const undo = useCallback(
    () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), cur: h.past[h.past.length - 1], future: [h.cur, ...h.future] } : h)),
    [],
  )
  const redo = useCallback(
    () => setHist((h) => (h.future.length ? { past: [...h.past, h.cur], cur: h.future[0], future: h.future.slice(1) } : h)),
    [],
  )
  const removeSelected = useCallback(() => {
    if (!selectedId) return
    commit((d) => ({
      ...d,
      bars: d.bars.filter((x) => x.id !== selectedId),
      panels: d.panels.filter((x) => x.id !== selectedId),
      rods: d.rods.filter((x) => x.id !== selectedId),
    }))
    setSelectedId(null)
  }, [selectedId, commit])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (document.querySelector('.modal')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
      } else if (e.key === 'Delete' || e.key === 'Backspace') removeSelected()
      else if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [undo, redo, removeSelected])

  const sel = findEl(design, selectedId)

  // ---------- Thao tác thêm ----------
  const [box, setBox] = useState({ w: 1000, d: 400, h: 1500 })
  const [lvl, setLvl] = useState<{ y: number; panel: PanelKind | 'none' }>({ y: 800, panel: 'mam-ton' })

  const addBox = () => {
    const b = new Builder(design.profile, design.feet, pitch)
    const h = sn(box.h)
    b.posts(0, 0, box.w, box.d, h)
    b.level(h, 0, 0, box.w, box.d)
    b.level(sn(100), 0, 0, box.w, box.d)
    const body = b.done()
    const fresh = (arr: Bar[]) => arr.map((x) => ({ ...x, id: uid('b') }))
    commit((d) => ({ ...d, bars: [...d.bars, ...fresh(body.bars)] }))
  }

  const addLevel = () => {
    if (!design.bars.length) return
    const [x0, , z0] = bounds.min
    const [w, , dep] = bounds.size
    const y = sn(lvl.y)
    const b = new Builder(design.profile, design.feet, pitch)
    b.level(y, x0, z0, w, dep, { panel: lvl.panel })
    const body = b.done()
    commit((d) => ({
      ...d,
      bars: [...d.bars, ...body.bars.map((x) => ({ ...x, id: uid('b') }))],
      panels: [...d.panels, ...body.panels.map((x) => ({ ...x, id: uid('p') }))],
    }))
  }

  const anchor = (): [number, number, number] => {
    if (sel) return [sel.el.x, sel.el.y, sel.el.z]
    return design.bars.length ? [bounds.min[0], bounds.min[1], bounds.min[2]] : [0, 0, 0]
  }

  const addBar = (axis: Axis) => {
    const [x, y, z] = anchor()
    const i = axis === 'x' ? 0 : axis === 'y' ? 1 : 2
    const length = Math.round(bounds.size[i]) || (axis === 'y' ? 1500 : axis === 'x' ? 1000 : 400)
    const id = uid('b')
    commit((d) => ({ ...d, bars: [...d.bars, { id, axis, x, y, z, length }] }))
    setSelectedId(id)
  }

  const addPanel = () => {
    const id = uid('p')
    const y = sel && sel.kind === 'bar' && (sel.el as Bar).axis !== 'y' ? sel.el.y : bounds.max[1]
    commit((d) => ({
      ...d,
      panels: [
        ...d.panels,
        {
          id,
          kind: 'mam-ton',
          x: bounds.min[0],
          y,
          z: bounds.min[2],
          w: Math.round(bounds.size[0]) || 1000,
          d: Math.round(bounds.size[2]) || 400,
        },
      ],
    }))
    setSelectedId(id)
  }

  const addRod = () => {
    const id = uid('r')
    commit((d) => ({
      ...d,
      rods: [
        ...d.rods,
        {
          id,
          axis: 'x',
          x: bounds.min[0],
          y: sn(bounds.max[1] - 250),
          z: Math.round(bounds.center[2]),
          length: Math.round(bounds.size[0]) || 1000,
        },
      ],
    }))
    setSelectedId(id)
  }

  const patchSel = (patch: Partial<Bar & Panel & Rod>) => {
    if (!sel) return
    const id = sel.el.id
    commit((d) => ({
      ...d,
      bars: d.bars.map((x) => (x.id === id ? { ...x, ...patch } : x)),
      panels: d.panels.map((x) => (x.id === id ? { ...x, ...patch } : x)),
      rods: d.rods.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }))
  }

  const duplicateSel = () => {
    if (!sel) return
    const id = uid(sel.kind[0])
    const el = sel.el
    if (sel.kind === 'bar') {
      const b = el as Bar
      const copy = b.axis === 'y' ? { ...b, id, x: b.x + 200 } : { ...b, id, y: sn(b.y + 300) }
      commit((d) => ({ ...d, bars: [...d.bars, copy] }))
    } else if (sel.kind === 'panel') {
      commit((d) => ({ ...d, panels: [...d.panels, { ...(el as Panel), id, y: sn(el.y + 300) }] }))
    } else {
      commit((d) => ({ ...d, rods: [...d.rods, { ...(el as Rod), id, z: el.z + 100 }] }))
    }
    setSelectedId(id)
  }

  const num = (label: string, key: 'x' | 'y' | 'z' | 'length' | 'w' | 'd', min = -5000) => (
    <Field label={label}>
      <NumField
        value={(sel!.el as unknown as Record<string, number>)[key]}
        step={step}
        min={min}
        max={10000}
        unit="mm"
        onChange={(v) => patchSel({ [key]: sn(v) })}
      />
    </Field>
  )

  const listItem = (id: string, label: string) => (
    <li key={id} className={id === selectedId ? 'active' : ''} onClick={() => setSelectedId(id)}>
      {label}
    </li>
  )

  return (
    <div className="workbench">
      <div className="wb-head">
        <input
          className="title-input"
          value={design.name}
          onChange={(e) => {
            const name = e.target.value
            setHist((h) => ({ ...h, cur: { ...h.cur, name } }))
          }}
          aria-label="Tên thiết kế"
        />
        <span className="muted small">Thiết kế tự do</span>
        <button className="btn sm" onClick={undo} disabled={!hist.past.length} title="Hoàn tác (Ctrl+Z)">
          ↶
        </button>
        <button className="btn sm" onClick={redo} disabled={!hist.future.length} title="Làm lại (Ctrl+Y)">
          ↷
        </button>
        <div className="spacer" />
        {actions(design, bom)}
      </div>
      <aside className="wb-left">
        <h4>Thiết lập</h4>
        <div className="grid2">
          <Field label="Loại sắt">
            <select value={design.profile} onChange={(e) => commit((d) => ({ ...d, profile: e.target.value as ProfileId }))}>
              {Object.values(settings.profiles).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Chân">
            <select value={design.feet} onChange={(e) => commit((d) => ({ ...d, feet: e.target.value as FeetKind }))}>
              {Object.entries(FEET_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <label className="check">
          <input type="checkbox" checked={snapOn} onChange={(e) => setSnapOn(e.target.checked)} />
          Bám theo bước lỗ ({pitch}mm)
        </label>

        <h4>Dựng nhanh</h4>
        <div className="tool-box">
          <div className="grid3">
            <Field label="Rộng">
              <NumField value={box.w} min={100} max={6000} step={10} onChange={(w) => setBox({ ...box, w })} />
            </Field>
            <Field label="Sâu">
              <NumField value={box.d} min={100} max={3000} step={10} onChange={(d) => setBox({ ...box, d })} />
            </Field>
            <Field label="Cao">
              <NumField value={box.h} min={100} max={4000} step={step} onChange={(h) => setBox({ ...box, h })} />
            </Field>
          </div>
          <button className="btn sm block" onClick={addBox}>
            + Khung hộp (4 cột, vòng trên & dưới)
          </button>
        </div>
        <div className="tool-box">
          <div className="grid2">
            <Field label="Cao độ tầng">
              <NumField value={lvl.y} min={0} max={4000} step={step} unit="mm" onChange={(y) => setLvl({ ...lvl, y })} />
            </Field>
            <Field label="Mặt">
              <select value={lvl.panel} onChange={(e) => setLvl({ ...lvl, panel: e.target.value as PanelKind | 'none' })}>
                {Object.entries(PANEL_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <button className="btn sm block" onClick={addLevel} disabled={!design.bars.length}>
            + Thêm tầng theo khung hiện có
          </button>
        </div>

        <h4>Thêm chi tiết</h4>
        <div className="btn-grid">
          <button className="btn sm" onClick={() => addBar('y')}>
            + Cột đứng
          </button>
          <button className="btn sm" onClick={() => addBar('x')}>
            + Ngang rộng
          </button>
          <button className="btn sm" onClick={() => addBar('z')}>
            + Ngang sâu
          </button>
          <button className="btn sm" onClick={addPanel}>
            + Mâm / ván
          </button>
          <button className="btn sm" onClick={addRod}>
            + Ống treo
          </button>
        </div>

        <h4>
          Chi tiết ({design.bars.length + design.panels.length + design.rods.length})
        </h4>
        <ul className="el-list">
          {design.bars.map((b, i) => listItem(b.id, `${i + 1}. ${axisLabel(b.axis)} — ${b.length}mm @ y=${b.y}`))}
          {design.panels.map((p) => listItem(p.id, `▭ ${PANEL_LABEL[p.kind]} ${p.w}×${p.d} @ y=${p.y}`))}
          {design.rods.map((r) => listItem(r.id, `◯ Ống treo ${r.length}mm`))}
        </ul>
      </aside>
      <main className="wb-main">
        <Viewer3D design={design} selectedId={selectedId} onSelect={setSelectedId} />
        {!design.bars.length && (
          <div className="viewer-empty">
            Bắt đầu bằng <b>Khung hộp</b> ở cột trái, hoặc thêm từng cột/thanh.
          </div>
        )}
      </main>
      <aside className="wb-right">
        {sel ? (
          <div className="props">
            <h4>
              {sel.kind === 'bar'
                ? axisLabel((sel.el as Bar).axis)
                : sel.kind === 'panel'
                  ? PANEL_LABEL[(sel.el as Panel).kind]
                  : 'Ống treo'}{' '}
              <span className="muted small">(đang chọn)</span>
            </h4>
            {sel.kind !== 'panel' && (
              <Field label="Hướng">
                <select value={(sel.el as Bar).axis} onChange={(e) => patchSel({ axis: e.target.value as Axis })}>
                  <option value="y">Đứng (cao)</option>
                  <option value="x">Ngang theo chiều rộng</option>
                  <option value="z">Ngang theo chiều sâu</option>
                </select>
              </Field>
            )}
            {sel.kind === 'panel' && (
              <Field label="Loại mặt">
                <select value={(sel.el as Panel).kind} onChange={(e) => patchSel({ kind: e.target.value as PanelKind })}>
                  <option value="mam-ton">Mâm tôn</option>
                  <option value="van-go">Ván gỗ</option>
                </select>
              </Field>
            )}
            <div className="grid3">
              {num('X (trái→phải)', 'x')}
              {num('Y (cao độ)', 'y')}
              {num('Z (trước→sau)', 'z')}
            </div>
            {sel.kind === 'panel' ? (
              <div className="grid2">
                {num('Rộng', 'w', 50)}
                {num('Sâu', 'd', 50)}
              </div>
            ) : (
              num('Chiều dài', 'length', 10)
            )}
            <div className="row">
              <button className="btn sm" onClick={duplicateSel}>
                ⧉ Nhân bản
              </button>
              <button className="btn sm danger" onClick={removeSelected}>
                🗑 Xoá
              </button>
            </div>
            <p className="muted small">Mẹo: nhấn Delete để xoá, Esc để bỏ chọn. Toạ độ là góc ngoài của thanh.</p>
          </div>
        ) : (
          <p className="muted small props">Bấm vào một thanh trong khung 3D hoặc danh sách để chỉnh sửa.</p>
        )}
        <BomPanel bom={bom} design={design} settings={settings} />
      </aside>
    </div>
  )
}
