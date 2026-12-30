import { bindings, defineConfig, triggers } from 'cf/config'

// Cloudflare Workers 配置（@astrojs/cloudflare v15 读取本文件，不再读取 wrangler.toml）。
// 生产流量通过 Worker Route 接管 fapiaoxiazi.com（旧 Pages 项目保留用于回滚）。
export default defineConfig({
  worker: {
    name: 'fapiaobox-site',
    compatibilityDate: '2026-12-01',
    triggers: [triggers.fetch({ pattern: 'fapiaoxiazi.com/*', zone: 'fapiaoxiazi.com' })],
    env: {
      DB: bindings.d1({ name: 'fapiaobox-stats', id: 'a1228f02-ee6f-4d32-b951-e97b590d5cb8' }),
      PROMO: bindings.r2({ name: 'fapiaobox-media' }),
      ADMIN_USER: bindings.secret(),
      ADMIN_PASSWORD_HASH: bindings.secret(),
      ADMIN_SESSION_SECRET: bindings.secret(),
    },
  },
})