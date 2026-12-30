// Astro 在 Cloudflare Workers 上通过 cloudflare:workers 暴露绑定。
// 这里集中声明与读取，类型里的可选字段只在本地开发未配置时可能缺失。
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore cloudflare:workers 由 Cloudflare 运行时提供，类型见 @cloudflare/workers-types
import { env as cfEnv } from 'cloudflare:workers'

export interface SiteEnv {
  DB: D1Database
  PROMO?: R2Bucket
  ADMIN_USER?: string
  ADMIN_PASSWORD_HASH?: string
  ADMIN_SESSION_SECRET?: string
}

export const env = cfEnv as unknown as SiteEnv