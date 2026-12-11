const BOT = /bot|crawler|spider|slurp|googlebot|bingbot|baiduspider|google-inspectiontool|adsbot|mediapartners-google|yandex|duckduckbot/i
const CJK_COUNTRIES = new Set(['CN', 'HK', 'MO', 'TW'])

const languageRedirect = (target, setCookie) =>
  new Response(null, {
    status: 302,
    headers: {
      location: target,
      'cache-control': 'no-store',
      ...(setCookie
        ? { 'set-cookie': `fapiao-locale=${setCookie}; Path=/; Max-Age=31536000; SameSite=Lax; Secure` }
        : {}),
    },
  })

export async function onRequest(context) {
  const { request, next } = context
  const url = new URL(request.url)

  // Only the root path is a language recommendation. Deep links from search
  // results stay in the language the user landed on.
  if (url.pathname !== '/' || request.method !== 'GET') return next()

  const ua = request.headers.get('user-agent') || ''
  if (BOT.test(ua)) return next()

  const query = url.searchParams.get('lang')
  if (query === 'en' || query === 'zh') {
    return languageRedirect(query === 'en' ? '/en/' : '/', query)
  }

  const cookie = request.headers.get('cookie') || ''
  const preference = /(?:^|;\s*)fapiao-locale=(zh|en)(?:;|$)/.exec(cookie)?.[1]
  if (preference === 'en') return languageRedirect('/en/')
  if (preference === 'zh') return next()

  const country = (request.cf?.country || '').toUpperCase()
  const acceptLanguage = request.headers.get('accept-language') || ''
  const preferEnglish = country
    ? !CJK_COUNTRIES.has(country)
    : /^en\b/i.test(acceptLanguage)

  return preferEnglish ? languageRedirect('/en/') : next()
}