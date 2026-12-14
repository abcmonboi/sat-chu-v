import { axisLabel } from '../lib/geometry'
import type { BomResult } from '../lib/bom'
import type { DesignBody, Settings } from '../lib/types'
import { formatNum, formatVnd } from '../lib/util'
import CutPlanView, { colorClass } from './CutPlanView'

export function DimsLine({ bom, design, settings }: { bom: BomResult; design: DesignBody; settings: Settings }) {
  const spec = settings.profiles[design.profile]
  return (
    <div className="dims-line">
      <span>
        <b>{formatNum(bom.dims.w)}</b> × <b>{formatNum(bom.dims.d)}</b> × <b>{formatNum(bom.dims.h)}</b> mm
      </span>
      <span className="muted">(rộng × sâu × cao)</span>
      <span className="tag">{spec.name}</span>
      {bom.loadRef !== null && <span className="tag green">~{bom.loadRef} kg/tầng*</span>}
    </div>
  )
}

export function Warnings({ bom }: { bom: BomResult }) {
  if (!bom.warnings.length) return null
  return (
    <div className="warnings">
      {bom.warnings.map((w, i) => (
        <div key={i}>⚠ {w}</div>
      ))}
    </div>
  )
}

export function BomTable({ bom, showPrice = true }: { bom: BomResult; showPrice?: boolean }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Vật tư</th>
          <th className="num">SL</th>
          {showPrice && <th className="num">Đơn giá</th>}
          {showPrice && <th className="num">Thành tiền</th>}
        </tr>
      </thead>
      <tbody>
        {bom.lines.map((l) => (
          <tr key={l.key}>
            <td>
              {l.name}
              {l.note && <div className="muted small">{l.note}</div>}
            </td>
            <td className="num nowrap">
              {formatNum(l.qty, 1)} {l.unit}
            </td>
            {showPrice && <td className="num nowrap">{formatVnd(l.unitPrice)}</td>}
            {showPrice && <td className="num nowrap">{formatVnd(l.total)}</td>}
          </tr>
        ))}
      </tbody>
      {showPrice && (
        <tfoot>
          <tr>
            <td colSpan={3}>Tổng vật tư (tham khảo)</td>
            <td className="num nowrap">{formatVnd(bom.total)}</td>
          </tr>
        </tfoot>
      )}
    </table>
  )
}

export function CutList({ bom }: { bom: BomResult }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Mã</th>
          <th className="num">Dài (mm)</th>
          <th className="num">SL</th>
          <th>Vị trí</th>
        </tr>
      </thead>
      <tbody>
        {bom.cutGroups.map((g) => (
          <tr key={g.label}>
            <td>
              <span className={`piece-tag ${colorClass(g.label)}`}>{g.label}</span>
            </td>
            <td className="num">{formatNum(g.length)}</td>
            <td className="num">{g.count}</td>
            <td className="small">{g.axes.map(axisLabel).join(', ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Bảng tổng hợp: kích thước, cảnh báo, vật tư, danh sách cắt, sơ đồ cắt */
export default function BomPanel({ bom, design, settings }: { bom: BomResult; design: DesignBody; settings: Settings }) {
  return (
    <div className="bom-panel">
      <DimsLine bom={bom} design={design} settings={settings} />
      <div className="total-box">
        <span>Chi phí vật tư ước tính</span>
        <strong>{formatVnd(bom.total)}</strong>
      </div>
      <Warnings bom={bom} />
      <h4>Vật tư</h4>
      <BomTable bom={bom} />
      <h4>Danh sách cắt</h4>
      <CutList bom={bom} />
      <h4>
        Sơ đồ cắt ({bom.cutPlan.stocks.length} cây · hiệu suất {formatNum(bom.cutPlan.efficiency * 100, 1)}%)
      </h4>
      <CutPlanView plan={bom.cutPlan} />
      <p className="muted small">
        * Tải trọng và giá chỉ mang tính tham khảo, phụ thuộc độ dày sắt, cách lắp và nhà cung cấp. Chỉnh giá tại trang
        “Vật liệu &amp; giá”.
      </p>
    </div>
  )
}
