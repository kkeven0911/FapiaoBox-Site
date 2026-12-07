@echo off
REM 复制本文件为 cloudflare.env.cmd，填入自己的值；不要把 cloudflare.env.cmd 提交到仓库。
REM
REM Token 创建位置：
REM   Cloudflare Dashboard -> My Profile -> API Tokens -> Create Token
REM 需要的权限：
REM   Account -> Cloudflare Pages -> Edit
REM   Zone    -> Zone             -> Read
REM 资源范围：你的账号 + fapiaobox.download
REM
REM Account ID 在 Dashboard 右侧栏或域名 Overview 页面可以看到。

set CLOUDFLARE_API_TOKEN=cf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
set CLOUDFLARE_ACCOUNT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
REM 可选；不填则按域名自动查
REM set CLOUDFLARE_ZONE_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
