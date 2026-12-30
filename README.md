# 发票匣子官网

`fapiaoxiazi.com` 的站点。2026-12-29 起按框架化方案重建：Astro + Starlight 管内容，Tailwind 就绪，Cloudflare Workers（Static Assets）+ D1 + 独立 `stats-cron` Worker 部署；在线工具 `/merge/`、`/xml/` 保持原样。

## 当前状态

- **2026-12-29 已切生产**：Cloudflare Worker `fapiaobox-site` 通过 Worker Route `fapiaoxiazi.com/*` 接管主域；旧 Pages 项目 `fapiaobox` 与旧 `functions/` 暂留作回滚
- 生产验收：64 个 URL 与 workers.dev 新 Worker 内容一致（`verify:urls` 64/64），32 项生产冒烟通过（页面、资源、`/merge/`、`/xml/`、后台登录与统计、旧域/`www` 301），缓存已逐页刷新
- Worker 绑定生产 D1 `fapiaobox-stats`（migrations 0003/0004 已执行）；`ADMIN_USER` / `ADMIN_PASSWORD_HASH` / `ADMIN_SESSION_SECRET` 已写入 Worker；R2 `FapiaoBox-Setup-2.24.5.exe` 已补齐，官网下载跳转链路已验证
- Starlight 接管 `/guide/`、`/guides/`、`/privacy/`、`/terms/`、`/licenses/`、`/en/privacy/`、`/en/terms/`、`/en/guides/`
- 首页产品介绍内容已按 v2.24.5 产品文档重新架构（中英同步）：为什么做它（三痛点）→ 从一张票到一张报销单（四步长区块，收票/核对/归集/交单）→ 出差计划与适用边界 → 与 Excel/网盘/在线工具的分工 → 数据去向图与四项安全事实 → 5 组流程功能清单 → 指南 → 下载 CTA
- 首页经 unslop 审查优化：方向为「Logo 蓝 `#0958d9` + 冷蓝灰中性表面 + 墨色文字 + 裁切虚线签记」；首屏占满视口（`.hero-screen` 最小高度 `calc(100svh - 73px)`，`.hero-wrap` 宽 `min(1440px,calc(100%-96px))`、左侧 `clamp(430px,34vw,520px)` + 右侧轮播，1024 以下纵向堆叠；右侧留 48px 避让右边缘「宣传片」tab）：冷蓝灰底 + 无边框产品窗口，窗口以 18px 圆角 + 多层阴影与底部柔影立体浮起，指针径向柔光扫过背景，H1 墨色 + 第二行品牌蓝，主按钮品牌蓝；产品窗口随鼠标 3D 倾斜（±~1.5–2°）、入场淡入上移，点击或 Enter/Space 切下一张，reduced-motion 关闭动画；底部下载区为容器内圆角 24px 品牌蓝 `#0958d9` 色块；右下固定毛玻璃回顶按钮（滚动 > 360px 出现，点击平滑回顶，≤640px 上移 84px 避让宣传片按钮）；实测 1440×900 / 1920×1080 / 1280×720 / 390×844 首屏均恰好到统计带（statsTop = 视口高），无横向溢出；轮播含 8 张 2513×1565 高清完整窗口界面（发票库卡片 / 表格 / 待复核 / 报销单列表 / 报销单详情 / 出差计划 / 发票抬头 / 通用配置，`public/home/ui-*.webp`，4.8s 淡入淡出，无缩略图与浮层标签）；「为什么做它」为左右不对称标题 + 01–03 细线列表；功能清单为 5 条流程通道（收票 / 核对 / 成单 / 交付 / 数据与工具，左编号+分组名+一行摘要、右双列「功能名+短说明」美化列表，640px 以下单列，整块约 855px 高）；流程步骤 02/03 改为待复核字段与报销单规则图示，步骤 04 用 2382×3368 完整 A4 样张，整页无重复界面图；出差区纯文字要点 + 适用边界；正文区去渐变、渐变字、彩色光斑、大写小标签、卡片描边堆叠与上浮动效，首屏品牌蓝只集中在右侧产品舞台与标题第二行；页头/页脚 Logo 与全站 primary 均对齐 Logo 原色 #0958d9（中英同步）
- 营销页与主题页已迁到新的 `SiteShell` + Tailwind：中文首页、英文首页、下载、关于、联系、FAQ、指南索引、主题页、更新日志、404（中英）
- 全站内容已按 v2.24.5 产品文档重构：FAQ 中英改为 5 组 34 条卡片式；关于页、主题页、联系、下载说明与首页细节索引校正事实；8 篇中文指南（含英文数据备份指南）补齐邮箱待确认队列、报销单双状态、可选 WebDAV 云同步、出差计划重新同步、导出原件与合并打印口径；`操作手册.md` 补「云同步（可选）」一节并同步到 `/guide/`；`release.json` 已同步到 v2.24.5；全站移除 `·` 圆点分隔
- `/admin` 已重构为 React 岛（`src/components/admin/AdminApp.tsx` + `AdminSections.tsx` + `Charts.tsx` + `ui.tsx`），Tailwind 重写登录与统计面板，接口不变；截图与登录流程已验收
- 在线工具 `/merge/`、`/xml/` 仍用旧 `Base` + `global.css`，保持原样
- **隐蔽管理入口**：页脚版权文字 3 秒内连点 5 次，或在任意页面（输入框/搜索框外）连续键入 `admin`，跳转 `/admin/`；无可见链接，实际安全仍由后台登录鉴权、限流与 `noindex` 负责（`src/components/HiddenAdminEntry.astro` + `public/site-entry.js`，Starlight 文档页经 `astro.config.mjs` 的 head 注入）
- 旧 `functions/` 先保留，作为回滚与对照；切换验收后再删

