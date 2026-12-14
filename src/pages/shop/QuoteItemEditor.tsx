import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfiguratorView from '../../components/ConfiguratorView'
import FreeEditorView from '../../components/FreeEditorView'
import { detachTemplate } from '../../lib/design'
import type { Design } from '../../lib/types'
import { useQuotes } from '../../store/quotes'
import { toast } from '../../store/toast'
import { getTemplate } from '../../templates'

/** Sửa một sản phẩm trong báo giá — dùng lại trình cấu hình mẫu hoặc trình thiết kế tự do */
export default function QuoteItemEditor() {
  const { id, itemId } = useParams()
  const nav = useNavigate()
  const quote = useQuotes((s) => s.quotes.find((q) => q.id === id))
  const update = useQuotes((s) => s.update)
  const item = quote?.items.find((i) => i.id === itemId)
  if (!quote || !item)
    return (
      <div className="page">
        <h2>Không tìm thấy sản phẩm</h2>
        <Link to="/cua-hang">← Về cửa hàng</Link>
      </div>
    )

  const back = `/cua-hang/bao-gia/${quote.id}`
  const saveItem = (design: Design, leave = true) => {
    update(quote.id, (q) => ({ ...q, items: q.items.map((x) => (x.id === item.id ? { ...x, design } : x)) }))
    if (leave) {
      toast('Đã cập nhật sản phẩm')
      nav(back)
    }
  }
  const actions = (design: Design, isTemplate: boolean) => (
    <>
      <Link className="btn sm" to={back}>
        Huỷ
      </Link>
      {isTemplate && (
        <button className="btn sm" onClick={() => saveItem(detachTemplate(design), false)}>
          ✏️ Sửa tự do
        </button>
      )}
      <button className="btn sm primary" onClick={() => saveItem(design)}>
        ✓ Lưu vào báo giá {quote.code}
      </button>
    </>
  )

  const template = getTemplate(item.design.templateId)
  // đổi key khi chuyển mẫu ↔ tự do để dựng lại trình soạn
  return template && item.design.params ? (
    <ConfiguratorView key="tpl" template={template} initial={item.design} actions={(d) => actions(d, true)} />
  ) : (
    <FreeEditorView key="free" initial={item.design} actions={(d) => actions(d, false)} />
  )
}
