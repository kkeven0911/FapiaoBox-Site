import { bindings, defineConfig } from 'cf/config'

// Cloudflare Workers 配置（@astrojs/cloudflare v15 读取本文件，不再读取 wrangler.toml）。
// 线上自定义域与路由在切换阶段再加，预览走 workers.dev。
export default defineConfig({
  worker: {
    name: 'fapiaobox-site',
    compatibilityDate: '2026-12-01',
    env: {
      DB: bindings.d1({ name: 'fapiaobox-stats', id: 'a1228f02-ee6f-4d32-b951-e97b590d5cb8' }),
      ADMIN_USER: bindings.secret(),
      ADMIN_PASSWORD_HASH: bindings.secret(),
      ADMIN_SESSION_SECRET: bindings.secret(),
    },
  },
})