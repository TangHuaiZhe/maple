# 日本枫树展示应用 Web + 微信小程序

日本枫树品种百科，涵盖 580 个品种，支持中英文双语、拼音搜索、RHS 获奖浏览、收藏管理。

Web 线上地址：[https://tanghuaizhe.github.io/maple/](https://tanghuaizhe.github.io/maple/)

## 功能

- **品种目录** — 580 个品种按拉丁名 A–Z 分组浏览，无限滚动；卡片优先使用编辑图/缩略图，支持中英文搜索（含拼音）与分类筛选
- **RHS 获奖** — 29 个英国皇家园艺学会推荐品种，网格展示
- **收藏与登录** — 未登录时保存在本机；Web 端可用邮箱免密码登录，并在不同设备间同步收藏
- **品种详情** — 养护信息、多源图片画廊（RHS / Mr Maple / Herter / NCSU / Conifer Kingdom / JMAC）
- **分享** — 小程序支持转发给好友
- **双语** — 首次访问按浏览器首选语言自动选择中文或英文，手动切换后记住用户选择

## 目录结构

```
src/App.tsx          Web 应用（React + React Router）
src/styles.css       Web 样式
mini/                微信小程序（Taro 4 + React + TypeScript）
public/data/         数据文件（直接维护，不由脚本生成）
  catalog.json       品种列表（580 条，含搜索索引）
  awards.json        获奖品种（29 条，运行时加载）
  meta.json          元数据（计数、分类）
  details/*.json     单品种详情（580 个文件）
  merged-cultivars.json  完整合并数据（用于一致性校验）
  image-thumbs.json  缩略图清单
public/thumbs/       WebP 缩略图（w480 / w960，Web 与小程序共用）
data-source/         原始数据快照与约 1.1 GB 原图（public/*-images 为符号链接）
scripts/             数据同步、图片抓取/缩略图、SEO 生成与部署脚本
```

## 数据维护

`public/data/` 下的 JSON 文件是**最终数据**，直接编辑维护。

- 修改品种中文名：编辑 `catalog.json` + `details/{id}.json` + `merged-cultivars.json`
- 修改流行品种列表：编辑 `public/data/popular-ids.json`，小程序副本会在 `npm run mini:build` / `npm run mini:dev` 前自动同步
- `npm run build` / `npm run dev` **不会**自动重新生成数据
- 如需从源数据重建：`npm run sync-data`（会覆盖手动修改，慎用）

### 渲染链路与数据准源（Web + 小程序）

- Web 列表页：运行时请求 `/data/catalog.json`（`src/dataUtils.ts` -> `loadCatalog()`）
- Web 详情页：运行时请求 `/data/details/{id}.json`（`src/dataUtils.ts` -> `loadCultivar()`）
- Web RHS 获奖页：运行时请求 `/data/awards.json`（`src/dataUtils.ts` -> `loadAwardRecords()`），再由 `resolveAwardSelections()` 关联列表数据
- 小程序列表页：运行时请求 `/data/catalog.json`（`mini/src/services/catalog.ts`）
- 小程序详情页：运行时请求 `/data/details/{id}.json`（`mini/src/services/cultivar.ts`）
- 小程序流行品种：读取包内 `mini/src/pages/popular/popular-ids.json`，由 `npm run sync-mini-popular-ids` 从 `public/data/popular-ids.json` 同步

结论：运行时“最终准源”是 `public/data/catalog.json`（列表）和 `public/data/details/{id}.json`（详情）；`public/data/merged-cultivars.json` 主要用于一致性校验和维护流程。

## 开发

```bash
npm install
npm run dev          # Web 开发服务器
```

## 构建

```bash
npm run build        # Web 生产构建
npm test             # 单元测试
npm run check:data   # 检查数据一致性与图片路径
npm run check:build  # 数据检查 + 单元测试 + Web 构建
npm run image:audit  # 审计图片体积、超大文件、未引用图片
npm run image:thumbs # 预览缩略图生成计划（dry-run，不写文件）
npm run image:thumbs:write # 生成 public/thumbs 下的 WebP 缩略图
```

## Web 登录与收藏同步

Web 端使用 Supabase（托管数据库与认证服务）的邮箱登录链接，不保存密码。公开项目地址和 publishable key（公开发布密钥）位于 `supabase.public.json`；该密钥会进入浏览器代码，不能替换为 `service_role` 或其他私钥。

- 登录回调地址：`https://tanghuaizhe.github.io/maple/`
- 收藏表迁移：`supabase/migrations/202611280001_maple_favorites.sql`
- 数据库启用 RLS（行级安全策略），登录用户只能读取、添加和删除自己的收藏
- 旧的浏览器收藏会在首次登录后迁移到该账户；断网操作保留在按用户隔离的本地队列，联网后自动重试
- 本地开发可使用 `http://localhost`；邮件链接必须返回允许列表中的 HTTPS 线上地址或已配置的本地地址

如需更换 Supabase 项目，可设置 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_PUBLISHABLE_KEY` 覆盖公开配置。两者必须来自同一项目。

缩略图默认生成 `w480`、`w960` 两档 WebP 到 `public/thumbs/{source-dir}/{cultivar-id}/{file-base}-w{width}.webp`。默认只处理 `public/data/` 引用到的图片，并跳过小于 250 KB 的非封面源图。常用增量生成：

```bash
npm run image:thumbs -- --source-dir=mrmaple-images
npm run image:thumbs:write -- --source-dir=mrmaple-images --limit=100
npm run image:thumbs:write -- --covers-only # 只为目录封面生成小程序/Web 卡片缩略图
```

## 部署

### GitHub Pages（唯一 Web 线上环境）

- 线上地址：[https://tanghuaizhe.github.io/maple/](https://tanghuaizhe.github.io/maple/)
- 发布源：`main` 分支的 `.github/workflows/deploy-pages.yml`
- 每次推送到 `main` 后，GitHub Actions（GitHub 自动化工作流）会执行数据检查、单元测试和生产构建，再部署 `dist/`
- Pages 产物包含应用、JSON 数据及 `public/thumbs/` 中的 WebP 缩略图；约 1.1 GB 的来源原图不进入 Pages 产物
- `user-images`（本地编辑时上传的图片）同样被 CI 排除，引用 `/user-images/...` 的详情图在线上不会显示
- Pages 使用 480px/960px 缩略图独立运行，不依赖 Firebase 或 CloudBase
- Microsoft Clarity（微软网站分析）已在 `index.html` 接入
- 构建会为首页、目录、RHS 获奖页和 580 个详情页生成可直接抓取的 HTML、规范链接、社交元数据、JSON-LD（结构化数据）、`sitemap.xml`（站点地图）和 `robots.txt`（爬虫规则）

线上快速验证：

```bash
curl -I -L 'https://tanghuaizhe.github.io/maple/'
curl -I -L 'https://tanghuaizhe.github.io/maple/data/catalog.json'
```

### 已下线的历史环境

- Firebase Hosting：`https://maple-684e2.web.app`
- 腾讯云 CloudBase：`https://cloud1-d0gq8e1gidc917363-1309536005.tcloudbaseapp.com`

相关构建脚本和配置暂时保留，只用于历史追溯或显式回滚，不再作为线上发布目标。

## 微信小程序

小程序位于 `mini/`，技术栈 Taro 4.2.0 + React 18 + TypeScript。

```bash
cd mini && npm install
npm run mini:build   # 生产构建（单次）
npm run mini:dev     # 监听模式：修改源文件自动重编译，配合微信开发者工具实时预览
```

在微信开发者工具中打开 `mini/` 目录（`miniprogramRoot` 指向 `dist/`）。

小程序页面：catalog（目录）、awards（RHS 获奖）、favorites（收藏）、cultivar-detail（详情）、popular（流行）、search（搜索）、about（关于）

小程序 Tab（`mini/src/app.config.ts`）：目录 / RHS 获奖 / 收藏；`popular`、`search`、`about` 为普通页面，不在 tabBar 中

小程序源码中的数据与图片地址已切换为 `https://tanghuaizhe.github.io/maple`，并使用 Pages 上的缩略图。已发布的小程序不会自动取得这项配置变更，仍需在微信开发者工具中重新构建、上传和发布。

如果微信开发者工具开启了域名校验，需要将 `https://tanghuaizhe.github.io` 配置为小程序的合法 request 域名；本地开发可继续使用开发者工具的校验豁免。

### 小程序关键配置

- `config/index.ts` — **不要**设置 `runtimeChunk(false)`，Taro 默认的 `runtimeChunk: { name: 'runtime' }` 是必须的
- `project.config.json` — `es6: false`、`enhance: false`（Taro 产物不需要二次编译）

## Git

- 提交：源代码 + `public/data/` + `data-source/`
- 忽略：`node_modules/`、`dist/`、`mini/dist/`、`mini/node_modules/`
- 图片资产较大，推远端时建议考虑 Git LFS
