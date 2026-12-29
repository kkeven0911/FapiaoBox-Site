# 发票匣子官网

`fapiaoxiazi.com` 的静态站点。Astro 构建，Cloudflare Pages 主站；旧域 `fapiaobox.download` 整站 301 到新主域；GitCode Pages 暂缓。

## 当前状态

- 主站：https://fapiaoxiazi.com 已上线（Cloudflare Pages，2026-12-08 切换）
- 旧域：https://fapiaobox.download 整站 301 → `https://fapiaoxiazi.com`，保留 path 和 query
- `www.fapiaoxiazi.com`：301 → `https://fapiaoxiazi.com`
- 证书：新主域与 www 均 active
- 安装包直链：`https://dl.fapiaobox.download/FapiaoBox-Setup-<version>.exe`（Cloudflare R2，点击即下载，仍用旧域）
- GitCode 镜像：暂缓，等平台恢复后重新推送并开启 Pages

## 本地开发

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # 产物在 dist/
npm run preview    # 预览 dist
```

Node 20+。

## OFD 渲染引擎

`/merge/` 在浏览器里把 OFD 转成矢量 PDF（zc310/ofd v0.2.7，Apache-2.0），再走合并管线。

- `public/ofd/worker.js`、`wasm_exec.js` 随站点发布，`worker.js` 只加了一处补丁：wasm 地址由 Worker URL 的 `?wasm=` 传入
- `ofd.wasm`（29 MB）和回退字体 `NotoSansSC-Regular.ttf`（10 MB）放 R2：`ofd/0.2.7/`，CORS 允许读取
- 资源更新：从 zc310/ofd releases 下载 `ofd-wasm-web.zip`，解到 `.tmp-ofd-wasm/web/web/`，然后

```bash
npm run upload:ofd
```

同时改 `src/pages/merge.astro` 里的 `OFD_VERSION` 和 `scripts/upload-ofd-engine.mjs` 的版本号。

## 内容来源

| 站点页面 | 来源 |
|---|---|
| `/guide/` | `../app/docs/操作手册.md` |
| `/changelog/` | `../app/docs/更新日志.md` |
| `/privacy/` | `../app/docs/隐私说明.md` + 本站小节 |
| `/terms/` | `../app/docs/用户协议.md` |
| `/licenses/` | `../app/docs/开源许可.md` |
| `/download/`、首页版本信息 | `src/data/release.json` |

这些文件由脚本从主仓库同步，**生成结果要提交到本仓库**；Cloudflare / GitCode 构建不依赖 `../app`。

```bash
npm run sync       # 同步文档 + 从 desk/release 生成 release.json
npm run check      # 校验版本、SHA-256、下载 URL
```

发版后：先在 `desk` 完成 pack 和 GitHub / GitCode 发布，再在本目录跑 `npm run sync`，确认 `git diff` 后提交。

## 首次部署

### 1. 初始化仓库

```bash
git init
git add .
git commit -m "site: initial"
```

GitHub（源码/备份）：

```bash
gh repo create kkeven0911/FapiaoBox-Site --public --source=. --remote=origin --push
```

GitCode（国内镜像）：

```bash
# 先在 GitCode 新建公开仓库 ssssss33/FapiaoBox-Site
git remote add gitcode https://gitcode.com/ssssss33/FapiaoBox-Site.git
git push gitcode main
```

### 2. Cloudflare Pages

**方式 A：浏览器 OAuth（需要能直连 dash.cloudflare.com）**

```bash
login-cloudflare.cmd
deploy-cloudflare.cmd
```

**方式 B：API Token（推荐，dash 访问不稳定时）**

1. Cloudflare Dashboard → My Profile → API Tokens → Create Token
2. 权限：
   - Account → Cloudflare Pages → Edit
   - Zone → DNS → Edit
   - Zone → Zone → Read
   - 可选：Zone → Single Redirect → Edit（自动配 www 跳转）
3. 复制 `cloudflare.env.example.cmd` 为 `cloudflare.env.cmd`，填入 Token 和 Account ID
4. 运行：

```bash
configure-cloudflare.cmd   # 建 CNAME、挂 Pages 域名、配 www 301
deploy-cloudflare.cmd      # 构建并上传
```

`cloudflare.env.cmd` 已在 `.gitignore` 里，不会提交。

**预填权限的 Token 创建链接**（把 URL 复制到浏览器）：

```
https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22dns%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22pages%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22zone%22%2C%22type%22%3A%22read%22%7D%5D&accountId=ae0ab0f1a64208fdb481415b2e075dbb&zoneId=b06c138685b33c0158e3126d5789d57a&name=FapiaoBox%20Site
```

创建后把 Token 填进 `cloudflare.env.cmd`，Account ID 是 `ae0ab0f1a64208fdb481415b2e075dbb`。

**方式 C：Cloudflare 控制台 Git 集成**

Workers & Pages → Create → Pages → Connect to Git → 选 `kkeven0911/FapiaoBox-Site`：

- Build command：`npm run build`
- Output directory：`dist`
- Node：20 或 22

首次部署后，在 Pages 项目 → Custom domains：

- 添加 `fapiaoxiazi.com`
- 给 `www` 加一条 Redirect Rule：`https://www.fapiaoxiazi.com/*` → `https://fapiaoxiazi.com/$1`，301
- 给旧域 `fapiaobox.download` 加一条 Redirect Rule：`https://fapiaobox.download/*` → `https://fapiaoxiazi.com/$1`，301，保留 query
- SSL/TLS 设为 Full (strict)，开 Always Use HTTPS

