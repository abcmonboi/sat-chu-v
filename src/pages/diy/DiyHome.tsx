import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import IsoSvg from '../../components/IsoSvg'
import { ShareDialog } from '../../components/Modal'
import TemplateGallery from '../../components/TemplateGallery'
import { computeBom } from '../../lib/bom'
import type { Design } from '../../lib/types'
import { formatDate, formatVnd } from '../../lib/util'
import { useDesigns } from '../../store/designs'
import { useSettings } from '../../store/settings'

export function openDesignPath(d: Design): string {
  return d.templateId ? `/diy/mau/${d.templateId}?id=${d.id}` : `/diy/tu-do?id=${d.id}`
}

export default function DiyHome() {
  const nav = useNavigate()
  const settings = useSettings((s) => s.settings)
  const { designs, remove, duplicate } = useDesigns()
  const [sharing, setSharing] = useState<Design | null>(null)

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Tự làm đồ bằng sắt V</h1>
          <p className="muted">Chọn một mẫu có sẵn rồi chỉnh kích thước, hoặc bắt đầu từ khung trống.</p>
        </div>
        <Link to="/diy/tu-do" className="btn primary">
          ✏️ Thiết kế tự do
        </Link>
      </div>

      {designs.length > 0 && (
        <section>
          <h2>Thiết kế của tôi ({designs.length})</h2>
          <div className="card-grid">
            {designs.map((d) => {
              const bom = computeBom(d, settings)
              return (
                <div key={d.id} className="card">
                  <div className="thumb" onClick={() => nav(openDesignPath(d))}>
                    <IsoSvg design={d} height={130} />
                  </div>
                  <div className="card-body">
                    <div className="card-title">{d.name}</div>
                    <div className="card-meta">
                      <span className="small muted">
                        {bom.dims.w}×{bom.dims.d}×{bom.dims.h} · {d.templateId ? 'Từ mẫu' : 'Tự do'} · {formatDate(d.updatedAt)}
                      </span>
                      <span className="price">{formatVnd(bom.total)}</span>
                    </div>
                    <div className="row wrap">
                      <button className="btn sm primary" onClick={() => nav(openDesignPath(d))}>
                        Mở
                      </button>
                      <button className="btn sm" onClick={() => setSharing(d)}>
                        Chia sẻ
                      </button>
                      <button className="btn sm" onClick={() => duplicate(d.id)}>
                        Nhân bản
                      </button>
                      <button
                        className="btn sm danger"
                        onClick={() => confirm(`Xoá thiết kế "${d.name}"?`) && remove(d.id)}
                      >
                        Xoá
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section>
        <h2>Mẫu có sẵn</h2>
        <TemplateGallery onPick={(t) => nav(`/diy/mau/${t.id}`)} />
      </section>
      {sharing && <ShareDialog design={sharing} onClose={() => setSharing(null)} />}
    </div>
  )
}