## 本地开发

```bash
npm install
npm run dev          # Astro + Cloudflare workerd，本地预览（绑定来自 cloudflare.config.ts）
npm run build        # 构建到 .cloudflare/output/v1/workers/default/assets
npm run preview      # workerd 预览构建产物
npm run verify:urls  # 对比线上 sitemap 与本地产物，检查页面文件与 canonical
npm run sync         # 同步 app/docs 文档 + desk/release 生成 release.json
npm run check        # 校验版本、SHA-256、下载 URL
npm run test:xml     # XML 解析单测
npm run deploy:cf    # build + npx cf deploy --prebuilt（线上 Worker 部署）
```

Node 22+（Astro 7 要求）。`astro preview` 启动的常驻进程用 `npx astro preview stop` 停止。

## 架构与目录

```
astro.config.mjs          Astro + Starlight + Sitemap + Cloudflare 适配器；trailingSlash: 'ignore'
cloudflare.config.ts      Worker 名称、路由、D1/R2/Secrets 绑定（@astrojs/cloudflare v15 配置入口）
src/
  content.config.ts       Starlight docs 集合（含指南扩展字段）+ pages 集合（更新日志）
  content/docs/           简体中文：guide、guides/*、privacy、terms、licenses；英文在 en/
  content/pages/zh-cn/    changelog.md（走自定义表格页，不进 Starlight 路由）
  pages/                  营销页、guides 索引、topics、changelog、admin、404、merge/xml（冻结）
  pages/api/              Astro 服务端端点：use、xml-use、ping、download、admin/*
  layouts/Base.astro      旧站公共壳（只剩工具页在用）；SiteShell.astro 是新站公共壳（Tailwind）
  components/site/        新站 Header / Footer（Tailwind）；旧的 Header/Footer/Logo/Icon 供工具页沿用
  lib/                    stats.ts（统计纯函数）、admin-auth.ts、env.ts
  styles/                 tokens.css、global.css（旧页/工具）、starlight.css、site.css（Tailwind 入口）
db/schema.ts              Drizzle 映射现有 D1 表（与 migrations/0001~0004 一致）
components/admin/         React 管理后台：AdminApp / AdminSections / Charts / ui / format / types
functions/                旧 Pages Functions，观察期保留至 2026-01-05（删除前仍作回滚）
migrations/               D1 迁移 SQL（0001 统计、0002 工具计数、0003 下载明细）
scripts/                  sync / check / upload / 提交 / admin-password / prune-fallback / verify-url-parity
stats-cron/               每小时写 GitHub Releases 下载快照的独立 Worker
public/                   验证文件、ads.txt、favicon、og、pdfjs、ofd worker、_headers、robots.txt
```

### 几个关键约定

- **Starlight 回退页清理**：Starlight 多语言会为未翻译页面生成 `/en/...` 回退页。`scripts/fallback-routes.mjs` 按 `docs/` 与 `docs/en/` 的差异算出回退路由，sitemap 过滤掉它们，`npm run build` 的 `postbuild` 删掉对应文件并重建 Pagefind 索引。新增英文文档后自动生效，无需改名单。
- **根路径语言推荐**：`src/pages/index.astro` 改为按需渲染（`export const prerender = false`），在 Worker 里完成原来的 bot 跳过、`?lang=`、Cookie、IP 国家、Accept-Language 判断并 302。
- **API 路径不带尾斜杠**：`trailingSlash: 'ignore'` 避免 `/api/*` 被 301/308 到带斜杠地址（POST 会被变 GET）；页面 URL 仍以目录格式输出，canonical 与 sitemap 保持带尾斜杠。
- **在线工具冻结**：`src/pages/merge.astro`、`src/pages/xml.astro`、`src/features/merge/**`、`src/features/xml/**`、`src/features/tour/**` 不动；工具入口保持 `/merge/`、`/xml/` 直链。

