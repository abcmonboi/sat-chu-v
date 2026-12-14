import { Link, useParams, useSearchParams } from 'react-router-dom'
import ConfiguratorView from '../../components/ConfiguratorView'
import { useDesigns } from '../../store/designs'
import { getTemplate } from '../../templates'
import DesignActions from './DesignActions'

export default function TemplatePage() {
  const { templateId } = useParams()
  const [sp] = useSearchParams()
  const id = sp.get('id')
  const saved = useDesigns((s) => s.designs.find((d) => d.id === id))
  const template = getTemplate(templateId)
  if (!template)
    return (
      <div className="page">
        <h2>Không tìm thấy mẫu</h2>
        <Link to="/diy">← Quay lại danh sách mẫu</Link>
      </div>
    )
  return (
    <ConfiguratorView
      key={template.id + (saved ? '' : id ?? '')}
      template={template}
      initial={saved}
      actions={(design) => <DesignActions design={design} allowFree />}
    />
  )
}
