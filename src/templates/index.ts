import type { DesignBody, FeetKind, PanelKind, ParamValue, ProfileId, Settings } from '../lib/types'
import { Builder } from './builder'

export type Params = Record<string, ParamValue>

export interface ParamDef {
  key: string
  label: string
  type: 'number' | 'int' | 'bool' | 'select'
  min?: number
  max?: number
  step?: number
  unit?: string
  options?: { value: string; label: string }[]
  help?: string
}

export type Category = 'ke' | 'bep' | 'quan-ao' | 'khac'

export const CATEGORY_LABEL: Record<Category, string> = {
  ke: 'Kệ đa năng',
  bep: 'Bếp & nhà tắm',
  'quan-ao': 'Quần áo',
  khac: 'Bàn & đồ khác',
}

export interface TemplateDef {
  id: string
  name: string
  category: Category
  description: string
  params: ParamDef[]
  defaults: Params
  build: (p: Params, s: Settings) => DesignBody
}

// ---------- Tham số dùng chung ----------
const P_PROFILE: ParamDef = {
  key: 'profile',
  label: 'Loại sắt',
  type: 'select',
  options: [
    { value: 'V3', label: 'V3 – 30×30 (nhẹ)' },
    { value: 'V4', label: 'V4 – 40×40 (phổ biến)' },
    { value: 'V5', label: 'V5 – 50×50 (tải nặng)' },
  ],
}
const P_SHELF: ParamDef = {
  key: 'shelf',
  label: 'Mặt kệ',
  type: 'select',
  options: [
    { value: 'mam-ton', label: 'Mâm tôn' },
    { value: 'van-go', label: 'Ván gỗ' },
    { value: 'none', label: 'Không (chỉ khung)' },
  ],
}
const P_FEET: ParamDef = {
  key: 'feet',
  label: 'Chân',
  type: 'select',
  options: [
    { value: 'chan-nhua', label: 'Chân nhựa' },
    { value: 'banh-xe', label: 'Bánh xe' },
    { value: 'none', label: 'Không' },
  ],
}
const dim = (key: string, label: string, min: number, max: number, step = 10): ParamDef => ({
  key,
  label,
  type: 'number',
  min,
  max,
  step,
  unit: 'mm',
})
const P_W = dim('width', 'Chiều rộng', 300, 3000)
const P_D = dim('depth', 'Chiều sâu', 200, 1000)
const P_H = (max = 3000) => dim('height', 'Chiều cao', 300, max)

const num = (p: Params, k: string) => Number(p[k])
const str = <T extends string>(p: Params, k: string) => String(p[k]) as T

function makeBuilder(p: Params, s: Settings) {
  const profile = str<ProfileId>(p, 'profile')
  return new Builder(profile, str<FeetKind>(p, 'feet'), s.profiles[profile]?.holePitch ?? 50)
}

/** Khối kệ cơ bản: 4 cột (+ cột giữa), N tầng, mỗi khoang một tấm mặt. */
function shelfUnit(
  b: Builder,
  o: { w: number; d: number; h: number; levels: number; bottom: number; mid: number; panel: PanelKind | 'none' },
) {
  const h = b.h(o.h)
  b.posts(0, 0, o.w, o.d, h)
  const mids = Builder.midPositions(o.w, o.mid)
  for (const mx of mids) {
    b.post(mx, 0, h)
    b.post(mx, o.d, h)
  }
  const xs = [0, ...mids, o.w]
  for (const y of b.levels(o.levels, o.bottom, h)) {
    b.level(y, 0, 0, o.w, o.d, { midX: mids })
    if (o.panel !== 'none')
      for (let i = 0; i < xs.length - 1; i++) b.panel(o.panel, xs[i], y, 0, xs[i + 1] - xs[i], o.d)
  }
}

const SHELF_PARAMS: ParamDef[] = [
  P_W,
  P_D,
  P_H(),
  { key: 'levels', label: 'Số tầng', type: 'int', min: 1, max: 10 },
  { ...dim('bottom', 'Tầng dưới cách sàn', 0, 600), help: 'Khoảng hở dưới tầng thấp nhất' },
  {
    key: 'mid',
    label: 'Số cột giữa',
    type: 'int',
    min: 0,
    max: 3,
    help: 'Thêm cột giữa khi kệ rộng hoặc chở nặng',
  },
  P_PROFILE,
  P_SHELF,
  P_FEET,
]

