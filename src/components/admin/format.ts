import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { DeviceDetail } from './types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function fmt(n: number | null | undefined) {
  return Number(n || 0).toLocaleString('zh-CN')
}

export function formatFull(ms: number) {
  return new Date(ms).toLocaleString('zh-CN', { hour12: false })
}

export function formatShort(ms: number) {
  return new Date(ms).toLocaleString('zh-CN', {
    hour12: false,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTime(ms: number) {
  return new Date(ms).toLocaleString('zh-CN', { hour12: false })
}

export const deviceLabel: Record<string, string> = {
  desktop: '桌面',
  mobile: '手机',
  tablet: '平板',
  bot: '脚本/爬虫',
  unknown: '未知',
}

export const channelLabel: Record<string, string> = {
  'web-direct': '官网直链',
  'update-gitcode': '自动更新 GitCode',
  'update-github': '自动更新 GitHub',
}

export const toolLabel: Record<string, string> = {
  merge: '在线合并',
  xml: 'XML 阅读器',
}

let regionNames: Intl.DisplayNames | null | undefined
export function countryLabel(code: string) {
  if (!code) return ''
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(['zh-CN'], { type: 'region' })
    } catch {
      regionNames = null
    }
  }
  if (!regionNames) return code
  try {
    return regionNames.of(code) || code
  } catch {
    return code
  }
}

export function placeText(r: { country?: string; region?: string; city?: string }) {
  return [countryLabel(r.country || ''), r.region || '', r.city || '']
    .filter((x, i, arr) => x && arr.indexOf(x) === i)
    .join(' ')
}

export function deviceState(r: DeviceDetail) {
  return r.activeToday ? '今日活跃' : r.active7 ? '近 7 天活跃' : r.active30 ? '近 30 天活跃' : '30 天前'
}