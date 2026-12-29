#!/usr/bin/env node
/**
 * 生成后台登录用的密码哈希与随机会话密钥，并给出设置 Cloudflare 环境变量的命令。
 * 用法：node scripts/admin-password.mjs
 *
 * 密码哈希格式：pbkdf2_sha256$<迭代次数>$<salt>$<hash>，与 functions/_lib/admin-auth.js 一致。
 */
import crypto from 'node:crypto'
import readline from 'node:readline'

const ITERATIONS = 100000

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    if (hidden) {
      // 不支持逐字掩码的环境直接回显；本机使用已足够
    }
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer)
    })
  })
}

function hashPassword(password, iterations = ITERATIONS) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256')
  const b64url = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  return `pbkdf2_sha256$${iterations}$${b64url(salt)}$${b64url(hash)}`
}

async function main() {
  const username = (process.argv[2] || (await ask('管理员账号（默认 admin）：')) || 'admin').trim()
  const password = process.argv[3] || (await ask('管理员密码（至少 12 位）：'))
  if (!password || password.length < 12) {
    console.error('密码至少 12 位。')
    process.exit(1)
  }
  const hash = hashPassword(password)
  const secret = crypto.randomBytes(32).toString('base64url')
  console.log('\n把下面三项作为 Cloudflare Pages 项目的环境变量（Production，建议加密保存）：\n')
  console.log(`ADMIN_USER=${username}`)
  console.log(`ADMIN_PASSWORD_HASH=${hash}`)
  console.log(`ADMIN_SESSION_SECRET=${secret}`)
  console.log('\n或用 wrangler 直接写入：\n')
  console.log(`npx wrangler pages secret put ADMIN_USER --project-name fapiaobox`)
  console.log(`npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name fapiaobox`)
  console.log(`npx wrangler pages secret put ADMIN_SESSION_SECRET --project-name fapiaobox`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})