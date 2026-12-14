import { lazy, Suspense, type ComponentProps } from 'react'

const Viewer3D = lazy(() => import('./Viewer3D'))

/** Tải thư viện 3D khi cần để trang chủ/danh sách mẫu mở nhanh */
export default function Viewer(props: ComponentProps<typeof Viewer3D>) {
  return (
    <Suspense fallback={<div className="viewer viewer-loading">Đang tải khung 3D…</div>}>
      <Viewer3D {...props} />
    </Suspense>
  )
}
