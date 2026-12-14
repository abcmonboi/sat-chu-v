# Sắt V Studio

Web app thiết kế đồ dùng bằng **sắt V lỗ** (thép góc đột lỗ V3/V4/V5): xem mô hình 3D, tự tính vật tư, tối ưu sơ đồ cắt cây 3m, ước tính chi phí và lập báo giá cho cửa hàng.

## Tính năng

### Khu “Tự làm (DIY)” — `/#/diy`
- **17 mẫu có sẵn** với thông số chỉnh được: kệ 3/4/5 tầng, kệ kho tải nặng, kệ trưng bày, kệ sách, kệ tivi, kệ giày, kệ bếp / lò vi sóng, kệ nhà tắm, kệ trên máy giặt, tủ treo quần áo, giá treo quần áo, giàn phơi, bàn làm việc, chân bể cá, kệ bậc thang để chậu cây.
- **Thiết kế tự do**: dựng nhanh khung hộp, thêm tầng, thêm từng cột/thanh/mâm/ống treo theo toạ độ, bám theo bước lỗ, hoàn tác/làm lại (Ctrl+Z / Ctrl+Y). Có thể chuyển một mẫu bất kỳ sang chế độ tự do để sửa tiếp.
- **Xem 3D** (xoay, phóng to, đổi màu sơn) với nhãn kích thước.
- **Bảng vật tư**: số cây sắt, ốc vít, ke góc, bản nối, mâm tôn / ván gỗ, ống treo, chân nhựa / bánh xe, công cắt.
- **Tối ưu cắt** (Best-Fit Decreasing, có tính hao hụt lưỡi cắt) kèm sơ đồ cắt trực quan.
- **Cảnh báo**: nhịp quá dài, thanh dài hơn cây, thanh chưa nối, kệ cao dễ đổ. Kèm tải trọng tham khảo.
- **In / xuất PDF**: bản vẽ có mã đoạn cắt, vật tư, sơ đồ cắt và hướng dẫn lắp ráp.
- **Chia sẻ bằng link** và **gửi cửa hàng đặt làm**: toàn bộ thiết kế cùng thông tin khách được nén vào link, gửi qua Zalo/Messenger.

### Khu “Cửa hàng” — `/#/cua-hang`
- Danh sách báo giá kèm tìm kiếm, lọc theo trạng thái (Mới → Đã gửi → Đã chốt → Đang làm → Hoàn thành / Huỷ), thống kê doanh số.
- Mở link khách gửi để **tạo báo giá ngay** từ thiết kế của khách, tự điền sẵn thông tin khách.
- Báo giá nhiều sản phẩm: thêm sản phẩm từ mẫu, thiết kế đã lưu, link khách gửi hoặc thiết kế tự do. Có số lượng, % lợi nhuận, công lắp đặt, vận chuyển, giảm giá. Giá vốn và lãi gộp chỉ cửa hàng thấy.
- **In báo giá cho khách** và **phiếu cắt cho xưởng**. Phiếu cắt tối ưu chung cho cả số lượng đặt.

### Vật liệu & giá — `/#/vat-lieu`
- Chỉnh thông số từng loại sắt (giá/cây, dài cây, độ dày, bước lỗ, nhịp khuyến nghị, tải tham khảo) và giá phụ kiện.
- Quy tắc tính: hao hụt vết cắt, số ốc mỗi mối nối, số ốc mỗi mâm.
- **Sao lưu / khôi phục** toàn bộ dữ liệu ra file JSON.

> Giá và thông số mặc định chỉ để tham khảo theo mặt bằng phổ biến. Hãy nhập giá thực tế của nhà cung cấp.

## Chạy dự án

Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm run dev        # chạy thử tại http://localhost:5173
npm test           # chạy unit test (cắt, vật tư, mối nối, mẫu, chia sẻ)
npm run build      # build ra thư mục dist/ (web tĩnh, deploy được ở bất kỳ đâu)
npm run preview    # xem bản build
```

Dữ liệu (thiết kế, báo giá, bảng giá) được lưu trong `localStorage` của trình duyệt, không cần server.

## Công nghệ

React 19 + TypeScript + Vite, three.js / @react-three/fiber / drei (3D), zustand (state + lưu localStorage), react-router (HashRouter), lz-string (nén link chia sẻ), Vitest.

## Cấu trúc

```
src/
  lib/          # lõi tính toán: types, geometry (mối nối, hình học thanh V), cutting (tối ưu cắt),
                # bom (vật tư & giá), quote, share (link), instructions (hướng dẫn lắp)
  templates/    # thư viện mẫu tham số + Builder dựng khung
  store/        # zustand: settings, designs, quotes, toast
  components/   # Viewer3D, IsoSvg, BomPanel, CutPlanView, ConfiguratorView, FreeEditorView...
  pages/        # Home, diy/*, shop/*, SharedPage, PrintDesignPage, MaterialsPage
```

### Quy ước mô hình
- Đơn vị: mm. Trục x là chiều rộng, y là chiều cao, z là chiều sâu.
- Mỗi thanh song song với một trục. Toạ độ là góc ngoài của thanh.
- Hai thanh giao nhau tạo thành một mối nối. Số ốc = (số thanh tại điểm − 1) × số ốc/mối.
- Ke góc được tính tại các điểm mà đầu cột gặp đầu thanh ngang.

## Hướng phát triển

- Backend (Supabase/Postgres) và đăng nhập cửa hàng để đồng bộ nhiều máy, nhận đơn trực tuyến.
- Kéo thả trực tiếp trong 3D, thanh chéo/giằng chéo.
- Tối ưu cắt chính xác hơn (ILP), tận dụng đoạn dư giữa các đơn.
- Hướng dẫn lắp từng bước dạng hình 3D.
