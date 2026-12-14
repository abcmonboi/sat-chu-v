import { useMemo, useState } from 'react'
import { computeBom } from '../lib/bom'
import { designFromTemplate } from '../lib/design'
import { formatVnd } from '../lib/util'
import { useSettings } from '../store/settings'
import { CATEGORY_LABEL, TEMPLATES, type Category, type TemplateDef } from '../templates'
import IsoSvg from './IsoSvg'

export default function TemplateGallery({
  onPick,
  pickLabel = 'Dùng mẫu này',
  compact,
}: {
  onPick: (t: TemplateDef) => void
  pickLabel?: string
  compact?: boolean
}) {
  const settings = useSettings((s) => s.settings)
  const [cat, setCat] = useState<Category | 'all'>('all')
  const items = useMemo(
    () =>
      TEMPLATES.map((t) => {
        const d = designFromTemplate(t, t.defaults, settings)
        return { t, d, bom: computeBom(d, settings) }
      }),
    [settings],
  )
  const shown = items.filter((x) => cat === 'all' || x.t.category === cat)
  return (
    <div>
      <div className="chips">
        <button className={cat === 'all' ? 'chip active' : 'chip'} onClick={() => setCat('all')}>
          Tất cả ({TEMPLATES.length})
        </button>
        {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
          <button key={c} className={cat === c ? 'chip active' : 'chip'} onClick={() => setCat(c)}>
            {CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>
      <div className={'card-grid' + (compact ? ' compact' : '')}>
        {shown.map(({ t, d, bom }) => (
          <div key={t.id} className="card tpl-card" onClick={() => onPick(t)}>
            <div className="thumb">
              <IsoSvg design={d} height={compact ? 110 : 150} />
            </div>
            <div className="card-body">
              <div className="card-title">{t.name}</div>
              {!compact && <div className="muted small">{t.description}</div>}
              <div className="card-meta">
                <span className="small">
                  {bom.dims.w}×{bom.dims.d}×{bom.dims.h} · {d.profile}
                </span>
                <span className="price">~{formatVnd(bom.total)}</span>
              </div>
              {!compact && <span className="btn sm primary">{pickLabel}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
