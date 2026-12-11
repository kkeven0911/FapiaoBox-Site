#!/usr/bin/env node
/**
 * 通过 IndexNow 向 Bing / Yandex 等提交站点 URL。
 * key 文件必须可访问：https://fapiaoxiazi.com/<key>.txt
 */
const KEY = 'fapiaobox2026a1b2c3d4'
const HOST = 'fapiaoxiazi.com'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`

const urls = [
  `https://${HOST}/`,
  `https://${HOST}/download/`,
  `https://${HOST}/guide/`,
  `https://${HOST}/guides/`,
  `https://${HOST}/guides/electronic-invoice-pdf-ofd-xml/`,
  `https://${HOST}/guides/invoice-duplicate-check/`,
  `https://${HOST}/guides/ride-itinerary-crop/`,
  `https://${HOST}/guides/a4-invoice-merge-print/`,
  `https://${HOST}/guides/email-invoice-fetch-setup/`,
  `https://${HOST}/guides/invoice-title-tax-id/`,
  `https://${HOST}/guides/local-invoice-data-backup/`,
  `https://${HOST}/guides/claim-status-workflow/`,
  `https://${HOST}/guides/overseas-china-invoice-reimbursement/`,
  `https://${HOST}/guides/digital-invoice-terms/`,
  `https://${HOST}/guides/invoice-number-code-check-code/`,
  `https://${HOST}/guides/invoice-verification-platform/`,
  `https://${HOST}/guides/red-invoice-void-invoice/`,
  `https://${HOST}/guides/cross-year-invoice/`,
  `https://${HOST}/guides/invoice-print-color-size/`,
  `https://${HOST}/guides/invoice-file-naming-archive/`,
  `https://${HOST}/guides/expense-category-guide/`,
  `https://${HOST}/guides/business-trip-reimbursement/`,
  `https://${HOST}/guides/lost-invoice-handling/`,
  `https://${HOST}/guides/multi-company-invoice-title/`,
  `https://${HOST}/guides/excel-vs-invoice-tool/`,
  `https://${HOST}/guides/local-vs-cloud-invoice-software/`,
  `https://${HOST}/guides/invoice-pasting-binding/`,
  `https://${HOST}/changelog/`,
  `https://${HOST}/privacy/`,
  `https://${HOST}/terms/`,
  `https://${HOST}/about/`,
  `https://${HOST}/xml/`,
  `https://${HOST}/merge/`,
  `https://${HOST}/guides/xml-invoice-open-view/`,
  `https://${HOST}/en/`,
  `https://${HOST}/en/download/`,
  `https://${HOST}/en/about/`,
  `https://${HOST}/en/guides/`,
  `https://${HOST}/en/guides/electronic-invoice-pdf-ofd-xml/`,
  `https://${HOST}/en/guides/invoice-duplicate-check/`,
  `https://${HOST}/en/guides/ride-itinerary-crop/`,
  `https://${HOST}/en/guides/a4-invoice-merge-print/`,
  `https://${HOST}/en/guides/invoice-title-tax-id/`,
  `https://${HOST}/en/guides/red-invoice-void-invoice/`,
  `https://${HOST}/en/privacy/`,
  `https://${HOST}/en/terms/`,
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
