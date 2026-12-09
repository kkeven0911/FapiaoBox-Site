export const fmtSize = (bytes) =>
    bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

export const clamp01 = (value) => Math.min(1, Math.max(0, value))

export function cropsOf(item) {
    return item.crops ? Object.keys(item.crops).length : 0
  }
