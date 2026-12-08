#!/usr/bin/env node
/**
 * 上传 OFD 渲染引擎（wasm + 回退字体）到 R2，并设置桶 CORS。
 * 这两个文件跨域被 /merge/ 的 Worker 与页面 fetch，Pages 单文件上限 25MB 放不下 wasm。
 *
 * 资源来源：
 *   ofd.wasm  https://github.com/zc310/ofd/releases/tag/v0.2.7 -> ofd-wasm-web.zip 里的 web/ofd.wasm
 *   字体       app/invoice-tools/fonts/NotoSansSC-Regular.ttf（OFL）
 *
 * 用法：
 *   node scripts/upload-ofd-engine.mjs [wasm路径] [字体路径]
 */
import fs from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { S3Client, PutObjectCommand, PutBucketCorsCommand } from '@aws-sdk/client-s3'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(siteRoot, '..')
const credentialsPath = path.join(siteRoot, 'r2-credentials.json')
const bucket = 'fapiaobox-downloads'
const version = '0.2.7'
const prefix = `ofd/${version}`

const wasmPath = process.argv[2] || path.join(repoRoot, '.tmp-ofd-wasm', 'web', 'web', 'ofd.wasm')
const fontPath = process.argv[3] || path.join(repoRoot, 'app', 'invoice-tools', 'fonts', 'NotoSansSC-Regular.ttf')

function fail(message) {
  console.error(`[upload-ofd] ${message}`)
  process.exit(1)
}

for (const file of [credentialsPath, wasmPath, fontPath]) {
  if (!fs.existsSync(file)) fail(`缺少文件：${file}`)
}

const creds = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'))
const client = new S3Client({
  region: 'auto',
  endpoint: creds.endpoint,
  credentials: {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  },
})

const assets = [
  { key: `${prefix}/ofd.wasm`, file: wasmPath, type: 'application/wasm' },
  { key: `${prefix}/NotoSansSC-Regular.ttf`, file: fontPath, type: 'font/ttf' },
]

for (const asset of assets) {
  const raw = fs.readFileSync(asset.file)
  // R2 不做自动压缩；wasm 29MB / 字体 10MB 传原文件太慢，上传前 gzip，浏览器自行解码。
  const body = gzipSync(raw, { level: 9 })
  console.log(`[upload-ofd] 上传 ${asset.key}（${(raw.length / 1024 / 1024).toFixed(1)} MB，压缩后 ${(body.length / 1024 / 1024).toFixed(1)} MB）...`)
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: asset.key,
    Body: body,
    ContentLength: body.length,
    ContentType: asset.type,
    ContentEncoding: 'gzip',
    CacheControl: 'public, max-age=31536000, immutable',
  }))
}

await client.send(new PutBucketCorsCommand({
  Bucket: bucket,
  CORSConfiguration: {
    CORSRules: [{
      AllowedOrigins: ['*'],
      AllowedMethods: ['GET', 'HEAD'],
      AllowedHeaders: ['*'],
      MaxAgeSeconds: 86400,
    }],
  },
}))

console.log('[upload-ofd] 完成，已设置跨域读取。')
