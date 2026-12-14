import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { Customer, Design } from './types'

export interface SharePayload {
  v: 1
  design: Design
  /** Thông tin khách gửi kèm khi muốn đặt hàng */
  request?: Customer & { note: string }
}

export function encodeShare(p: SharePayload): string {
  return compressToEncodedURIComponent(JSON.stringify(p))
}

export function decodeShare(s: string): SharePayload | null {
  try {
    const json = decompressFromEncodedURIComponent(s)
    if (!json) return null
    const p = JSON.parse(json) as SharePayload
    if (!p?.design || !Array.isArray(p.design.bars)) return null
    return p
  } catch {
    return null
  }
}

export function shareUrl(p: SharePayload, path = '/chia-se'): string {
  const base = window.location.href.split('#')[0]
  return `${base}#${path}?d=${encodeShare(p)}`
}