function shelfTemplate(
  id: string,
  name: string,
  category: Category,
  description: string,
  defaults: Partial<Params>,
): TemplateDef {
  return {
    id,
    name,
    category,
    description,
    params: SHELF_PARAMS,
    defaults: {
      width: 1000,
      depth: 400,
      height: 1500,
      levels: 3,
      bottom: 100,
      mid: 0,
      profile: 'V4',
      shelf: 'mam-ton',
      feet: 'chan-nhua',
      ...defaults,
    } as Params,
    build: (p, s) => {
      const b = makeBuilder(p, s)
      shelfUnit(b, {
        w: num(p, 'width'),
        d: num(p, 'depth'),
        h: num(p, 'height'),
        levels: num(p, 'levels'),
        bottom: num(p, 'bottom'),
        mid: num(p, 'mid'),
        panel: str(p, 'shelf'),
      })
      return b.done()
    },
  }
}

export const TEMPLATES: TemplateDef[] = [
  shelfTemplate('ke-3-tang', 'Kệ 3 tầng', 'ke', 'Kệ đa năng 3 tầng cao 1.5m, để đồ gia đình, kho nhỏ.', {
    levels: 3,
    height: 1500,
  }),
  shelfTemplate('ke-4-tang', 'Kệ 4 tầng', 'ke', 'Kệ 4 tầng cao 1.8m, cỡ phổ biến nhất cho nhà ở và cửa hàng.', {
    levels: 4,
    height: 1800,
  }),
  shelfTemplate('ke-5-tang', 'Kệ 5 tầng', 'ke', 'Kệ 5 tầng cao 2m, rộng 1.2m — tận dụng chiều cao.', {
    levels: 5,
    height: 2000,
    width: 1200,
    depth: 500,
  }),
  shelfTemplate('ke-kho', 'Kệ kho tải nặng', 'ke', 'Sắt V5, rộng 1.5m có cột giữa, chịu tải lớn cho kho hàng.', {
    levels: 4,
    height: 2000,
    width: 1500,
    depth: 600,
    mid: 1,
    profile: 'V5',
  }),
  shelfTemplate('ke-trung-bay', 'Kệ trưng bày cửa hàng', 'ke', 'Kệ 5 tầng nông 35cm để trưng bày hàng hoá.', {
    levels: 5,
    height: 1800,
    width: 1200,
    depth: 350,
  }),
  shelfTemplate('ke-sach', 'Kệ sách', 'ke', 'Sắt V3 nhẹ, mặt ván gỗ, 5 tầng vừa sách khổ lớn.', {
    levels: 5,
    height: 1800,
    width: 800,
    depth: 300,
    profile: 'V3',
    shelf: 'van-go',
  }),
  shelfTemplate('ke-tivi', 'Kệ tivi thấp', 'ke', 'Kệ 2 tầng dài 1.6m, mặt gỗ, có cột giữa.', {
    levels: 2,
    height: 600,
    width: 1600,
    depth: 400,
    mid: 1,
    shelf: 'van-go',
  }),
  shelfTemplate('ke-giay', 'Kệ giày dép', 'ke', 'Kệ 4 tầng thấp để giày dép ở cửa ra vào.', {
    levels: 4,
    height: 800,
    width: 800,
    depth: 300,
    bottom: 50,
    profile: 'V3',
  }),
  shelfTemplate('ke-bep', 'Kệ bếp / lò vi sóng', 'bep', 'Kệ 4 tầng để lò vi sóng, nồi cơm, gia vị.', {
    levels: 4,
    height: 1300,
    width: 600,
    depth: 400,
    profile: 'V3',
  }),
  shelfTemplate('ke-nha-tam', 'Kệ nhà tắm', 'bep', 'Kệ nhỏ 4 tầng, nên dùng sắt mạ kẽm chống gỉ.', {
    levels: 4,
    height: 1200,
    width: 400,
    depth: 300,
    profile: 'V3',
  }),
  {
    id: 'ke-may-giat',
    name: 'Kệ trên máy giặt',
    category: 'bep',
    description: 'Khung trùm máy giặt, các tầng phía trên khoảng trống để máy.',
    params: [
      P_W,
      P_D,
      P_H(),
      { ...dim('clearance', 'Khoảng trống để máy', 800, 1500), help: 'Cao độ tầng thấp nhất' },
      { key: 'levels', label: 'Số tầng phía trên', type: 'int', min: 1, max: 4 },
      P_PROFILE,
      P_SHELF,
      P_FEET,
    ],
    defaults: {
      width: 700,
      depth: 600,
      height: 2000,
      clearance: 1100,
      levels: 2,
      profile: 'V4',
      shelf: 'mam-ton',
      feet: 'chan-nhua',
    },
    build: (p, s) => {
      const b = makeBuilder(p, s)
      const [w, d] = [num(p, 'width'), num(p, 'depth')]
      const h = b.h(num(p, 'height'))
      b.posts(0, 0, w, d, h)
      // giằng chân: 2 bên và phía sau, chừa mặt trước để đẩy máy vào
      b.level(b.h(100), 0, 0, w, d, { sides: { front: false } })
      for (const y of b.levels(num(p, 'levels'), num(p, 'clearance'), h)) b.level(y, 0, 0, w, d, { panel: str(p, 'shelf') })
      return b.done()
    },
  },
  {
    id: 'tu-treo-quan-ao',
    name: 'Tủ treo quần áo',
    category: 'quan-ao',
    description: 'Khung tủ có ống treo, tầng nóc để chăn màn, tầng đáy để giày.',
    params: [
      P_W,
      P_D,
      P_H(),
      { ...dim('rodDrop', 'Ống treo cách nóc', 150, 600), help: 'Khoảng cách từ nóc xuống ống treo' },
      { key: 'bottomShelf', label: 'Có tầng đáy', type: 'bool' },
      P_PROFILE,
      P_SHELF,
      P_FEET,
    ],
    defaults: {
      width: 1200,
      depth: 500,
      height: 1800,
      rodDrop: 250,
      bottomShelf: true,
      profile: 'V4',
      shelf: 'mam-ton',
      feet: 'chan-nhua',
    },
    build: (p, s) => {
      const b = makeBuilder(p, s)
      const [w, d] = [num(p, 'width'), num(p, 'depth')]
      const h = b.h(num(p, 'height'))
      const panel = str<PanelKind | 'none'>(p, 'shelf')
      b.posts(0, 0, w, d, h)
      b.level(h, 0, 0, w, d, { panel })
      const rodY = b.h(h - num(p, 'rodDrop'))
      b.level(rodY, 0, 0, w, d, { sides: { front: false } })
      b.rod('x', 0, rodY - 30, d / 2, w)
      b.level(b.h(100), 0, 0, w, d, { panel: p.bottomShelf ? panel : 'none' })
      return b.done()
    },
  },
  {
    id: 'gia-treo-quan-ao',
    name: 'Giá treo quần áo',
    category: 'quan-ao',
    description: 'Giá treo mở, có bánh xe di chuyển, tầng dưới để giày/hộp.',
    params: [
      P_W,
      P_D,
      P_H(),
      { key: 'shoeShelf', label: 'Tầng dưới có mặt kệ', type: 'bool' },
      P_PROFILE,
      P_SHELF,
      P_FEET,
    ],
    defaults: {
      width: 1200,
      depth: 450,
      height: 1600,
      shoeShelf: true,
      profile: 'V4',
      shelf: 'mam-ton',
      feet: 'banh-xe',
    },
    build: (p, s) => {
      const b = makeBuilder(p, s)
      const [w, d] = [num(p, 'width'), num(p, 'depth')]
      const h = b.h(num(p, 'height'))
      b.posts(0, 0, w, d, h)
      b.level(h, 0, 0, w, d, { sides: { front: false } })
      b.rod('x', 0, h - 30, d / 2, w)
      b.level(b.h(150), 0, 0, w, d, { panel: p.shoeShelf ? str(p, 'shelf') : 'none' })
      return b.done()
    },
  },
  {
    id: 'gia-phoi-quan-ao',
    name: 'Giàn phơi quần áo',
    category: 'quan-ao',
    description: 'Khung đứng với nhiều ống phơi song song, dùng ban công/sân thượng.',
    params: [
      P_W,
      P_D,
      P_H(),
      { key: 'rails', label: 'Số ống phơi', type: 'int', min: 1, max: 10 },
      P_PROFILE,
      P_FEET,
    ],
    defaults: { width: 1500, depth: 600, height: 1500, rails: 4, profile: 'V4', feet: 'chan-nhua' },
    build: (p, s) => {
      const b = makeBuilder(p, s)
      const [w, d] = [num(p, 'width'), num(p, 'depth')]
      const h = b.h(num(p, 'height'))
      b.posts(0, 0, w, d, h)
      b.level(h, 0, 0, w, d)
      b.level(b.h(100), 0, 0, w, d)
      const n = num(p, 'rails')
      for (let i = 0; i < n; i++) b.rod('x', 0, h + 15, Math.round((d * (i + 1)) / (n + 1)), w)
      return b.done()
    },
  },
  {
    id: 'ban-lam-viec',
    name: 'Bàn làm việc / bàn thao tác',
    category: 'khac',
    description: 'Bàn khung sắt V mặt gỗ, có giằng chân, tuỳ chọn tầng dưới.',
    params: [
      P_W,
      P_D,
      dim('height', 'Chiều cao', 500, 1100),
      { key: 'bottomShelf', label: 'Có tầng dưới', type: 'bool' },
      P_PROFILE,
      P_SHELF,
      P_FEET,
    ],
    defaults: {
      width: 1200,
      depth: 600,
      height: 750,
      bottomShelf: false,
      profile: 'V4',
      shelf: 'van-go',
      feet: 'chan-nhua',
    },
    build: (p, s) => {
      const b = makeBuilder(p, s)
      const [w, d] = [num(p, 'width'), num(p, 'depth')]
      const h = b.h(num(p, 'height'))
      const panel = str<PanelKind | 'none'>(p, 'shelf')
      b.posts(0, 0, w, d, h)
      b.level(h, 0, 0, w, d, { panel: panel === 'none' ? 'van-go' : panel })
      b.level(b.h(150), 0, 0, w, d, { panel: p.bottomShelf ? panel : 'none' })
      return b.done()
    },
  },
  shelfTemplate('ke-be-ca', 'Chân bể cá', 'khac', 'Khung V5 thấp, có cột giữa, chịu tải nặng của bể nước.', {
    levels: 2,
    height: 800,
    width: 1200,
    depth: 500,
    mid: 1,
    profile: 'V5',
    shelf: 'van-go',
  }),
  {
    id: 'ke-chau-cay',
    name: 'Kệ bậc thang để chậu cây',
    category: 'khac',
    description: 'Kệ dạng bậc thang, bậc sau cao hơn bậc trước để cây đủ nắng.',
    params: [
      P_W,
      { key: 'steps', label: 'Số bậc', type: 'int', min: 2, max: 6 },
      dim('stepDepth', 'Chiều sâu mỗi bậc', 150, 500),
      dim('stepRise', 'Chiều cao mỗi bậc', 150, 600),
      P_PROFILE,
      P_SHELF,
      P_FEET,
    ],
    defaults: {
      width: 1000,
      steps: 3,
      stepDepth: 300,
      stepRise: 300,
      profile: 'V4',
      shelf: 'mam-ton',
      feet: 'chan-nhua',
    },
    build: (p, s) => {
      const b = makeBuilder(p, s)
      const w = num(p, 'width')
      const n = num(p, 'steps')
      const sd = num(p, 'stepDepth')
      const rise = b.h(num(p, 'stepRise'))
      const panel = str<PanelKind | 'none'>(p, 'shelf')
      const depth = n * sd
      for (let j = 0; j <= n; j++) {
        const hj = Math.min(j + 1, n) * rise
        b.post(0, j * sd, hj)
        b.post(w, j * sd, hj)
      }
      for (let k = 0; k < n; k++) b.level((k + 1) * rise, 0, k * sd, w, sd, { panel })
      // giằng chân
      b.level(b.h(100), 0, 0, w, depth)
      return b.done()
    },
  },
]

export function getTemplate(id: string | undefined): TemplateDef | undefined {
  return TEMPLATES.find((t) => t.id === id)
}

/** Ràng buộc tham số trong khoảng hợp lệ */
export function sanitizeParams(t: TemplateDef, p: Params): Params {
  const out: Params = { ...t.defaults }
  for (const def of t.params) {
    const v = p[def.key]
    if (v === undefined) continue
    if (def.type === 'number' || def.type === 'int') {
      let n = Number(v)
      if (!Number.isFinite(n)) continue
      if (def.type === 'int') n = Math.round(n)
      if (def.min !== undefined) n = Math.max(def.min, n)
      if (def.max !== undefined) n = Math.min(def.max, n)
      out[def.key] = n
    } else if (def.type === 'bool') out[def.key] = Boolean(v)
    else if (def.options?.some((o) => o.value === v)) out[def.key] = v
  }
  return out
}
