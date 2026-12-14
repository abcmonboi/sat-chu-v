import type { Settings } from './types'

// Thông số & giá tham khảo phổ biến tại Việt Nam — có thể chỉnh trong trang "Vật liệu & giá".
export const DEFAULT_SETTINGS: Settings = {
  profiles: {
    V3: {
      id: 'V3',
      name: 'V3 (30×30)',
      flange: 30,
      thickness: 1.8,
      stockLength: 3000,
      pricePerBar: 95000,
      holePitch: 50,
      maxSpan: 900,
      loadPerLevel: 60,
    },
    V4: {
      id: 'V4',
      name: 'V4 (40×40)',
      flange: 40,
      thickness: 2,
      stockLength: 3000,
      pricePerBar: 135000,
      holePitch: 50,
      maxSpan: 1200,
      loadPerLevel: 150,
    },
    V5: {
      id: 'V5',
      name: 'V5 (50×50)',
      flange: 50,
      thickness: 2.5,
      stockLength: 3000,
      pricePerBar: 210000,
      holePitch: 50,
      maxSpan: 1500,
      loadPerLevel: 250,
    },
  },
  prices: {
    bolt: 800,
    corner: 2500,
    splice: 5000,
    mamTonPerM2: 220000,
    vanGoPerM2: 260000,
    chanNhua: 2000,
    banhXe: 35000,
    rodPerM: 45000,
    rodBracket: 5000,
    cutFee: 2000,
  },
  kerf: 3,
  boltsPerJoint: 2,
  boltsPerPanel: 4,
  shop: {
    name: 'Cửa hàng Sắt V',
    phone: '',
    address: '',
    quoteNote: 'Báo giá có hiệu lực 7 ngày. Giá đã bao gồm cắt theo kích thước.',
    defaultMarkup: 20,
  },
}

export const PANEL_LABEL: Record<string, string> = {
  'mam-ton': 'Mâm tôn',
  'van-go': 'Ván gỗ',
  none: 'Không có mặt',
}

export const FEET_LABEL: Record<string, string> = {
  none: 'Không',
  'chan-nhua': 'Chân nhựa',
  'banh-xe': 'Bánh xe',
}
