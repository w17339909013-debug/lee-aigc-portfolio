# Cloudflare Pages 部署

## 构建产物

```powershell
node scripts/build-cloudflare-pages.mjs --site-url=https://lee-aigc-portfolio.pages.dev
```

输出目录：`dist/`

构建脚本会自动识别常见框架：

- 无框架的 `index.html`：Static HTML。
- Vite / Astro：`dist`。
- SvelteKit：`build`。
- Nuxt：`.output/public`。
- Next.js：仅支持静态导出或 Cloudflare 适配器。
- 其他带 `build` 脚本的项目：执行对应包管理器构建。

当前项目识别为 `Static HTML`，产物只包含页面实际引用的图片，不包含旧素材、Git 信息或开发文件。

## Wrangler 直接部署

前提：安装 Wrangler，并完成 Cloudflare 登录。脚本会在没有全局 Wrangler 时自动通过国内 npm 镜像调用 `wrangler@3.90.0`。

```powershell
pnpm add -g wrangler
wrangler login
```

运行部署脚本：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-cloudflare-pages.ps1 `
  -ProjectName lee-aigc-portfolio `
  -Branch main
```

也可以在 CI/服务器环境使用 API Token：

```powershell
$env:CLOUDFLARE_API_TOKEN = "<token>"
$env:CLOUDFLARE_ACCOUNT_ID = "<account-id>"
powershell -ExecutionPolicy Bypass -File scripts/deploy-cloudflare-pages.ps1
```

脚本会：

1. 自动构建 `dist/`。
2. 检查 Cloudflare 登录状态。
3. 创建 Pages 项目（不存在时）。
4. 执行生产分支部署。
5. 从 Wrangler 输出中解析并打印 `PUBLIC_URL`。

## Git 集成

Cloudflare 控制台使用以下设置：

| 设置 | 值 |
| --- | --- |
| Git 仓库 | `w17339909013-debug/lee-aigc-portfolio` |
| Production branch | `main` |
| Framework preset | None |
| Build command | `node scripts/build-cloudflare-pages.mjs` |
| Build output directory | `dist` |
| Root directory | `/` |
| Node version | `22` |

GitHub Actions 自动部署文件也已包含：

`.github/workflows/deploy-cloudflare-pages.yml`

需要在 GitHub 仓库中配置：

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- 可选仓库变量：`CLOUDFLARE_PAGES_URL`

## 公开地址

当前生产地址：

`https://lee-aigc-portfolio.pages.dev/`

构建产物已通过 Wrangler 完成首次生产部署，当前页面、样式、脚本和图片资源均验证为 HTTP 200。
