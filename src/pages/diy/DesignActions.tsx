import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShareDialog } from '../../components/Modal'
import { detachTemplate } from '../../lib/design'
import { encodeShare } from '../../lib/share'
import type { Design } from '../../lib/types'
import { useDesigns } from '../../store/designs'
import { toast } from '../../store/toast'
import { uid } from '../../lib/util'

/** Các nút thao tác dùng chung cho trang DIY (mẫu & tự do) */
export default function DesignActions({ design, allowFree }: { design: Design; allowFree?: boolean }) {
  const nav = useNavigate()
  const save = useDesigns((s) => s.save)
  const [sharing, setSharing] = useState(false)

  const onSave = () => {
    save(design)
    toast('Đã lưu vào “Thiết kế của tôi”')
    const path = design.templateId ? `/diy/mau/${design.templateId}` : '/diy/tu-do'
    nav(`${path}?id=${design.id}`, { replace: true })
  }

  const onPrint = () => {
    const url = `${window.location.href.split('#')[0]}#/in?d=${encodeShare({ v: 1, design })}`
    window.open(url, '_blank')
  }

  return (
    <>
      {allowFree && (
        <button
          className="btn sm"
          title="Chuyển sang chế độ tự do để thêm/bớt từng thanh"
          onClick={() => nav('/diy/tu-do', { state: { design: { ...detachTemplate(design), id: uid('d'), name: design.name + ' (tự do)' } } })}
        >
          ✏️ Sửa tự do
        </button>
      )}
      <button className="btn sm" onClick={onPrint}>
        🖨 In / PDF
      </button>
      <button className="btn sm" onClick={() => setSharing(true)}>
        🔗 Chia sẻ / Đặt làm
      </button>
      <button className="btn sm primary" onClick={onSave}>
        💾 Lưu
      </button>
      {sharing && <ShareDialog design={design} onClose={() => setSharing(false)} />}
    </>
  )
}
