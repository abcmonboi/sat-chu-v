import { Link } from 'react-router-dom'
import IsoSvg from '../components/IsoSvg'
import { designFromTemplate } from '../lib/design'
import { useSettings } from '../store/settings'
import { getTemplate } from '../templates'

export default function Home() {
  const settings = useSettings((s) => s.settings)
  const t = getTemplate('ke-5-tang')!
  const hero = designFromTemplate(t, t.defaults, settings)
  return (
    <div className="page home">
      <section className="hero">
        <div>
          <h1>Thiết kế đồ dùng bằng sắt V lỗ — xem 3D, tính vật tư, sơ đồ cắt</h1>
          <p className="lead">
            Chọn mẫu có sẵn (kệ 3–5 tầng, kệ bếp, tủ treo quần áo, giàn phơi…) hoặc tự thiết kế. Ứng dụng tự tính số cây
            sắt, ốc vít, ke góc, mâm tôn, tối ưu cách cắt cây 3m và ước tính chi phí.
          </p>
        </div>
        <IsoSvg design={hero} height={220} />
      </section>
      <section className="choice-grid">
        <Link to="/diy" className="choice-card">
          <div className="choice-icon">🛠️</div>
          <h2>Tôi muốn tự làm</h2>
          <p>Dành cho gia đình, người làm DIY: chọn mẫu, chỉnh kích thước, xem 3D, lấy danh sách vật tư và hướng dẫn lắp.</p>
          <span className="btn primary">Vào khu DIY →</span>
        </Link>
        <Link to="/cua-hang" className="choice-card">
          <div className="choice-icon">🏪</div>
          <h2>Tôi bán sắt V</h2>
          <p>Dành cho cửa hàng: lập báo giá nhanh, in phiếu cắt cho xưởng, quản lý đơn, nhận thiết kế khách gửi qua link.</p>
          <span className="btn primary">Vào khu Cửa hàng →</span>
        </Link>
      </section>
      <section className="features">
        <div>
          <b>17+ mẫu có sẵn</b>
          <span>Kệ đa năng, kệ kho, kệ bếp, tủ & giàn quần áo, bàn, kệ chậu cây…</span>
        </div>
        <div>
          <b>Tối ưu cắt cây 3m</b>
          <span>Xếp đoạn cắt để ít hao hụt nhất, in sơ đồ cắt.</span>
        </div>
        <div>
          <b>Thiết kế tự do</b>
          <span>Thêm từng thanh, bám bước lỗ, hoàn tác/làm lại.</span>
        </div>
        <div>
          <b>Chia sẻ bằng link</b>
          <span>Gửi thiết kế cho cửa hàng qua Zalo để nhận báo giá.</span>
        </div>
      </section>
    </div>
  )
}
