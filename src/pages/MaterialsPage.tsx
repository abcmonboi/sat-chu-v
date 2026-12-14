import { useRef } from 'react'
import { Field, NumField } from '../components/Fields'
import type { Prices, ProfileId, ProfileSpec, Settings } from '../lib/types'
import { useDesigns } from '../store/designs'
import { useQuotes } from '../store/quotes'
import { useSettings } from '../store/settings'
import { toast } from '../store/toast'

const PRICE_FIELDS: { key: keyof Prices; label: string; unit: string }[] = [
  { key: 'bolt', label: 'Bộ ốc vít M8', unit: 'đ/bộ' },
  { key: 'corner', label: 'Ke góc', unit: 'đ/cái' },
  { key: 'splice', label: 'Bản nối thanh', unit: 'đ/cái' },
  { key: 'mamTonPerM2', label: 'Mâm tôn', unit: 'đ/m²' },
  { key: 'vanGoPerM2', label: 'Ván gỗ', unit: 'đ/m²' },
  { key: 'chanNhua', label: 'Chân nhựa', unit: 'đ/cái' },
  { key: 'banhXe', label: 'Bánh xe', unit: 'đ/cái' },
  { key: 'rodPerM', label: 'Ống inox treo', unit: 'đ/m' },
  { key: 'rodBracket', label: 'Bát đỡ ống', unit: 'đ/cái' },
  { key: 'cutFee', label: 'Công cắt', unit: 'đ/vết' },
]

const PROFILE_FIELDS: { key: keyof ProfileSpec; label: string; unit: string; step?: number }[] = [
  { key: 'pricePerBar', label: 'Giá / cây', unit: 'đ', step: 1000 },
  { key: 'stockLength', label: 'Dài cây', unit: 'mm', step: 100 },
  { key: 'thickness', label: 'Dày', unit: 'mm', step: 0.1 },
  { key: 'flange', label: 'Cánh', unit: 'mm' },
  { key: 'holePitch', label: 'Bước lỗ', unit: 'mm' },
  { key: 'maxSpan', label: 'Nhịp tối đa', unit: 'mm', step: 50 },
  { key: 'loadPerLevel', label: 'Tải / tầng', unit: 'kg', step: 10 },
]

export default function MaterialsPage() {
  const { settings, update, reset } = useSettings()
  const fileRef = useRef<HTMLInputElement>(null)
  const set = (fn: (s: Settings) => Settings) => update(fn)

  const exportData = () => {
    const data = {
      app: 'sat-v-studio',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      designs: useDesigns.getState().designs,
      quotes: useQuotes.getState().quotes,
      quoteCounter: useQuotes.getState().counter,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `sat-v-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importData = async (file: File) => {
    try {
      const data = JSON.parse(await file.text())
      if (data.app !== 'sat-v-studio') throw new Error('sai định dạng')
      if (!confirm('Khôi phục sẽ GHI ĐÈ toàn bộ dữ liệu hiện tại. Tiếp tục?')) return
      if (data.settings) useSettings.setState({ settings: data.settings })
      if (Array.isArray(data.designs)) useDesigns.setState({ designs: data.designs })
      if (Array.isArray(data.quotes)) useQuotes.setState({ quotes: data.quotes, counter: data.quoteCounter ?? data.quotes.length })
      toast('Đã khôi phục dữ liệu')
    } catch (e) {
      alert('Không đọc được file sao lưu: ' + (e as Error).message)
    }
  }

  return (
    <div className="page narrow">
      <div className="page-head">
        <div>
          <h1>Vật liệu &amp; giá</h1>
          <p className="muted">
            Thông số và giá dùng để tính vật tư cho cả khu DIY và Cửa hàng. Giá mặc định chỉ là tham khảo — cửa hàng hãy
            nhập giá thực tế.
          </p>
        </div>
        <button className="btn danger sm" onClick={() => confirm('Đưa toàn bộ thông số & giá về mặc định?') && reset()}>
          ↺ Về mặc định
        </button>
      </div>

      <section className="panel">
        <h3>Sắt V lỗ</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Loại</th>
                {PROFILE_FIELDS.map((f) => (
                  <th key={f.key}>
                    {f.label} <span className="muted">({f.unit})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(settings.profiles) as ProfileId[]).map((id) => (
                <tr key={id}>
                  <td>
                    <b>{settings.profiles[id].name}</b>
                  </td>
                  {PROFILE_FIELDS.map((f) => (
                    <td key={f.key}>
                      <NumField
                        className="compact"
                        value={settings.profiles[id][f.key] as number}
                        min={0}
                        step={f.step ?? 1}
                        onChange={(v) =>
                          set((s) => ({
                            ...s,
                            profiles: { ...s.profiles, [id]: { ...s.profiles[id], [f.key]: v } },
                          }))
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h3>Phụ kiện &amp; công</h3>
        <div className="grid3">
          {PRICE_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              <NumField
                value={settings.prices[f.key]}
                min={0}
                step={500}
                unit={f.unit}
                onChange={(v) => set((s) => ({ ...s, prices: { ...s.prices, [f.key]: v } }))}
              />
            </Field>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>Quy tắc tính</h3>
        <div className="grid3">
          <Field label="Hao hụt mỗi vết cắt" help="Bề dày lưỡi cắt">
            <NumField value={settings.kerf} min={0} max={10} unit="mm" onChange={(v) => set((s) => ({ ...s, kerf: v }))} />
          </Field>
          <Field label="Số ốc mỗi mối nối">
            <NumField
              value={settings.boltsPerJoint}
              min={1}
              max={4}
              onChange={(v) => set((s) => ({ ...s, boltsPerJoint: Math.round(v) }))}
            />
          </Field>
          <Field label="Số ốc mỗi mâm/ván">
            <NumField
              value={settings.boltsPerPanel}
              min={0}
              max={8}
              onChange={(v) => set((s) => ({ ...s, boltsPerPanel: Math.round(v) }))}
            />
          </Field>
        </div>
      </section>

      <section className="panel">
        <h3>Sao lưu dữ liệu</h3>
        <p className="muted small">
          Dữ liệu (thiết kế, báo giá, bảng giá) được lưu trong trình duyệt này. Hãy sao lưu định kỳ hoặc khi đổi máy.
        </p>
        <div className="row">
          <button className="btn" onClick={exportData}>
            ⬇ Tải file sao lưu
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            ⬆ Khôi phục từ file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importData(f)
              e.target.value = ''
            }}
          />
        </div>
      </section>
    </div>
  )
}
