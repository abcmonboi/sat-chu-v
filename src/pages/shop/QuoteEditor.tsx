import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Field, NumField } from '../../components/Fields'
import IsoSvg from '../../components/IsoSvg'
import { Modal } from '../../components/Modal'
import TemplateGallery from '../../components/TemplateGallery'
import { computeBom } from '../../lib/bom'
import { designFromTemplate, emptyDesign } from '../../lib/design'
import { quoteTotals, STATUS_LABEL } from '../../lib/quote'
import { decodeShare } from '../../lib/share'
import type { Design, Quote, QuoteStatus } from '../../lib/types'
import { formatDate, formatVnd, uid } from '../../lib/util'
import { useDesigns } from '../../store/designs'
import { useQuotes } from '../../store/quotes'
import { useSettings } from '../../store/settings'

export default function QuoteEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const settings = useSettings((s) => s.settings)
  const quote = useQuotes((s) => s.quotes.find((q) => q.id === id))
  const update = useQuotes((s) => s.update)
  const remove = useQuotes((s) => s.remove)
  const [adding, setAdding] = useState(false)

  if (!quote)
    return (
      <div className="page">
        <h2>Không tìm thấy báo giá</h2>
        <Link to="/cua-hang">← Về danh sách</Link>
      </div>
    )
  const totals = quoteTotals(quote, settings)
  const set = (fn: (q: Quote) => Quote) => update(quote.id, fn)
  const setCustomer = (patch: Partial<Quote['customer']>) => set((q) => ({ ...q, customer: { ...q.customer, ...patch } }))

  const addDesign = (d: Design) => {
    const item = { id: uid('i'), design: { ...d, id: uid('d') }, qty: 1 }
    set((q) => ({ ...q, items: [...q.items, item] }))
    setAdding(false)
    return item.id
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <Link to="/cua-hang" className="muted small">
            ← Danh sách báo giá
          </Link>
          <h1>
            Báo giá {quote.code} <span className={`status s-${quote.status}`}>{STATUS_LABEL[quote.status]}</span>
          </h1>
          <p className="muted small">Tạo ngày {formatDate(quote.createdAt)}</p>
        </div>
        <div className="row wrap">
          <Link className="btn" to={`/cua-hang/bao-gia/${quote.id}/in`} target="_blank">
            🖨 Báo giá khách
          </Link>
          <Link className="btn" to={`/cua-hang/bao-gia/${quote.id}/in?mode=xuong`} target="_blank">
            🪚 Phiếu cắt xưởng
          </Link>
          <button
            className="btn danger"
            onClick={() => {
              if (!confirm(`Xoá báo giá ${quote.code}?`)) return
              remove(quote.id)
              nav('/cua-hang')
            }}
          >
            Xoá
          </button>
        </div>
      </div>

      <div className="quote-layout">
        <div>
          <section className="panel">
            <h3>Khách hàng</h3>
            <div className="grid3">
              <Field label="Họ tên">
                <input value={quote.customer.name} onChange={(e) => setCustomer({ name: e.target.value })} />
              </Field>
              <Field label="Số điện thoại">
                <input value={quote.customer.phone} onChange={(e) => setCustomer({ phone: e.target.value })} />
              </Field>
              <Field label="Trạng thái">
                <select value={quote.status} onChange={(e) => set((q) => ({ ...q, status: e.target.value as QuoteStatus }))}>
                  {(Object.keys(STATUS_LABEL) as QuoteStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Địa chỉ">
              <input value={quote.customer.address} onChange={(e) => setCustomer({ address: e.target.value })} />
            </Field>
            <Field label="Ghi chú">
              <textarea rows={2} value={quote.note} onChange={(e) => set((q) => ({ ...q, note: e.target.value }))} />
            </Field>
          </section>

          <section className="panel">
            <div className="row">
              <h3>Sản phẩm ({quote.items.length})</h3>
              <div className="spacer" />
              <button className="btn primary sm" onClick={() => setAdding(true)}>
                + Thêm sản phẩm
              </button>
            </div>
            {!quote.items.length && <div className="empty">Chưa có sản phẩm. Thêm từ mẫu có sẵn hoặc thiết kế tự do.</div>}
            <div className="items">
              {quote.items.map((it, idx) => {
                const bom = computeBom(it.design, settings)
                const line = totals.lines[idx]
                return (
                  <div className="item-row" key={it.id}>
                    <div className="item-thumb" onClick={() => nav(`/cua-hang/bao-gia/${quote.id}/sp/${it.id}`)}>
                      <IsoSvg design={it.design} height={80} />
                    </div>
                    <div className="item-info">
                      <b>{it.design.name}</b>
                      <div className="muted small">
                        {bom.dims.w}×{bom.dims.d}×{bom.dims.h}mm · {it.design.profile} · {bom.cutPlan.stocks.length} cây ·
                        vật tư {formatVnd(line.material)}
                      </div>
                      {bom.warnings.length > 0 && <div className="warn-text small">⚠ {bom.warnings.length} cảnh báo</div>}
                    </div>
                    <Field label="SL">
                      <NumField
                        className="compact"
                        value={it.qty}
                        min={1}
                        max={999}
                        onChange={(v) =>
                          set((q) => ({ ...q, items: q.items.map((x) => (x.id === it.id ? { ...x, qty: Math.round(v) } : x)) }))
                        }
                      />
                    </Field>
                    <div className="item-price">
                      <span className="muted small">{formatVnd(line.unitPrice)} / cái</span>
                      <b>{formatVnd(line.total)}</b>
                    </div>
                    <div className="item-actions">
                      <Link className="btn sm" to={`/cua-hang/bao-gia/${quote.id}/sp/${it.id}`}>
                        Sửa
                      </Link>
                      <button
                        className="btn sm"
                        onClick={() =>
                          set((q) => ({
                            ...q,
                            items: [...q.items, { ...structuredClone(it), id: uid('i'), design: { ...it.design, id: uid('d') } }],
                          }))
                        }
                      >
                        Nhân bản
                      </button>
                      <button
                        className="btn sm danger"
                        onClick={() => set((q) => ({ ...q, items: q.items.filter((x) => x.id !== it.id) }))}
                      >
                        Xoá
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="panel totals">
          <h3>Tổng cộng</h3>
          <Field label="Lợi nhuận trên vật tư">
            <NumField value={quote.markup} min={0} max={300} unit="%" onChange={(v) => set((q) => ({ ...q, markup: v }))} />
          </Field>
          <Field label="Công lắp đặt">
            <NumField
              value={quote.assemblyFee}
              min={0}
              step={10000}
              unit="đ"
              onChange={(v) => set((q) => ({ ...q, assemblyFee: v }))}
            />
          </Field>
          <Field label="Phí vận chuyển">
            <NumField
              value={quote.shippingFee}
              min={0}
              step={10000}
              unit="đ"
              onChange={(v) => set((q) => ({ ...q, shippingFee: v }))}
            />
          </Field>
          <Field label="Giảm giá">
            <NumField value={quote.discount} min={0} step={10000} unit="đ" onChange={(v) => set((q) => ({ ...q, discount: v }))} />
          </Field>
          <dl className="sum">
            <dt>Tiền hàng</dt>
            <dd>{formatVnd(totals.itemsTotal)}</dd>
            {quote.assemblyFee > 0 && (
              <>
                <dt>Lắp đặt</dt>
                <dd>{formatVnd(quote.assemblyFee)}</dd>
              </>
            )}
            {quote.shippingFee > 0 && (
              <>
                <dt>Vận chuyển</dt>
                <dd>{formatVnd(quote.shippingFee)}</dd>
              </>
            )}
            {quote.discount > 0 && (
              <>
                <dt>Giảm giá</dt>
                <dd>−{formatVnd(quote.discount)}</dd>
              </>
            )}
            <dt className="grand">Khách trả</dt>
            <dd className="grand">{formatVnd(totals.total)}</dd>
          </dl>
          <div className="internal small">
            <div>
              Giá vốn vật tư: <b>{formatVnd(totals.material)}</b>
            </div>
            <div>
              Lãi gộp ước tính: <b>{formatVnd(totals.total - totals.material - quote.shippingFee)}</b>
            </div>
            <div className="muted">(chỉ cửa hàng thấy, không in ra báo giá)</div>
          </div>
        </aside>
      </div>

      {adding && <AddItemDialog onClose={() => setAdding(false)} onAdd={addDesign} onAddFree={(d) => {
        const itemId = addDesign(d)
        nav(`/cua-hang/bao-gia/${quote.id}/sp/${itemId}`)
      }} />}
    </div>
  )
}

function AddItemDialog({
  onClose,
  onAdd,
  onAddFree,
}: {
  onClose: () => void
  onAdd: (d: Design) => void
  onAddFree: (d: Design) => void
}) {
  const settings = useSettings((s) => s.settings)
  const designs = useDesigns((s) => s.designs)
  const [tab, setTab] = useState<'mau' | 'luu' | 'link'>('mau')
  const [link, setLink] = useState('')
  return (
    <Modal title="Thêm sản phẩm vào báo giá" onClose={onClose} wide>
      <div className="tabs">
        <button className={tab === 'mau' ? 'active' : ''} onClick={() => setTab('mau')}>
          Từ mẫu có sẵn
        </button>
        <button className={tab === 'luu' ? 'active' : ''} onClick={() => setTab('luu')}>
          Thiết kế đã lưu ({designs.length})
        </button>
        <button className={tab === 'link' ? 'active' : ''} onClick={() => setTab('link')}>
          Từ link khách gửi
        </button>
        <button onClick={() => onAddFree(emptyDesign('Sản phẩm thiết kế riêng'))}>✏️ Thiết kế tự do</button>
      </div>
      {tab === 'mau' && (
        <>
          <p className="muted small">Thêm với kích thước mặc định, sau đó bấm “Sửa” để chỉnh theo yêu cầu khách.</p>
          <TemplateGallery compact onPick={(t) => onAdd(designFromTemplate(t, t.defaults, settings))} />
        </>
      )}
      {tab === 'luu' &&
        (designs.length ? (
          <div className="card-grid compact">
            {designs.map((d) => (
              <div key={d.id} className="card tpl-card" onClick={() => onAdd(d)}>
                <div className="thumb">
                  <IsoSvg design={d} height={110} />
                </div>
                <div className="card-body">
                  <div className="card-title">{d.name}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">Chưa có thiết kế nào được lưu ở trình duyệt này.</div>
        ))}
      {tab === 'link' && (
        <div className="stack">
          <textarea rows={4} placeholder="Dán link chia sẻ…" value={link} onChange={(e) => setLink(e.target.value)} />
          <button
            className="btn primary"
            onClick={() => {
              const m = link.match(/[?&]d=([^&\s]+)/)
              const p = m && decodeShare(m[1])
              if (!p) return alert('Link không hợp lệ.')
              onAdd(p.design)
            }}
          >
            Thêm thiết kế từ link
          </button>
        </div>
      )}
    </Modal>
  )
}
