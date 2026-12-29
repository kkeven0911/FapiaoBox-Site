export const LOCALES = ['zh-CN', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'zh-CN'

export const LOCALE_PATH: Record<Locale, string> = {
  'zh-CN': '',
  en: '/en',
}

/** Guides that have an English translation. Keep in sync with src/content/guides/en/. */
export const EN_GUIDE_SLUGS = new Set([
  'electronic-invoice-pdf-ofd-xml',
  'a4-invoice-merge-print',
  'invoice-duplicate-check',
  'invoice-title-tax-id',
  'red-invoice-void-invoice',
  'ride-itinerary-crop',
])

export function localizePath(pathname: string, locale: Locale) {
  const clean = pathname.replace(/^\/en(?=\/|$)/, '') || '/'
  const next = `${LOCALE_PATH[locale]}${clean === '/' ? '/' : clean}`
  return next.replace(/\/{2,}/g, '/')
}

/**
 * The language switch link for a page. Pages without a translation fall back to
 * the other language's home or guide index instead of a 404.
 */
export function toggleLocalePath(pathname: string, locale: Locale) {
  const clean = pathname.replace(/^\/en(?=\/|$)/, '') || '/'
  const guide = /^\/guides\/([^/]+)\/?$/.exec(clean)

  if (locale === 'en') {
    if (clean === '/') return '/'
    if (clean === '/guides/') return '/guides/'
    if (guide && !EN_GUIDE_SLUGS.has(guide[1])) return '/guides/'
    return clean
  }

  if (clean === '/') return '/en/'
  if (clean === '/download/') return '/en/download/'
  if (clean === '/about/') return '/en/about/'
  if (clean === '/privacy/') return '/en/privacy/'
  if (clean === '/terms/') return '/en/terms/'
  if (clean === '/guides/') return '/en/guides/'
  if (guide && EN_GUIDE_SLUGS.has(guide[1])) return `/en/guides/${guide[1]}/`
  if (guide) return '/en/guides/'

  return '/en/'
}

export function guideSlug(id: string) {
  return id.replace(/^(?:en\/)?guides\//, '')
}

export function guideLocale(id: string): Locale {
  return id.startsWith('en/') ? 'en' : 'zh-CN'
}