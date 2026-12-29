import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'

// Starlight 官方 docs 集合：根语言（简体中文）在 docs/ 根下，英文在 docs/en/ 下。
// 指南文章复用 docs 集合，额外带上分类、排序和更新日期。
const docs = defineCollection({
  loader: docsLoader(),
  schema: docsSchema({
    extend: z.object({
      updatedAt: z.string().optional(),
      category: z.string().default(''),
      order: z.number().default(99),
    }),
  }),
})

// 不走 Starlight 模板的站内 Markdown 内容（目前只有更新日志）。
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    updatedAt: z.string().optional(),
  }),
})

export const collections = { docs, pages }