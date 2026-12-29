#!/usr/bin/env node
/**
 * 从 desk 的打包产物生成 src/data/release.json。
 * 只在本地发版后运行；生成结果要提交到仓库。
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(siteRoot, '..')
const deskRoot = path.join(repoRoot, 'desk')
const pkgPath = path.join(deskRoot, 'package.json')
const releaseJsonPath = path.join(siteRoot, 'src', 'data', 'release.json')

function fail(message) {
  console.error(`[sync-release] ${message}`)
  process.exit(1)
}

if (!fs.existsSync(pkgPath)) {
  fail(`找不到 ${pkgPath}；请在 FapiaoBox-Desktop 仓库内运行。`)
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
const version = String(pkg.version || '')
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  fail(`desk/package.json 的 version 不是 SemVer：${version}`)
}

const installer = path.join(deskRoot, 'release', `FapiaoBox-Setup-${version}.exe`)
const latestYml = path.join(deskRoot, 'release', 'latest.yml')

if (!fs.existsSync(installer)) {
  fail(`找不到安装包：${installer}\n先运行 desk/npm run pack。`)
}

const stat = fs.statSync(installer)
if (stat.size < 100 * 1024 * 1024) {
  fail(`安装包体积异常（${stat.size} 字节），不像完整包。`)
}

const sha256 = crypto.createHash('sha256').update(fs.readFileSync(installer)).digest('hex')

let sha512 = ''
let releaseDate = ''
if (fs.existsSync(latestYml)) {
  const yml = fs.readFileSync(latestYml, 'utf8')
  const sha512Match = yml.match(/^sha512:\s*(.+)$/m)
  const dateMatch = yml.match(/^releaseDate:\s*'?([^'\n]+)'?$/m)
  if (sha512Match) sha512 = sha512Match[1].trim()
  if (dateMatch) releaseDate = dateMatch[1].trim()
} else {
  console.warn('[sync-release] 没找到 latest.yml，SHA-512 留空。')
}

const releasedAt = releaseDate
  ? new Date(releaseDate).toISOString().slice(0, 10)
  : new Date().toISOString().slice(0, 10)

const previous = fs.existsSync(releaseJsonPath)
  ? JSON.parse(fs.readFileSync(releaseJsonPath, 'utf8'))
  : {}

const data = {
  version,
  releasedAt,
  sizeBytes: stat.size,
  installedSizeBytes: previous.installedSizeBytes || 689963008,
  sha256,
  sha512,
  siteDownloadUrl: `/api/download?v=${version}`,
  directDownloadUrl: `https://dl.fapiaobox.download/FapiaoBox-Setup-${version}.exe`,
  githubDownloadUrl: `https://github.com/kkeven0911/Fapiaobox/releases/download/v${version}/FapiaoBox-Setup-${version}.exe`,
  githubReleaseUrl: `https://github.com/kkeven0911/Fapiaobox/releases/v${version}`,
  gitcodeReleaseUrl: `https://gitcode.com/ssssss33/FapiaoBox/releases/v${version}`,
}

fs.writeFileSync(releaseJsonPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
console.log(`[sync-release] 已写入 v${version}（${(stat.size / 1024 / 1024).toFixed(1)} MB）`)
console.log(`[sync-release] SHA-256 ${sha256}`)
