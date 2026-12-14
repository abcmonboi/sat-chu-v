import type { CutPlan } from '../lib/cutting'

export function colorClass(label: string): string {
  return 'c' + (label.charCodeAt(0) % 8)
}

export default function CutPlanView({ plan }: { plan: CutPlan }) {
  return (
    <div className="cut-plan">
      {plan.stocks.map((s, i) => (
        <div className="stock" key={i}>
          <span className="stock-no">#{i + 1}</span>
          <div className="stock-bar">
            {s.pieces.map((p, j) => (
              <div
                key={j}
                className={`piece ${colorClass(p.label)}`}
                style={{ width: `${(p.length / plan.stockLength) * 100}%` }}
                title={`${p.label}: ${p.length}mm`}
              >
                {p.length / plan.stockLength > 0.12 ? `${p.label} ${p.length}` : p.label}
              </div>
            ))}
            {s.waste > 0 && (
              <div
                className="piece waste"
                style={{ width: `${(s.waste / plan.stockLength) * 100}%` }}
                title={`Dư ${s.waste}mm`}
              >
                {s.waste / plan.stockLength > 0.12 ? `dư ${s.waste}` : ''}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