**自定义域的 DNS 记录**（Cloudflare 控制台 → `fapiaoxiazi.com` → DNS → Records）：

| 类型 | 名称 | 目标 | 代理 |
|---|---|---|---|
| CNAME | `@` | `fapiaobox.pages.dev` | Proxied（橙色云） |
| CNAME | `www` | `fapiaobox.pages.dev` | Proxied（橙色云） |

两条记录加完后，Pages 的 Custom domains 状态会从 pending 变成 Active，证书自动签发。

`www` 跳 apex 用 Redirect Rule：

- 匹配：Hostname equals `www.fapiaoxiazi.com`
- 动作：Dynamic redirect 到 `concat("https://fapiaoxiazi.com", http.request.uri.path)`，301，保留 query

### 3. GitCode Pages（当前暂缓）

> 2026-12-07：GitCode 新建仓库在创建几分钟后会变成 404（API / 网页 / git 都是），旧仓库 `sssss33/FapiaoBox` 正常。等平台恢复后，用可访问的站点仓库重新推送，再按下面配置。

仓库推上去后，在 GitCode 项目页 → **Pages**：

- 分支：`main`
- 构建命令：`npm run build`
- 输出目录：`dist`
- Node：20

保存后等待 1–2 分钟，访问 `https://gitcode.host/ssssss33/FapiaoBox-Site`。如果平台只支持 HTML 模板，改用 `pages` 分支放 `dist` 内容、html 路径填 `/`。

## 发版后更新官网

```bash
cd site
npm run upload:r2   # 上传新安装包到 R2（需要 r2-credentials.json）
npm run sync
npm run build
npm run preview
# 检查 /download/ 的版本、大小、SHA-256 和官网直链
git add -A
git commit -m "release: vX.Y.Z"
git push origin main
```

之后用 `deploy-cloudflare.cmd` 部署。GitCode 恢复后再 `git push gitcode main`。

### 官网直链（R2）

- 桶：`fapiaobox-downloads`
- 自定义域：`dl.fapiaobox.download`
- 对象：`FapiaoBox-Setup-<version>.exe`
- 元数据：`Content-Disposition: attachment`、`Cache-Control: public, max-age=31536000, immutable`
- 上传脚本：`npm run upload:r2`，读取本地 `r2-credentials.json`（已 `.gitignore`）
- 首次配置：Cloudflare 控制台开通 R2 → 创建 R2 API 令牌（管理员读和写）→ 把 Access Key / Secret 写入 `r2-credentials.json` → `npx wrangler r2 bucket domain add fapiaobox-downloads --domain dl.fapiaobox.download --zone-id <zone> --min-tls 1.2`

> 安装包约 202 MB，超过 Cloudflare Pages 单文件 25 MiB 限制，所以必须放 R2，不能放 Pages。

### R2 成本保护

- 预算警报：`R2 低额度提醒`，阈值 **$1/月**，通知邮箱 `dorothywild368@gmail.com`
- 免费额度：10 GB 存储、100 万 A 类操作、1000 万 B 类操作、出站流量 $0
- 当前用量：约 202 MB 存储、A 类 11 次、B 类 196 次
- 提醒是邮件通知，不是硬性停机；Cloudflare 的「支出限额」Beta 可在 Billing → 支出限额里查看

## 搜索收录

- **百度**：旧域 `https://www.fapiaobox.download` 已验证；**新主域 `fapiaoxiazi.com` 还需要重新验证**（旧 meta 只对旧域有效），验证后提交 `sitemap-0.xml`（百度不支持索引型 sitemap）。
- **Google**：旧域 URL 前缀已验证；**新主域需要新建 URL 前缀资源并重新验证**，再提交 `sitemap-index.xml`。
- **Bing / Yandex**：IndexNow 已按新域 `fapiaoxiazi.com` 提交，返回 202；key 文件仍是 `public/fapiaobox2026a1b2c3d4.txt`。
- 旧域现在 301 到新主域，旧验证 meta 保留在 `src/layouts/Base.astro` 不影响新域；新域验证 token 拿到后再替换/追加。