## 内容来源

| 站点页面 | 来源 |
|---|---|
| `/guide/`、`/privacy/`、`/terms/`、`/licenses/` | `../app/docs/` → `src/content/docs/*.md` |
| `/changelog/` | `../app/docs/更新日志.md` → `src/content/pages/zh-cn/changelog.md` |
| `/guides/<slug>/` | `src/content/docs/guides/*.md`（人工维护） |
| `/en/guides/<slug>/` | `src/content/docs/en/guides/*.md` |
| `/download/`、首页版本信息 | `src/data/release.json`（由 `desk/release` 生成） |

`npm run sync` 后**生成结果要提交到仓库**；Cloudflare 构建不依赖 `../app`。发版后先在 `desk` 完成 pack 与 GitHub / GitCode 发布，再在本目录跑 `npm run sync`，确认 `git diff` 后提交。

## 统计后台与 API

| 端点 | 方法 | 说明 |
|---|---|---|
| `/api/use` | GET / POST | 在线合并匿名计数（`merges`） |
| `/api/xml-use` | POST | XML 阅读器匿名计数（`xml_uses`） |
| `/api/ping` | POST | 桌面端心跳与更新下载上报（`update_pings` / `download_events`） |
| `/api/download?v=<version>` | GET | 官网直链计数后 302 到 R2 安装包 |
| `/api/admin/login` / `logout` / `stats` | POST / POST / GET | 后台鉴权（PBKDF2 + HMAC Cookie）与汇总 |

- D1 绑定 `DB` → `fapiaobox-stats`（`cloudflare.config.ts` 带数据库 ID）
- 密钥绑定：`ADMIN_USER`、`ADMIN_PASSWORD_HASH`、`ADMIN_SESSION_SECRET`；本地放 `.dev.vars`（已忽略），部署用 `cf deploy --secrets-file` 或控制台
- 生成本地/线上密钥：`node scripts/admin-password.mjs`
- 本地为预览库建表并写入测试数据：
  `npx wrangler d1 execute fapiaobox-stats --local --persist-to .cloudflare/state --file migrations/0001-stats.sql`（0002、0003、0004 同理）
- 下载明细含完整 IP（30 天后由 `stats-cron` 清除），隐私口径同步在 `app/docs/隐私说明.md`

## OFD 渲染引擎

`/merge/` 在浏览器里把 OFD 转成矢量 PDF（zc310/ofd v0.2.7，Apache-2.0），再走合并管线。

- `public/ofd/worker.js`、`wasm_exec.js` 随站点发布；`worker.js` 只改一处：wasm 地址由 Worker URL 的 `?wasm=` 传入
- `ofd.wasm`（29 MB）和回退字体 `NotoSansSC-Regular.ttf`（10 MB）放 R2：`ofd/0.2.7/`，CORS 允许读取
- 更新：解压 `ofd-wasm-web.zip` 到 `.tmp-ofd-wasm/web/web/`，再 `npm run upload:ofd`，同时改 `src/pages/merge.astro` 的 `OFD_VERSION` 与 `scripts/upload-ofd-engine.mjs` 版本号

## 部署与运行状态（已上线 2026-12-29）

- 生产 Worker：`fapiaobox-site`（`cloudflare.config.ts`），路由 `fapiaoxiazi.com/*` 通过 `worker.triggers` 声明；`www.fapiaoxiazi.com` 与旧域 `fapiaobox.download` 的 301 仍由原 Redirect Rules 处理
- D1 绑定 `fapiaobox-stats`；生产库已执行 `migrations/0001` 至 `0004`
- Worker 密钥：`ADMIN_USER`、`ADMIN_PASSWORD_HASH`、`ADMIN_SESSION_SECRET` 已写入；首次创建 Worker 用 `npx cf deploy --prebuilt --secrets-file <JSON文件>`（用 JSON，不要用 dotenv，`$` 会被展开导致密码哈希损坏）；本地 `.dev.vars` 只放开发测试值，不上传生产
- 发布：`npm run deploy:cf`（构建后 `npx cf deploy --prebuilt`）；`npx cf deploy --prebuilt --dry-run` 可先检查。发版流程若 `cf deploy` 失败会回退 `scripts/deploy-worker.mjs`（wrangler OAuth）：脚本会清掉 `cloudflare.env.cmd` 带进来的旧 `CLOUDFLARE_API_TOKEN`，否则报 `No access to the specified service`
- 旧 Cloudflare Pages 项目 `fapiaobox` 暂留作回滚；`functions/` 目录也先保留。**观察窗口：2026-12-29 切流至 2026-01-05**；到期确认无需回滚后，再停用 Pages 项目、删除 `functions/` 并清理 README/脚本中的旧 Pages 部署说明。旧 Pages 配置 `wrangler.toml` 已于 2026-12-30 删除（移除后 `npm run build` 与 `wrangler d1 execute --remote` 均验证正常）
- 回滚：删除 `fapiaoxiazi.com/*` 的 Worker Route（Cloudflare Dashboard 或 API），流量会回到旧 Pages；如旧 Pages 自定义域已先移除，再挂回 `fapiaoxiazi.com`
- 线上验证：`npm run verify:urls`（64/64）、逐页比对生产与 `workers.dev`、`/merge/`、`/xml/`、`/admin/` 登录冒烟；如切流前 Cloudflare 边缘缓存了旧 HTML，对受影响页面用 `Cache-Control: no-cache` 请求触发回源刷新（OAuth 无整站 purge 权限时可用此法）

