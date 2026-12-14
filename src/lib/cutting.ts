export interface Piece {
  length: number
  label: string
}

export interface StockBar {
  pieces: Piece[]
  used: number
  waste: number
}

export interface CutPlan {
  stockLength: number
  stocks: StockBar[]
  /** Số vết cắt */
  cuts: number
  /** Số bản nối cần dùng cho thanh dài hơn cây */
  splices: number
  totalWaste: number
  efficiency: number
}

/**
 * Xếp các đoạn cần cắt vào cây sắt nguyên (bài toán cắt vật liệu 1 chiều)
 * bằng heuristic Best-Fit Decreasing. Thanh dài hơn cây được chia nhỏ và nối bằng bản nối.
 */
export function planCuts(pieces: Piece[], stockLength: number, kerf: number): CutPlan {
  const parts: Piece[] = []
  let splices = 0
  for (const p of pieces) {
    let remaining = Math.round(p.length)
    if (remaining <= 0) continue
    let n = 0
    while (remaining > stockLength) {
      parts.push({ length: stockLength, label: p.label })
      remaining -= stockLength
      n++
    }
    parts.push({ length: remaining, label: p.label })
    splices += n
  }
  parts.sort((a, b) => b.length - a.length)

  const stocks: StockBar[] = []
  const free = (s: StockBar) => stockLength - s.used
  for (const p of parts) {
    // đoạn đúng bằng phần còn lại thì không tốn vết cắt
    const need = (s: StockBar) => (free(s) === p.length ? p.length : p.length + kerf)
    let best: StockBar | null = null
    for (const s of stocks) {
      if (need(s) <= free(s) && (!best || free(s) - need(s) < free(best) - need(best))) best = s
    }
    if (!best) {
      best = { pieces: [], used: 0, waste: 0 }
      stocks.push(best)
    }
    best.used += Math.min(need(best), free(best))
    best.pieces.push(p)
  }
  let cuts = 0
  let totalWaste = 0
  let usedLen = 0
  for (const s of stocks) {
    s.waste = stockLength - s.used
    totalWaste += s.waste
    usedLen += s.pieces.reduce((t, p) => t + p.length, 0)
    // mỗi đoạn cần 1 vết cắt, trừ đoạn cuối nếu vừa khít cây
    cuts += s.pieces.filter((p) => p.length < stockLength).length - (s.waste === 0 && s.pieces.length > 1 ? 1 : 0)
  }
  return {
    stockLength,
    stocks,
    cuts: Math.max(0, cuts),
    splices,
    totalWaste,
    efficiency: stocks.length ? usedLen / (stocks.length * stockLength) : 1,
  }
}
