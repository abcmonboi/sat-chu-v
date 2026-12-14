import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Field, NumField } from '../../components/Fields'
import { Modal } from '../../components/Modal'
import { quoteTotals, STATUS_LABEL } from '../../lib/quote'
import type { QuoteStatus } from '../../lib/types'
import { formatDate, formatVnd } from '../../lib/util'
import { useQuotes } from '../../store/quotes'
import { useSettings } from '../../store/settings'

export default function ShopHome() {
  const nav = useNavigate()
  const { settings, update } = useSettings()
  const { quotes, create, remove } = useQuotes()
  const [filter, setFilter] = useState<QuoteStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [importing, setImporting] = useState(false)
  const [link, setLink] = useState('')
  const shop = settings.shop

  const rows = useMemo(
    () => quotes.map((x) => ({ quote: x, totals: quoteTotals(x, settings) })),
    [quotes, settings],
  )
  const shown = rows.filter(
    ({ quote }) =>
      (filter === 'all' || quote.status === filter) &&
      (!q ||
        [quote.code, quote.customer.name, quote.customer.phone].some((s) => s.toLowerCase().includes(q.toLowerCase()))),
  )
  const won = rows.filter((r) => ['da-chot', 'dang-lam', 'hoan-thanh'].includes(r.quote.status))
  const revenue = won.reduce((t, r) => t + r.totals.total, 0)
  const active = rows.filter((r) => ['da-chot', 'dang-lam'].includes(r.quote.status)).length

  const newQuote = () => nav(`/cua-hang/bao-gia/${create({ markup: shop.defaultMarkup })}`)

  const openLink = () => {
    const m = link.match(/[?&]d=([^&\s]+)/)
    if (!m) return alert('Link không hợp lệ — cần là link chia sẻ từ Sắt V Studio.')
    setImporting(false)
    nav(`/chia-se?d=${m[1]}`)
  }

  const setShop = (patch: Partial<typeof shop>) => update((s) => ({ ...s, shop: { ...s.shop, ...patch } }))

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{shop.name || 'Cửa hàng'}</h1>
          <p className="muted">Lập báo giá, in phiếu cắt cho xưởng, theo dõi đơn hàng.</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => setImporting(true)}>
            🔗 Mở link khách gửi
          </button>
          <button className="btn primary" onClick={newQuote}>
            + Báo giá mới
          </button>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span>Tổng báo giá</span>
          <b>{quotes.length}</b>
        </div>
        <div className="stat">
          <span>Đơn đang xử lý</span>
          <b>{active}</b>
        </div>
        <div className="stat">
          <span>Doanh số đã chốt</span>
          <b>{formatVnd(revenue)}</b>
        </div>
      </div>

      <section className="panel">
        <div className="row wrap">
          <input className="search" placeholder="Tìm mã, tên, SĐT…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="chips">
            <button className={filter === 'all' ? 'chip active' : 'chip'} onClick={() => setFilter('all')}>
              Tất cả
            </button>
            {(Object.keys(STATUS_LABEL) as QuoteStatus[]).map((s) => (
              <button key={s} className={filter === s ? 'chip active' : 'chip'} onClick={() => setFilter(s)}>
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </div>
        {shown.length ? (
          <div className="table-wrap">
            <table className="table hover">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Khách hàng</th>
                  <th className="num">Sản phẩm</th>
                  <th className="num">Tổng</th>
                  <th>Trạng thái</th>
                  <th>Ngày</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ quote, totals }) => (
                  <tr key={quote.id} onClick={() => nav(`/cua-hang/bao-gia/${quote.id}`)}>
                    <td>
                      <b>{quote.code}</b>
                    </td>
                    <td>
                      {quote.customer.name || <span className="muted">(chưa có tên)</span>}
                      <div className="muted small">{quote.customer.phone}</div>
                    </td>
                    <td className="num">{quote.items.reduce((t, i) => t + i.qty, 0)}</td>
                    <td className="num nowrap">{formatVnd(totals.total)}</td>
                    <td>
                      <span className={`status s-${quote.status}`}>{STATUS_LABEL[quote.status]}</span>
                    </td>
                    <td className="small">{formatDate(quote.createdAt)}</td>
                    <td className="nowrap" onClick={(e) => e.stopPropagation()}>
                      <Link className="btn sm" to={`/cua-hang/bao-gia/${quote.id}/in`} target="_blank">
                        In
                      </Link>{' '}
                      <button
                        className="btn sm danger"
                        onClick={() => confirm(`Xoá báo giá ${quote.code}?`) && remove(quote.id)}
                      >
                        Xoá
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            {quotes.length ? 'Không có báo giá phù hợp.' : 'Chưa có báo giá nào. Bấm “+ Báo giá mới” để bắt đầu.'}
          </div>
        )}
      </section>

      <details className="panel">
        <summary>
          <b>Thông tin cửa hàng</b> <span className="muted small">(hiện trên báo giá)</span>
        </summary>
        <div className="grid2">
          <Field label="Tên cửa hàng">
            <input value={shop.name} onChange={(e) => setShop({ name: e.target.value })} />
          </Field>
          <Field label="Số điện thoại / Zalo">
            <input value={shop.phone} onChange={(e) => setShop({ phone: e.target.value })} />
          </Field>
          <Field label="Địa chỉ">
            <input value={shop.address} onChange={(e) => setShop({ address: e.target.value })} />
          </Field>
          <Field label="Lợi nhuận mặc định trên vật tư" help="Áp dụng cho báo giá mới">
            <NumField value={shop.defaultMarkup} min={0} max={300} unit="%" onChange={(v) => setShop({ defaultMarkup: v })} />
          </Field>
        </div>
        <Field label="Ghi chú cuối báo giá">
          <textarea rows={2} value={shop.quoteNote} onChange={(e) => setShop({ quoteNote: e.target.value })} />
        </Field>
        <p className="muted small">
          Giá vật tư chỉnh tại trang <Link to="/vat-lieu">Vật liệu &amp; giá</Link>.
        </p>
      </details>

      {importing && (
        <Modal title="Mở link thiết kế khách gửi" onClose={() => setImporting(false)}>
          <div className="stack">
            <p className="muted">Dán link khách gửi qua Zalo/Messenger (hoặc cả tin nhắn có chứa link).</p>
            <textarea rows={4} value={link} onChange={(e) => setLink(e.target.value)} autoFocus />
            <button className="btn primary" onClick={openLink}>
              Mở thiết kế
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
