# 李德欣 LEE — 个人作品集

一个无构建依赖的个人作品集站点。版式参考 ZEK Studio 的首页结构，视觉、代码与内容均为独立实现。

## 预览

直接双击 `index.html`，或在当前目录运行：

```bash
node preview-server.js
```

然后访问 `http://127.0.0.1:4173`。

## 当前内容

- 正式域名：`https://leeaigc.art/`。
- Cloudflare Pages：`https://lee-aigc-portfolio.pages.dev/`。
- GitHub 仓库：`https://github.com/w17339909013-debug/lee-aigc-portfolio`。
- 身份：AIGC 动画设计师 / 高级 AI 视觉设计师。
- 结构：首屏、个人介绍与工作经历、精选项目、项目档案、专业能力矩阵、联系。
- 项目分类：AIGC 视觉 / IP 设计 / 商业全案。
- 代表项目：G2 电竞耳机产品视觉、GAWA 原创 IP、RAGNAROK 电竞舞台、经典国风 IP 沉浸舞台。
- 代表商业全案：奇瑞 KARRY × NIKE CIRCLE DANCE LAB、米哈游线上音乐会、杭州亚运会 / 亚残运会、《归龙潮》前瞻发布会。
- 图片来源：`线上作品集素材/` 的 19 张原图，按产品、电竞舞台、GAWA、写实概念与电影肖像分类。
- 图片规格：横向作品统一裁切为 1600 × 900，个人肖像输出为 900 × 1200；项目档案收录 18 张横向画面。

GitHub Pages、自定义域名和 DNS 配置见 [DEPLOY.md](DEPLOY.md)。
Cloudflare Pages 构建与部署见 [CLOUDFLARE.md](CLOUDFLARE.md)。

## 替换内容

所有可替换内容集中在 `data.js`：

- `name` / `brand` / `role` / `year`：姓名、站名、身份描述与年份。
- `email` / `phone` / `location`：联系区信息。
- `portrait`：个人介绍区封面。
- `heroWorks`：首屏作品轮播。
- `works`：精选项目与筛选分类。
- `archive`：项目档案影像。
- `capabilities`：专业能力矩阵。

替换图片时，把文件放进 `assets/`，再给对应条目填写：

```js
image: "assets/your-image.jpg"
```

不填写 `image` 时会保留当前渐变占位图，方便先搭结构。

## 图片分类映射

- 产品：`产品1/2/3` → `work-product-detail-01 / work-product-hero / work-product-detail-02`
- 电竞舞台：`电竞舞台1 / (1) / (2)` → `work-esports-hero / work-esports-live-01 / work-esports-atmosphere`
- GAWA：`gawa1–6` → `work-gawa-hero / work-gawa-character-02 / work-gawa-world / work-gawa-scene-01/02/03`
- GAWA 产品：`gawa产品 (1)–(4)` → `work-gawa-product-01/02/03/04`
- 写实概念：`写实概念1/2` → `work-concept-01/02`
- 电影肖像：`黑白幽影电影肖像` → `portrait-cinematic`

## 文件结构

- `index.html`：页面结构与文案。
- `styles.css`：视觉系统、响应式布局与动效。
- `data.js`：作品、档案、能力与联系信息。
- `app.js`：轮播、筛选、弹层、视图切换与滚动动效。
- `assets/`：图片、纹理与图标。
- `preview-server.js`：本地静态预览服务。

## 已包含的交互

- 首屏分类切换与前后作品轮播。
- 作品分类筛选与项目详情弹层。
- 项目档案「聚焦 / 平铺」双视图与自动切换。
- 能力卡片点击后跳转并筛选对应项目。
- 移动端菜单。
- 滚动进入动效与减少动态效果适配。
- 桌面、平板、手机三档响应式布局。

## 动效系统

- 鼠标跟随：低透明度光晕、延迟环形指针与跟随微倾斜，仅在精细指针设备启用。
- 首屏：标题与媒体分层入场，滚动时产生推近、位移和淡出视差。
- 滚动：顶部阅读进度、当前导航高亮、章节标题和分隔线依次展开。
- 内容：作品图片裁切揭示、文案错峰进场、档案切换过渡、能力卡片分层显现。
- 数据：关于区数字在进入视口后递增。
- 降级：触屏设备关闭光晕与倾斜；`prefers-reduced-motion` 下取消动画并直接显示全部内容。
