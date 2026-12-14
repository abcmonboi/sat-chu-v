import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BomTable, CutList, DimsLine, Warnings } from '../components/BomPanel'
import CutPlanView from '../components/CutPlanView'
import IsoSvg from '../components/IsoSvg'
import { computeBom } from '../lib/bom'
import { assemblySteps } from '../lib/instructions'
import { decodeShare } from '../lib/share'
import { formatDate } from '../lib/util'
import { useSettings } from '../store/settings'

/** Bản in cho người tự làm: bản vẽ, vật tư, sơ đồ cắt, hướng dẫn lắp */
export default function PrintDesignPage() {
  const [sp] = useSearchParams()
  const settings = useSettings((s) => s.settings)
  const payload = useMemo(() => decodeShare(sp.get('d') ?? ''), [sp])
  if (!payload)
    return (
      <div className="page">
        <h2>Không có dữ liệu để in</h2>
        <Link to="/diy">Về khu DIY</Link>
      </div>
    )
  const d = payload.design
  const bom = computeBom(d, settings)
  const steps = assemblySteps(d, bom)
  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <button className="btn primary" onClick={() => window.print()}>
          🖨 In / Lưu PDF
        </button>
        <span className="muted small">Chọn “Lưu dưới dạng PDF” trong hộp thoại in để xuất file PDF.</span>
      </div>
      <div className="sheet">
        <div className="sheet-head">
          <div>
            <h1>{d.name}</h1>
            <DimsLine bom={bom} design={d} settings={settings} />
          </div>
          <div className="muted small">Sắt V Studio · {formatDate(Date.now())}</div>
        </div>
        <div className="sheet-grid">
          <div className="drawing">
            <IsoSvg design={d} height={320} labels={new Map(bom.cutGroups.map((g) => [g.length, g.label]))} />
            <div className="muted small center">Chữ đỏ: mã đoạn cắt — xem danh sách cắt bên cạnh</div>
          </div>
          <div>
            <h3>Danh sách cắt</h3>
            <CutList bom={bom} />
          </div>
        </div>
        <Warnings bom={bom} />
        <h3>Vật tư &amp; chi phí ước tính</h3>
        <BomTable bom={bom} />
        <h3>Sơ đồ cắt cây {bom.cutPlan.stockLength / 1000}m</h3>
        <CutPlanView plan={bom.cutPlan} />
        <h3>Hướng dẫn lắp ráp</h3>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </div>
    </div>
  )
}
