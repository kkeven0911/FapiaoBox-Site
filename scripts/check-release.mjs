#!/usr/bin/env node
/**
 * 构建前校验 release.json，避免官网出现旧版本、死链或占位数据。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')
const file = path.join(siteRoot, 'src', 'data', 'release.json')

function fail(message) {
  console.error(`[check-release] ${message}`)
  process.exit(1)
}

if (!fs.existsSync(file)) fail('缺少 src/data/release.json')

const release = JSON.parse(fs.readFileSync(file, 'utf8'))
const required = [
  'version',
  'releasedAt',
  'sizeBytes',
  'sha256',
  'sha512',
  'directDownloadUrl',
  'githubDownloadUrl',
  'githubReleaseUrl',
  'gitcodeReleaseUrl',
]

for (const key of required) {
  if (release[key] === undefined || release[key] === '') {
    fail(`release.json 缺少字段：${key}`)
  }
}

if (!/^\d+\.\d+\.\d+$/.test(release.version)) {
  fail(`version 不是三段 SemVer：${release.version}`)
}

if (!/^[a-f0-9]{64}$/i.test(release.sha256)) {
  fail('sha256 格式不对')
}

if (!release.githubDownloadUrl.includes(`v${release.version}`)) {
  fail('githubDownloadUrl 与 version 不一致')
}

if (!release.directDownloadUrl.includes(release.version)) {
  fail('directDownloadUrl 与 version 不一致')
}

if (!release.gitcodeReleaseUrl.includes(`v${release.version}`)) {
  fail('gitcodeReleaseUrl 与 version 不一致')
}

if (release.sizeBytes < 100 * 1024 * 1024) {
  fail('sizeBytes 小于 100 MB，疑似占位数据')
}

console.log(`[check-release] v${release.version} 校验通过`)
