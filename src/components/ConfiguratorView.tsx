import { useMemo, useState, type ReactNode } from 'react'
import { computeBom, type BomResult } from '../lib/bom'
import { designFromTemplate } from '../lib/design'
import type { Design } from '../lib/types'
import { uid } from '../lib/util'
import { useSettings } from '../store/settings'
import type { Params, TemplateDef } from '../templates'
import BomPanel from './BomPanel'
import { ParamForm } from './Fields'
import Viewer3D from './Viewer'

/** Màn hình cấu hình mẫu có tham số: form bên trái, 3D ở giữa, vật tư bên phải */
export default function ConfiguratorView({
  template,
  initial,
  actions,
}: {
  template: TemplateDef
  initial?: Design
  actions: (design: Design, bom: BomResult) => ReactNode
}) {
  const settings = useSettings((s) => s.settings)
  const [params, setParams] = useState<Params>({ ...template.defaults, ...initial?.params })
  const [name, setName] = useState(initial?.name ?? template.name)
  // id cố định để lưu nhiều lần không bị tạo bản trùng
  const [base] = useState(() => ({ id: initial?.id ?? uid('d'), createdAt: initial?.createdAt ?? Date.now() }))
  const design = useMemo(
    () => designFromTemplate(template, params, settings, { ...base, name }),
    [template, params, settings, base, name],
  )
  const bom = useMemo(() => computeBom(design, settings), [design, settings])

  return (
    <div className="workbench">
      <div className="wb-head">
        <input className="title-input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Tên thiết kế" />
        <span className="muted small">Mẫu: {template.name}</span>
        <div className="spacer" />
        {actions(design, bom)}
      </div>
      <aside className="wb-left">
        <h4>Thông số</h4>
        <p className="muted small">{template.description}</p>
        <ParamForm defs={template.params} values={params} onChange={(k, v) => setParams((p) => ({ ...p, [k]: v }))} />
        <button className="btn ghost sm" onClick={() => setParams(template.defaults)}>
          ↺ Về thông số mặc định
        </button>
        <p className="muted small">
          Cao độ các tầng được làm tròn theo bước lỗ {settings.profiles[design.profile].holePitch}mm.
        </p>
      </aside>
      <main className="wb-main">
        <Viewer3D design={design} />
      </main>
      <aside className="wb-right">
        <BomPanel bom={bom} design={design} settings={settings} />
      </aside>
    </div>
  )
}
