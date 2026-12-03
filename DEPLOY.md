# 部署到 GitHub Pages 与 leeaigc.art

## 当前站点配置

- 静态站点根目录：当前 `portfolio/` 目录。
- GitHub 仓库：`https://github.com/w17339909013-debug/lee-aigc-portfolio`
- GitHub Pages：已启用，发布分支 `main`，目录 `/`。
- Pages 构建：已成功完成。
- 自定义域名：`leeaigc.art`。
- GitHub Pages 域名文件：`CNAME`。
- Jekyll 已关闭：`.nojekyll`。
- 页面规范网址、Open Graph、Twitter Card 和 Person 结构化数据已指向 `https://leeaigc.art/`。

## GitHub 上传

1. 在 GitHub 新建仓库，例如 `lee-aigc-portfolio`，不要自动添加 README。
2. 上传当前目录的全部文件，确保 `index.html` 位于仓库根目录。
3. 在仓库 `Settings → Pages` 中选择：
   - Source：`Deploy from a branch`
   - Branch：`main`
   - Folder：`/ (root)`
4. 等待 GitHub Pages 首次发布完成。

## DNS 设置

域名必须先完成注册或转入，并能在域名服务商处编辑 DNS。当前注册局 RDAP 返回 `Object not found`，公网 DNS 也返回“DNS 名称不存在”，因此该域名尚未注册。

根域名 `leeaigc.art` 添加以下 A 记录：

| 类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |

可选：为 `www` 添加指向 GitHub Pages 地址的 CNAME：

| 类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| CNAME | www | `w17339909013-debug.github.io` |

如果域名服务商支持 AAAA，也可以添加 GitHub Pages 的 IPv6 记录：

```text
2606:50c0:8000::153
2606:50c0:8001::153
2606:50c0:8002::153
2606:50c0:8003::153
```

## 启用 HTTPS

DNS 生效后，在 GitHub 仓库的 `Settings → Pages` 中等待域名检查通过，再启用 `Enforce HTTPS`。证书签发通常需要几分钟到 24 小时。

## 本地预览

```powershell
cd C:\Users\Administrator\Desktop\赛诺动力测试\portfolio
node preview-server.js
```

访问 `http://127.0.0.1:4173`。