**注意**：不要把安装包放进站点静态资源。约 202 MB，超过单文件限制，继续放 R2 `fapiaobox-downloads`（`dl.fapiaobox.download`）。

### 官网直链（R2）

- 自定义域：`dl.fapiaobox.download`；对象：`FapiaoBox-Setup-<version>.exe`
- 元数据：`Content-Disposition: attachment`、`Cache-Control: public, max-age=31536000, immutable`
- 上传：`npm run upload:r2`，读取本地 `r2-credentials.json`（已忽略）

## 文案与素材纪律

- 改界面文案前先读 `../app/docs/DESIGN-PRINCIPLES.md`，改动逐条记 `../app/docs/UI-COPY-AUDIT-YYYY-MM-DD.md`
- 所有数字只取自 `src/data/release.json` 和 `app/docs`；不写「免费」「数据加密」「识别率 99%」「后台自动收票」
- 首页样图与行程单素材在 `public/home/`；换 UI 后需重新生成
- 全站禁用 `·` 圆点分隔，用间距分组

## 搜索收录与广告

- IndexNow 提交：`npm run submit:indexnow`；百度/Google 验证 meta 在 `Base.astro`
- AdSense：`src/data/ads.json`、`public/ads.txt`、`public/_headers` 的 CSP、`Base.astro` 脚本分支；CSP 仍需包含 `dl.fapiaobox.download` 等源

## 首页宣传片弹窗（2026-12-29，2026-12-30 改为仅在线观看）

- 首页（中文 `/`、英文 `/en/`）右侧边缘中点有「宣传片」侧边栏图标（`≤640px` 变为右下角 48px 圆形按钮），点击打开 `<dialog>` 弹窗播放 81.6 秒宣传片；Esc、点遮罩、右上角关闭按钮均可关闭并暂停、恢复页面滚动、焦点回到按钮。
- 组件：`src/components/PromoVideoModal.astro`（props 可改 label / title / aria / src / poster），图标用 `Icon.astro` 新增的 `play`、`close`。
- **仅在线观看（禁止下载）**：`public/home/promo-81s.mp4` 已删除，视频移到私有 R2 桶 `fapiaobox-media` 的 `promo/promo-81s.mp4`（12,356,325 B；原 1080p60 MP4 由 `promo/film/out/FapiaoBox-promo-film-1440p60.mp4` 转码）；Worker 通过 `cloudflare.config.ts` 的 `PROMO: bindings.r2({ name: 'fapiaobox-media' })` 读取，`/api/promo-video` 校验 Referer 与 `Sec-Fetch-Site` 同源、支持 Range 206/HEAD、`Cache-Control: private, no-store`，不再有公开静态直链。播放器加 `controlslist="nodownload noplaybackrate"`、`disablepictureinpicture`、`disableremoteplayback`，弹窗阻断 `contextmenu` / `dragstart` 与长按菜单。**限制**：网页只能封住下载入口、右键/直链，无法阻止录屏或开发者工具抓取。
- 封面 `public/home/promo-poster.webp`（1600×900，78 KB）；视频仅弹窗打开时 `preload="none"` 按需加载。
- 本地预览：`astro preview` 的 R2 绑定是本地模拟，需先 `npx wrangler r2 object put fapiaobox-media/promo/promo-81s.mp4 --local --persist-to .cloudflare/state --file <1080p MP4>`；生产环境自动读取远端私有桶。
- 验收（2026-12-30 本地）：无参考头 `/api/promo-video` → 404，同源 Range → 206 `bytes 0-99/12356325`，同源完整请求 → 200；`/home/promo-81s.mp4` → 404；Playwright 打开弹窗后自动播放（duration 81.6、videoWidth 1920）、`controlsList=nodownload noplaybackrate`、PiP/Remote 关闭、contextmenu 被阻止。
- 部署：Worker 更新需带 `--secrets-file .tmp/prod-secrets.json`（不要用 dotenv，`$` 会破坏密码哈希）；OAuth token 约 1 小时过期，可先 `npx wrangler whoami` 刷新；静态页被边缘缓存时用 `Cache-Control: no-cache` 逐页刷新。
