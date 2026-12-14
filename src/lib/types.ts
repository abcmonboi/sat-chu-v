// Đơn vị dùng trong toàn bộ app: milimét (mm), giá: VNĐ.
// Hệ trục: x = chiều rộng (trái → phải), y = chiều cao, z = chiều sâu (trước → sau).

export type Axis = 'x' | 'y' | 'z'
export type ProfileId = 'V3' | 'V4' | 'V5'
export type PanelKind = 'mam-ton' | 'van-go'
export type FeetKind = 'none' | 'chan-nhua' | 'banh-xe'

/** Một thanh sắt V, luôn song song với một trục. (x,y,z) là điểm đầu — góc ngoài của thanh. */
export interface Bar {
  id: string
  axis: Axis
  x: number
  y: number
  z: number
  length: number
}

/** Mặt kệ nằm ngang (mâm tôn / ván gỗ). (x,z) là góc nhỏ nhất, y là cao độ mặt trên thanh đỡ. */
export interface Panel {
  id: string
  kind: PanelKind
  x: number
  y: number
  z: number
  w: number
  d: number
}

/** Ống inox treo / phơi quần áo. */
export interface Rod {
  id: string
  axis: Axis
  x: number
  y: number
  z: number
  length: number
}

export type ParamValue = number | boolean | string

export interface DesignBody {
  profile: ProfileId
  feet: FeetKind
  bars: Bar[]
  panels: Panel[]
  rods: Rod[]
}

export interface Design extends DesignBody {
  id: string
  name: string
  templateId?: string
  params?: Record<string, ParamValue>
  createdAt: number
  updatedAt: number
}

export interface ProfileSpec {
  id: ProfileId
  name: string
  /** Bề rộng cánh (mm) */
  flange: number
  /** Độ dày (mm) */
  thickness: number
  /** Chiều dài cây (mm) */
  stockLength: number
  pricePerBar: number
  /** Bước lỗ (mm) */
  holePitch: number
  /** Nhịp khuyến nghị tối đa khi có tải (mm) */
  maxSpan: number
  /** Tải trọng tham khảo / tầng (kg) tại nhịp khuyến nghị */
  loadPerLevel: number
}

export interface Prices {
  bolt: number
  corner: number
  splice: number
  mamTonPerM2: number
  vanGoPerM2: number
  chanNhua: number
  banhXe: number
  rodPerM: number
  rodBracket: number
  cutFee: number
}

export interface ShopInfo {
  name: string
  phone: string
  address: string
  quoteNote: string
  defaultMarkup: number
}

export interface Settings {
  profiles: Record<ProfileId, ProfileSpec>
  prices: Prices
  /** Hao hụt mỗi vết cắt (mm) */
  kerf: number
  boltsPerJoint: number
  boltsPerPanel: number
  shop: ShopInfo
}

export type QuoteStatus = 'moi' | 'da-gui' | 'da-chot' | 'dang-lam' | 'hoan-thanh' | 'huy'

export interface QuoteItem {
  id: string
  design: Design
  qty: number
}

export interface Customer {
  name: string
  phone: string
  address: string
}

export interface Quote {
  id: string
  code: string
  customer: Customer
  items: QuoteItem[]
  /** % lợi nhuận cộng vào giá vật tư */
  markup: number
  assemblyFee: number
  shippingFee: number
  discount: number
  status: QuoteStatus
  note: string
  createdAt: number
  updatedAt: number
}
