import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import FreeEditorView from '../../components/FreeEditorView'
import { emptyDesign } from '../../lib/design'
import type { Design } from '../../lib/types'
import { useDesigns } from '../../store/designs'
import DesignActions from './DesignActions'

export default function FreePage() {
  const [sp] = useSearchParams()
  const loc = useLocation()
  // mở thiết kế khác → dựng lại trình soạn
  return <FreeEditorPage key={sp.get('id') ?? loc.key} />
}

function FreeEditorPage() {
  const [sp] = useSearchParams()
  const loc = useLocation()
  const id = sp.get('id')
  const saved = useDesigns((s) => s.designs.find((d) => d.id === id))
  // chỉ lấy thiết kế ban đầu một lần; các lần lưu sau không làm reset trình soạn
  const [initial] = useState<Design>(
    () => saved ?? (loc.state as { design?: Design } | null)?.design ?? emptyDesign(),
  )
  return <FreeEditorView initial={initial} actions={(design) => <DesignActions design={design} />} />
}
