import { useEffect, useRef, useState, type ReactNode } from 'react'
import { shareUrl } from '../lib/share'
import type { Design } from '../lib/types'
import { Field } from './Fields'

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  // Giữ onClose trong ref và chỉ đăng ký 1 lần: nếu đăng ký lại mỗi lần render, một listener khác
  // gây render giữa lúc dispatch sẽ gỡ listener này trước khi nó kịp chạy.
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={'modal' + (wide ? ' wide' : '')} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn ghost sm" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    window.prompt('Sao chép nội dung sau:', text)
    return false
  }
}

/** Chia sẻ thiết kế qua link, hoặc gửi yêu cầu đặt hàng tới cửa hàng (dữ liệu nằm trong link) */
export function ShareDialog({ design, onClose }: { design: Design; onClose: () => void }) {
  const [tab, setTab] = useState<'link' | 'order'>('link')
  const [req, setReq] = useState({ name: '', phone: '', address: '', note: '' })
  const [copied, setCopied] = useState('')
  const link = shareUrl({ v: 1, design })
  const orderLink = shareUrl({ v: 1, design, request: req })
  const orderText = `Chào cửa hàng, tôi muốn đặt làm "${design.name}".\nTên: ${req.name}\nSĐT: ${req.phone}\nĐịa chỉ: ${req.address}\n${req.note ? 'Ghi chú: ' + req.note + '\n' : ''}Thiết kế: ${orderLink}`
  const copy = async (text: string, what: string) => {
    await copyText(text)
    setCopied(what)
    setTimeout(() => setCopied(''), 2000)
  }
  return (
    <Modal title="Chia sẻ thiết kế" onClose={onClose}>
      <div className="tabs">
        <button className={tab === 'link' ? 'active' : ''} onClick={() => setTab('link')}>
          Link chia sẻ
        </button>
        <button className={tab === 'order' ? 'active' : ''} onClick={() => setTab('order')}>
          Gửi cửa hàng đặt làm
        </button>
      </div>
      {tab === 'link' ? (
        <div className="stack">
          <p className="muted">Ai mở link này sẽ thấy thiết kế 3D, danh sách vật tư và có thể lưu lại.</p>
          <textarea readOnly value={link} rows={4} onFocus={(e) => e.target.select()} />
          <button className="btn primary" onClick={() => copy(link, 'link')}>
            {copied === 'link' ? '✓ Đã sao chép' : 'Sao chép link'}
          </button>
        </div>
      ) : (
        <div className="stack">
          <p className="muted">
            Điền thông tin rồi gửi tin nhắn (Zalo/Messenger/SMS) cho cửa hàng. Cửa hàng mở link sẽ tạo báo giá ngay từ
            thiết kế của bạn.
          </p>
          <div className="grid2">
            <Field label="Họ tên">
              <input value={req.name} onChange={(e) => setReq({ ...req, name: e.target.value })} />
            </Field>
            <Field label="Số điện thoại">
              <input value={req.phone} onChange={(e) => setReq({ ...req, phone: e.target.value })} />
            </Field>
          </div>
          <Field label="Địa chỉ giao hàng">
            <input value={req.address} onChange={(e) => setReq({ ...req, address: e.target.value })} />
          </Field>
          <Field label="Ghi chú (số lượng, màu sơn, thời gian...)">
            <textarea rows={2} value={req.note} onChange={(e) => setReq({ ...req, note: e.target.value })} />
          </Field>
          <button className="btn primary" onClick={() => copy(orderText, 'order')}>
            {copied === 'order' ? '✓ Đã sao chép tin nhắn' : 'Sao chép tin nhắn đặt hàng'}
          </button>
        </div>
      )}
    </Modal>
  )
}
