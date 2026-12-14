import { HashRouter, NavLink, Route, Routes, Link, useLocation } from 'react-router-dom'
import { useToast } from './store/toast'
import Home from './pages/Home'
import DiyHome from './pages/diy/DiyHome'
import TemplatePage from './pages/diy/TemplatePage'
import FreePage from './pages/diy/FreePage'
import SharedPage from './pages/SharedPage'
import PrintDesignPage from './pages/PrintDesignPage'
import MaterialsPage from './pages/MaterialsPage'
import ShopHome from './pages/shop/ShopHome'
import QuoteEditor from './pages/shop/QuoteEditor'
import QuoteItemEditor from './pages/shop/QuoteItemEditor'
import QuotePrint from './pages/shop/QuotePrint'

function Shell() {
  const loc = useLocation()
  const msg = useToast((s) => s.msg)
  const printMode = loc.pathname.startsWith('/in') || loc.pathname.endsWith('/in')
  return (
    <>
      {!printMode && (
        <header className="topbar no-print">
          <Link to="/" className="brand">
            <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden>
              <rect width="32" height="32" rx="6" fill="#1f4e79" />
              <path d="M8 6v20h16" fill="none" stroke="#f5a524" strokeWidth="5" />
            </svg>
            Sắt V Studio
          </Link>
          <nav>
            <NavLink to="/diy">Tự làm (DIY)</NavLink>
            <NavLink to="/cua-hang">Cửa hàng</NavLink>
            <NavLink to="/vat-lieu">Vật liệu &amp; giá</NavLink>
          </nav>
        </header>
      )}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/diy" element={<DiyHome />} />
        <Route path="/diy/mau/:templateId" element={<TemplatePage />} />
        <Route path="/diy/tu-do" element={<FreePage />} />
        <Route path="/chia-se" element={<SharedPage />} />
        <Route path="/in" element={<PrintDesignPage />} />
        <Route path="/vat-lieu" element={<MaterialsPage />} />
        <Route path="/cua-hang" element={<ShopHome />} />
        <Route path="/cua-hang/bao-gia/:id" element={<QuoteEditor />} />
        <Route path="/cua-hang/bao-gia/:id/sp/:itemId" element={<QuoteItemEditor />} />
        <Route path="/cua-hang/bao-gia/:id/in" element={<QuotePrint />} />
        <Route
          path="*"
          element={
            <div className="page">
              <h2>Không tìm thấy trang</h2>
              <Link to="/">Về trang chủ</Link>
            </div>
          }
        />
      </Routes>
      {msg && <div className="toast no-print">{msg}</div>}
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
