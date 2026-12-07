#!/usr/bin/env node
/**
 * 通过 IndexNow 向 Bing / Yandex 等提交站点 URL。
 * key 文件必须可访问：https://fapiaobox.download/<key>.txt
 */
const KEY = 'fapiaobox2026a1b2c3d4'
const HOST = 'fapiaobox.download'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`

const urls = [
  `https://${HOST}/`,
  `https://${HOST}/download/`,
  `https://${HOST}/guide/`,
  `https://${HOST}/changelog/`,
  `https://${HOST}/privacy/`,
  `https://${HOST}/terms/`,
  `https://${HOST}/licenses/`,
  `https://${HOST}/about/`,
]

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  }),
})

console.log(res.status, (await res.text()).slice(0, 500))
if (!res.ok) process.exit(1)
