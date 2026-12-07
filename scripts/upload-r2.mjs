#!/usr/bin/env node
/**
 * 上传最新安装包到 Cloudflare R2。
 * 先运行 npm run pack 生成 desk/release/FapiaoBox-Setup-<version>.exe。
 *
 * 依赖本地 r2-credentials.json（已 .gitignore）：
 *   { accountId, endpoint, accessKeyId, secretAccessKey }
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
} from '@aws-sdk/client-s3'
import { Upload } from '@aws-sdk/lib-storage'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(siteRoot, '..')
const credentialsPath = path.join(siteRoot, 'r2-credentials.json')
const bucket = 'fapiaobox-downloads'

function fail(message) {
  console.error(`[upload-r2] ${message}`)
  process.exit(1)
}

if (!fs.existsSync(credentialsPath)) {
  fail('缺少 r2-credentials.json；先按 README 创建 R2 API 令牌。')
}

const creds = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'))
const pkgPath = path.join(repoRoot, 'desk', 'package.json')
if (!fs.existsSync(pkgPath)) fail('找不到 desk/package.json')
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
const version = String(pkg.version || '')
const fileName = `FapiaoBox-Setup-${version}.exe`
const filePath = path.join(repoRoot, 'desk', 'release', fileName)

if (!fs.existsSync(filePath)) {
  fail(`找不到安装包：${filePath}\n先运行 desk/npm run pack。`)
}

const stat = fs.statSync(filePath)
const client = new S3Client({
  region: 'auto',
  endpoint: creds.endpoint,
  credentials: {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  },
})

try {
  await client.send(new HeadBucketCommand({ Bucket: bucket }))
  console.log(`[upload-r2] 桶已存在：${bucket}`)
} catch (error) {
  if (error?.$metadata?.httpStatusCode === 404 || error?.name === 'NotFound') {
    await client.send(new CreateBucketCommand({ Bucket: bucket }))
    console.log(`[upload-r2] 已创建桶：${bucket}`)
  } else {
    throw error
  }
}

console.log(`[upload-r2] 上传 ${fileName}（${(stat.size / 1024 / 1024).toFixed(1)} MB）...`)
const upload = new Upload({
  client,
  params: {
    Bucket: bucket,
    Key: fileName,
    Body: fs.createReadStream(filePath),
    ContentLength: stat.size,
    ContentType: 'application/x-msdownload',
    ContentDisposition: `attachment; filename="${fileName}"`,
    CacheControl: 'public, max-age=31536000, immutable',
  },
})

upload.on('httpUploadProgress', (progress) => {
  if (!progress.loaded) return
  const percent = Math.min(100, Math.round((progress.loaded / stat.size) * 100))
  console.log(`[upload-r2] ${percent}% (${(progress.loaded / 1024 / 1024).toFixed(1)} MB)`)
})

await upload.done()

const directDownloadUrl = `https://dl.fapiaobox.download/${fileName}`
console.log(`[upload-r2] 完成：${directDownloadUrl}`)
