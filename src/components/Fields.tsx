import { useEffect, useState, type ReactNode } from 'react'
import type { ParamDef, Params } from '../templates'

/** Ô nhập số: cho gõ tự do, chỉ áp dụng khi rời ô hoặc nhấn Enter */
export function NumField({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  className,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
  className?: string
}) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = () => {
    let n = Number(text.replace(',', '.'))
    if (!Number.isFinite(n)) return setText(String(value))
    if (min !== undefined) n = Math.max(min, n)
    if (max !== undefined) n = Math.min(max, n)
    setText(String(n))
    if (n !== value) onChange(n)
  }
  return (
    <span className={'num-field ' + (unit ? 'has-unit ' : '') + (className ?? '')}>
      <input
        type="number"
        value={text}
        step={step}
        min={min}
        max={max}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
      />
      {unit && <span className="unit">{unit}</span>}
    </span>
  )
}

export function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {help && <span className="field-help">{help}</span>}
    </label>
  )
}

export function ParamForm({
  defs,
  values,
  onChange,
}: {
  defs: ParamDef[]
  values: Params
  onChange: (key: string, v: number | boolean | string) => void
}) {
  return (
    <div className="param-form">
      {defs.map((d) => {
        const v = values[d.key]
        if (d.type === 'bool')
          return (
            <label key={d.key} className="check">
              <input type="checkbox" checked={Boolean(v)} onChange={(e) => onChange(d.key, e.target.checked)} />
              {d.label}
            </label>
          )
        if (d.type === 'select')
          return (
            <Field key={d.key} label={d.label} help={d.help}>
              <select value={String(v)} onChange={(e) => onChange(d.key, e.target.value)}>
                {d.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          )
        const n = Number(v)
        const step = d.step ?? 1
        return (
          <Field key={d.key} label={d.label} help={d.help}>
            <div className="slider-row">
              <input
                type="range"
                min={d.min}
                max={d.max}
                step={d.type === 'int' ? 1 : step}
                value={n}
                onChange={(e) => onChange(d.key, Number(e.target.value))}
              />
              <NumField value={n} min={d.min} max={d.max} step={step} unit={d.unit} onChange={(x) => onChange(d.key, x)} />
            </div>
          </Field>
        )
      })}
    </div>
  )
}
