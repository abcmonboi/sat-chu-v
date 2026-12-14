import { useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import BomPanel from '../components/BomPanel'
import Viewer3D from '../components/Viewer'
import { computeBom } from '../lib/bom'
import { decodeShare } from '../lib/share'
import { uid } from '../lib/util'
import { useDesigns } from '../store/designs'
import { useQuotes } from '../store/quotes'
import { useSettings } from '../store/settings'
import { toast } from '../store/toast'

/** Trang mở link chia sẻ: người nhận có thể lưu thiết kế hoặc cửa hàng tạo báo giá */
export default function SharedPage() {
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const settings = useSettings((s) => s.settings)
  const saveDesign = useDesigns((s) => s.save)
  const createQuote = useQuotes((s) => s.create)
  const payload = useMemo(() => decodeShare(sp.get('d') ?? ''), [sp])
  const bom = useMemo(() => (payload ? computeBom(payload.design, settings) : null), [payload, settings])

  if (!payload || !bom)
    return (
      <div className="page">
        <h2>Link không hợp lệ</h2>
        <p className="muted">Link chia sẻ bị thiếu hoặc hỏng. Hãy nhờ người gửi sao chép lại link.</p>
        <Link to="/">Về trang chủ</Link>
      </div>
    )
  const { design, request } = payload

  const saveCopy = () => {
    const id = uid('d')
    saveDesign({ ...design, id })
    toast('Đã lưu vào “Thiết kế của tôi”')
    nav(design.templateId ? `/diy/mau/${design.templateId}?id=${id}` : `/diy/tu-do?id=${id}`)
  }
  const toQuote = () => {
    const id = createQuote({
      customer: request ? { name: request.name, phone: request.phone, address: request.address } : undefined,
      note: request?.note,
      designs: [{ ...design, id: uid('d') }],
      markup: settings.shop.defaultMarkup,
    })
    toast('Đã tạo báo giá mới')
    nav(`/cua-hang/bao-gia/${id}`)
  }

  return (
    <div className="workbench shared">
      <div className="wb-head">
        <h2 className="title-text">{design.name}</h2>
        <span className="muted small">Thiết kế được chia sẻ</span>
        <div className="spacer" />
        <button className="btn sm" onClick={saveCopy}>
          💾 Lưu vào thiết kế của tôi
        </button>
        <button className="btn sm primary" onClick={toQuote}>
          🏪 Tạo báo giá (cửa hàng)
        </button>
      </div>
      {request && (
        <div className="request-box">
          <b>Yêu cầu đặt làm từ khách:</b> {request.name || '(chưa ghi tên)'} · {request.phone || '—'} ·{' '}
          {request.address || '—'}
          {request.note && <div>Ghi chú: {request.note}</div>}
        </div>
      )}
      <main className="wb-main span2">
        <Viewer3D design={design} />
      </main>
      <aside className="wb-right">
        <BomPanel bom={bom} design={design} settings={settings} />
      </aside>
    </div>
  )
}
