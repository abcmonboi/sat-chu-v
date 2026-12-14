export function uid(prefix = ''): string {
  return prefix + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)
}

export function snap(v: number, step: number): number {
  if (!step || step <= 0) return v
  return Math.round(v / step) * step
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

const vnd = new Intl.NumberFormat('vi-VN')

export function formatVnd(n: number): string {
  return vnd.format(Math.round(n)) + ' đ'
}

export function formatNum(n: number, digits = 0): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(n)
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('vi-VN')
}

/** Làm tròn giá lên hàng nghìn */
export function roundPrice(n: number): number {
  return Math.ceil(n / 1000) * 1000
}
