---
title: "第三方开源许可"
description: "随发票匣子分发的第三方组件与许可证。"
updatedAt: "2026-11-30"
---
**版本：** 1.3
**更新日期：** 2026 年 11 月 19 日

发票匣子使用了大量开源软件。感谢这些项目的作者和贡献者。本页列出主要直接依赖及其许可证，方便你了解各组件的授权方式。

> 本页列出的是主要直接依赖，不是完整的三方许可清单。各组件随附的 LICENSE 文件位于其安装位置（后端 `node_modules`、Python `site-packages`、Electron 运行时）；如需完整的第三方许可文本，可通过「关于 → 支持与反馈」联系运营者。

## 1. 桌面运行时

| 组件 | 用途 | 许可证 |
| --- | --- | --- |
| Electron | 桌面应用运行时 | MIT |
| Chromium | 页面渲染内核 | BSD-3-Clause 及附加许可 |
| Node.js | 主进程与后端运行时 | MIT |

## 2. 前端

| 组件 | 用途 | 许可证 |
| --- | --- | --- |
| React / React DOM | 界面框架 | MIT |
| Ant Design | 组件库 | MIT |
| Element Plus Icons（经 iconfont「后台线性图标库」引入） | 界面图标 | MIT |
| Zustand | 状态管理 | MIT |
| dayjs | 日期处理 | MIT |
| china-division 行政区划数据（pca.json） | 出差地点省/市/区县模糊匹配 | MIT（npm 元数据；数据目录另有来源说明） |
| react-markdown / remark-gfm | Markdown 文档渲染 | MIT |
| Vite | 构建工具 | MIT |

## 3. 后端

| 组件 | 用途 | 许可证 |
| --- | --- | --- |
| Fastify | 本机 HTTP 服务 | MIT |
| @fastify/multipart | 文件上传 | MIT |
| @fastify/static | 静态资源服务 | MIT |
| ImapFlow | 邮箱 IMAP 收信 | MIT |
| mailparser | 邮件与附件解析 | MIT |
| SQLite（Node 内置 `node:sqlite`） | 本地数据库 | Public Domain |

## 4. 发票处理与 OCR

| 组件 | 用途 | 许可证 |
| --- | --- | --- |
| Python | 本机脚本运行时 | PSF License |
| Pillow | 图像处理 | MIT-CMU / HPND |
| NumPy | 数值计算 | BSD-3-Clause |
| OpenCV | 图像与二维码处理 | Apache-2.0 |
| pypdfium2 / PDFium | PDF 渲染与页面栅格化 | Apache-2.0 / BSD-3-Clause |
| pdfplumber / pdfminer.six | PDF 文本与坐标提取 | MIT |
| pypdf | PDF 合并与页面嵌入 | BSD-3-Clause |
| RapidOCR / PP-OCR 模型 | 离线文字识别 | Apache-2.0 |
| ONNX Runtime | 离线模型推理 | MIT |
| Tesseract | 离线 OCR（可选组件） | Apache-2.0 |
| easyofd | OFD 文档解析 | Apache-2.0 |
| ReportLab | PDF 生成 | BSD-3-Clause |
| Noto Sans SC | XML 数据票面字体 | SIL OFL 1.1 |
| PyYAML / xmltodict / loguru | 配置、XML 与日志工具 | MIT |

## 5. 特别说明

### 5.1 PDFium

PDFium 采用 BSD-3-Clause 许可，二进制中还包含若干第三方组件（字体、图像编解码、压缩等）的许可文本；这些文本随 `pypdfium2` 包及 PDFium 二进制一起分发。本项目不修改 PDFium，仅通过 pypdfium2 调用其渲染与文本接口。

### 5.2 Chromium

Chromium 的许可证包含 BSD-3-Clause 及若干附加许可。Electron 分发的 Chromium 二进制文件附带完整许可文本。

### 5.3 字体与图标

界面中使用的系统字体由操作系统提供；XML 数据票面随包使用 Noto Sans SC（SIL OFL 1.1），其许可证文本位于 `invoice-tools/fonts/OFL.txt`。项目自绘图标和随包图标按其来源许可使用，第三方图标库的使用遵循其项目许可证。

### 5.4 天气数据与城市坐标

- **7Timer!**（`7timer.info`）是出差天气的数据来源。接口无需密钥，但其文档声明数据**不得用于商业用途**；天气功能因此可在「配置 → 通用 → 出差计划」关闭，商业版需替换为已授权的天气服务。
- **城市坐标表**：`app/backend/src/lib/weather/cityGeo.ts` 由 `app/scripts/gen-city-geo.mjs` 从阿里云 DataV GeoAtlas 的行政区划中心点生成（2026-11-20 抓取，省级 + 地级共 367 条）。只使用坐标数值，不使用边界几何数据；坐标属事实性数据，随包分发不改变其来源。
- **天气图标**：`app/frontend/src/features/trip/weather-icons/*.svg` 为本项目自有素材，随应用分发；不依赖第三方天气图标库。

## 6. 许可证类型说明

- **MIT**：允许使用、复制、修改、合并、发布、分发、再许可和销售，需保留版权与许可声明。
- **ISC**：与 MIT 类似，需保留版权与许可声明。
- **BSD-3-Clause**：允许再分发与修改，需保留版权声明、许可文本，且不得用作者名义为衍生作品背书。
- **Apache-2.0**：允许商业使用与修改，需保留版权、许可与 NOTICE 声明，并提供许可证副本。
- **SIL OFL 1.1**：允许使用、嵌入、修改与随软件分发字体，需保留版权与许可证文本，且不得单独售卖字体。
- **Public Domain**：不受版权限制，可自由使用。

## 7. 获取完整许可文本

各组件随附的 LICENSE / NOTICE 文件位于安装目录的 `resources` 下。你也可以通过应用「关于 → 支持与反馈」中的联系方式，向运营者索取完整的第三方许可清单。

如你认为本页遗漏了某个组件或标注有误，请通过上述渠道告知我们，我们会核实并更新。
