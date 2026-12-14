import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BomTable, CutList, Warnings } from '../../components/BomPanel'
import CutPlanView from '../../components/CutPlanView'
import IsoSvg from '../../components/IsoSvg'
import { computeBom } from '../../lib/bom'
import { multiplyBody } from '../../lib/design'
import { quoteTotals } from '../../lib/quote'
import { formatDate, formatVnd } from '../../lib/util'
import { useQuotes } from '../../store/quotes'
import { useSettings } from '../../store/settings'

/** Bản in: báo giá cho khách (mặc định) hoặc phiếu cắt cho xưởng (?mode=xuong) */
export default function QuotePrint() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const workshop = sp.get('mode') === 'xuong'
  const settings = useSettings((s) => s.settings)
  const quote = useQuotes((s) => s.quotes.find((q) => q.id === id))
  if (!quote)
    return (
      <div className="page">
        <h2>Không tìm thấy báo giá</h2>
        <Link to="/cua-hang">← Về cửa hàng</Link>
      </div>
    )
  const shop = settings.shop
  const totals = quoteTotals(quote, settings)

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <button className="btn primary" onClick={() => window.print()}>
          🖨 In / Lưu PDF
        </button>
        <Link className="btn" to={`/cua-hang/bao-gia/${quote.id}/in${workshop ? '' : '?mode=xuong'}`}>
          {workshop ? 'Xem báo giá khách' : 'Xem phiếu cắt xưởng'}
        </Link>
        <Link className="btn ghost" to={`/cua-hang/bao-gia/${quote.id}`}>
          ← Quay lại
        </Link>
      </div>
      <div className="sheet">
        <div className="sheet-head">
          <div>
            <h2 className="shop-name">{shop.name}</h2>
            <div className="small">{[shop.address, shop.phone && 'ĐT/Zalo: ' + shop.phone].filter(Boolean).join(' · ')}</div>
          </div>
          <div className="right">
            <h1>{workshop ? 'PHIẾU CẮT – SẢN XUẤT' : 'BÁO GIÁ'}</h1>
            <div>
              Số: <b>{quote.code}</b> · Ngày {formatDate(quote.updatedAt)}
            </div>
          </div>
        </div>
        <div className="customer-box">
          <div>
            Khách hàng: <b>{quote.customer.name || '……………………'}</b>
          </div>
          <div>Điện thoại: {quote.customer.phone || '……………'}</div>
          <div>Địa chỉ: {quote.customer.address || '……………………………………'}</div>
          {quote.note && <div>Ghi chú: {quote.note}</div>}
        </div>

        {workshop ? (
          quote.items.map((it, i) => {
            const all = multiplyBody(it.design, it.qty)
            const bom = computeBom(all, settings)
            const unit = computeBom(it.design, settings)
            return (
              <div key={it.id} className="ws-item">
                <h3>
                  {i + 1}. {it.design.name} — SL: {it.qty} · {unit.dims.w}×{unit.dims.d}×{unit.dims.h}mm · {it.design.profile}
                </h3>
                <div className="sheet-grid">
                  <div className="drawing">
                    <IsoSvg design={it.design} height={240} labels={new Map(bom.cutGroups.map((g) => [g.length, g.label]))} />
                    <div className="muted small center">Chữ đỏ: mã đoạn cắt</div>
                  </div>
                  <div>
                    <h4>Danh sách cắt (tổng cho {it.qty} sản phẩm)</h4>
                    <CutList bom={bom} />
                  </div>
                </div>
                <Warnings bom={unit} />
                <h4>Vật tư xuất kho</h4>
                <BomTable bom={bom} showPrice={false} />
                <h4>Sơ đồ cắt ({bom.cutPlan.stocks.length} cây)</h4>
                <CutPlanView plan={bom.cutPlan} />
              </div>
            )
          })
        ) : (
          <>
            <table className="table quote-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Sản phẩm</th>
                  <th>Hình</th>
                  <th className="num">SL</th>
                  <th className="num">Đơn giá</th>
                  <th className="num">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {quote.items.map((it, i) => {
                  const bom = computeBom(it.design, settings)
                  const line = totals.lines[i]
                  return (
                    <tr key={it.id}>
                      <td>{i + 1}</td>
                      <td>
                        <b>{it.design.name}</b>
                        <div className="small">
                          Kích thước (R×S×C): {bom.dims.w}×{bom.dims.d}×{bom.dims.h}mm
                          <br />
                          Sắt {settings.profiles[it.design.profile].name} dày {settings.profiles[it.design.profile].thickness}mm
                          {it.design.panels.length > 0 && <>, {it.design.panels.length} mặt kệ</>}
                          {it.design.rods.length > 0 && <>, {it.design.rods.length} ống treo</>}
                        </div>
                      </td>
                      <td style={{ width: 110 }}>
                        <IsoSvg design={it.design} height={80} />
                      </td>
                      <td className="num">{it.qty}</td>
                      <td className="num nowrap">{formatVnd(line.unitPrice)}</td>
                      <td className="num nowrap">{formatVnd(line.total)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <dl className="sum print-sum">
              <dt>Tiền hàng</dt>
              <dd>{formatVnd(totals.itemsTotal)}</dd>
              {quote.assemblyFee > 0 && (
                <>
                  <dt>Công lắp đặt</dt>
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
              <dt className="grand">TỔNG CỘNG</dt>
              <dd className="grand">{formatVnd(totals.total)}</dd>
            </dl>
            {shop.quoteNote && <p className="small">{shop.quoteNote}</p>}
            <div className="signs">
              <div>
                <b>Khách hàng</b>
                <div className="muted small">(ký, ghi rõ họ tên)</div>
              </div>
              <div>
                <b>{shop.name}</b>
                <div className="muted small">(ký, ghi rõ họ tên)</div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