## 文案与素材纪律

- 所有数字只取自 `src/data/release.json` 和 `app/docs`；不写「免费」「数据加密」「识别率 99%」「后台自动收票」。
- 必须保留：未签名提示、锁屏只保护入口、卸载会删除 data/bak/config。
- 首页样图以纯虚构的高保真界面为主；打印步骤的行程单使用真实票据局部，已裁掉抬头/二维码，手机号与详细地址已处理，源文件不发布。
- 换 UI 后重新生成 `site/public/home/mock-*.png`；行程单素材为 `site/public/home/itinerary-real.png`。
- 修改首页/下载页文案时，先读 `../app/docs/DESIGN-PRINCIPLES.md`：不写复述标题的副标题。

## 目录

```
src/
  assets/           首屏截图
  components/       Header / Footer / Logo / Icon
  content/docs/     同步生成的公开文档
  data/release.json 版本、大小、校验值、下载 URL
  layouts/          Base / DocLayout
  pages/            首页、下载、指南、日志、法务、关于、404
  styles/           设计令牌与全局样式
scripts/            sync / check / OG 生成
public/             favicon、OG、robots、_headers
```

## 内容与广告（AdSense 准备）

- 内容栏目：`/guides/`，23 篇原创文章；文章页在 `/guides/<slug>/`，第二、三批文章带站内配图（`public/guides/fig-*.png`）。
- 广告位组件：`src/components/AdSlot.astro`；配置在 `src/data/ads.json`，已启用 AdSense 脚本（`ca-pub-5166239560681318`），但广告单元 slot 仍为空，文章页暂不输出广告。
- AdSense 脚本分支已在 `Base.astro` 预留；拿到发布商 ID 后填 `ads.json`，再改 `public/_headers` 的 CSP、`public/ads.txt` 和隐私说明。
- 状态：23 篇文章已上线；AdSense 网站已验证并提交审核；`ads.txt`、CSP、隐私「广告与 Cookie」已更新；CMP 等审核通过后配置。
- 详细步骤：`../app/docs/AdSense-接入准备-2026-12-08.md`。


## 统计后台（/admin）

桌面端匿名心跳与下载计数落在 Pages 的 D1 数据库 `fapiaobox-stats`，官网 `/admin/` 用账号密码登录查看汇总。

### 首次配置

1. 建表（已有库执行一次即可）：

   ```bash
   npx wrangler d1 execute fapiaobox-stats --remote --file=migrations/0001-stats.sql
   npx wrangler d1 execute fapiaobox-stats --remote --file=migrations/0002-site-tools.sql
   ```

2. 生成管理员密码哈希与会话密钥，并按输出设置三个 Pages 环境变量（Production）：

   ```bash
   node scripts/admin-password.mjs
   npx wrangler pages secret put ADMIN_USER --project-name fapiaobox
   npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name fapiaobox
   npx wrangler pages secret put ADMIN_SESSION_SECRET --project-name fapiaobox
   ```

3. 部署 GitHub 下载快照定时任务（每小时抓快照，并清理 1 年前的明细）：

   ```bash
   cd stats-cron
   npx wrangler deploy
   ```

4. 重新部署站点后访问 https://fapiaoxiazi.com/admin/ 。

### 数据口径

- 活跃设备：桌面端每 6 小时向 `/api/ping` 上报一次（随机安装标识 + 版本号），按天按设备去重；设置里「匿名使用统计」可关闭。
- 官网直链：首页 / 下载页主按钮走 `/api/download?v=<version>`，按天 + IP/UA 哈希去重后 302 到 R2。
- 应用内更新：桌面端下载更新前上报 `update_download`，按天 + 设备 + 渠道去重，用来把自动更新从 GitHub/GitCode 总下载里区分开。
- GitHub Releases：`stats-cron` 每小时抓 `download_count` 存快照，面板展示累计值与统计上线后的增量。
- 网站工具：在线合并（`/api/use` → `merges`）与 XML 阅读器（`/api/xml-use` → `xml_uses`）按成功事件计数，同一浏览器会话只记一次，同一 IP/UA 哈希每小时最多 6 次；面板展示累计、今日、近 30 天与 30 天趋势。
- 隐私说明见 `src/content/docs/zh-cn/privacy.md` 2.9（源文件 `../app/docs/隐私说明.md`）。
