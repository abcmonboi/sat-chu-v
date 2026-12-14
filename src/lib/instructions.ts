import type { BomResult } from './bom'
import { levelHeights } from './geometry'
import type { DesignBody } from './types'
import { formatNum } from './util'

/** Hướng dẫn lắp ráp tổng quát sinh từ thiết kế */
export function assemblySteps(d: DesignBody, bom: BomResult): string[] {
  const steps: string[] = []
  const groups = bom.cutGroups.map((g) => `${g.label}: ${g.count} đoạn × ${formatNum(g.length)}mm`).join('; ')
  steps.push(`Chuẩn bị vật tư theo bảng. Kiểm tra đủ ${bom.cutPlan.stocks.length} cây sắt ${d.profile} và ${bom.bolts} bộ ốc.`)
  steps.push(
    `Cắt sắt theo sơ đồ cắt (${groups}). Dùng bút đánh dấu mã A, B, C… lên từng đoạn. Mài bavia đầu cắt, sơn dặm nếu cần.`,
  )
  const posts = d.bars.filter((b) => b.axis === 'y')
  const hs = levelHeights(d)
  if (posts.length) {
    steps.push(
      `Đặt các cột đứng nằm xuống sàn, đánh dấu các cao độ thanh ngang: ${hs.map((h) => formatNum(h)).join(', ')}mm (tính từ chân cột). Chọn lỗ gần nhất với vạch.`,
    )
    steps.push(
      'Lắp 2 khung bên: bắt các thanh ngang theo chiều sâu vào 2 cột ở mỗi bên, siết ốc tay (chưa siết chặt).',
    )
    steps.push('Dựng 2 khung bên lên, nối với nhau bằng các thanh ngang theo chiều rộng ở mỗi tầng.')
  } else {
    steps.push('Lắp các thanh theo bản vẽ, bắt ốc tại các điểm giao nhau.')
  }
  if (bom.analysis.corners) steps.push(`Bắt ${bom.analysis.corners} ke góc tại các góc trên/dưới để khung cứng, không bị xô.`)
  steps.push('Kiểm tra vuông góc: đo 2 đường chéo mỗi mặt phải bằng nhau, chỉnh rồi siết chặt toàn bộ ốc.')
  if (d.panels.length) steps.push(`Đặt ${d.panels.length} tấm mâm/ván lên các tầng, bắt ốc cố định 4 góc.`)
  if (d.rods.length) steps.push(`Lắp ${d.rods.length} ống treo inox vào bát đỡ, bắt bát vào thanh ngang.`)
  if (d.feet === 'chan-nhua') steps.push('Đóng chân nhựa vào đầu dưới các cột.')
  if (d.feet === 'banh-xe') steps.push('Bắt bánh xe vào chân cột (nên dùng bánh xe có khoá).')
  if (bom.warnings.some((w) => w.includes('tường'))) steps.push('Bắt vít cố định kệ vào tường để chống đổ.')
  return steps
}
