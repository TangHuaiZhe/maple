# Repository Guidelines

## 项目结构
- `src/App.tsx` — Web 应用与全部页面（React 19 + React Router，BrowserRouter，兼容旧 `#/` 链接重定向）
- `src/dataUtils.ts` — 数据加载、资源 URL 解析、缩略图、cache-bust、dev 编辑接口
- `src/cultivarViewUtils.ts` / `rhsUtils.ts` / `awardsUtils.ts` — 搜索匹配、RHS 字段、获奖条目解析
- `src/i18n.ts` / `preferences.ts` — 双语文案、语言与发现开关偏好
- `src/cloud.ts` / `favoriteSync.ts` — Supabase 登录与收藏同步（离线队列）
- `src/types.ts` — 数据模型；`src/styles.css` — Web 样式
- `mini/` — 微信小程序（Taro 4.2 + React 18 + Webpack 5）
- `public/data/` — **最终数据**，直接编辑维护，构建不会覆盖
- `public/thumbs/` — WebP 缩略图与 `image-thumbs.json` 清单
- `data-source/` — 原始数据快照与约 1.1 GB 原图（`public/*-images` 为指向此处的符号链接）
- `scripts/` — 数据同步、图片抓取、缩略图、SEO 生成与部署脚本

## 常用命令
- `npm run dev` — Web 开发服务器（dev 下启用 `__dev` 数据/图片编辑接口）
- `npm run build` — `vite build` + `generate-seo.ts`，产物到 `dist/`
- `npm test` — Node `node:test` 单元测试（`tsx` 运行）
- `npm run typecheck` — Web 与 `scripts/` 的 TypeScript 检查（小程序单独用 `npm run mini:typecheck`）
- `npm run check:data` — 校验 `public/data/` 一致性与图片路径
- `npm run check:build` — 数据检查 + 类型检查 + 测试 + 构建
- `npm run image:audit` — 审计图片体积、超大文件、未引用图片
- `npm run image:thumbs` / `npm run image:thumbs:write` — 预览 / 生成缩略图
- `npm run sync-mini-popular-ids` — 同步小程序流行品种列表
- `npm run mini:build` / `npm run mini:dev` / `npm run mini:typecheck` — 小程序
- `npm run sync-data` — 从 `data-source/` 重建 `public/data/`（覆盖手动修改，慎用）

## 数据维护
- 修改品种信息需同时更新 `catalog.json`、`details/{id}.json`、`merged-cultivars.json`
- 流行品种 ID 以 `public/data/popular-ids.json`（51 个）为源；小程序副本 `mini/src/pages/popular/popular-ids.json` 由 `npm run sync-mini-popular-ids` 同步
- RHS 获奖列表：`public/data/awards.json`（29 条），运行时加载，不是代码常量

## 渲染链路与数据准源
- Web 列表：`/data/catalog.json`（`dataUtils.loadCatalog()`）；详情：`/data/details/{id}.json`（`loadCultivar()`）
- Web RHS 获奖页：`loadAwardRecords()` 读 `/data/awards.json`，再由 `resolveAwardSelections()` 关联 catalog
- Web 无独立「流行」页面（`popular-ids.json` 只服务小程序）
- 小程序列表 / 详情同样读 Pages 上的 `/data/catalog.json` 与 `/data/details/*.json`（`mini/src/services/`）
- 运行时准源：列表 `catalog.json`，详情 `details/{id}.json`；`merged-cultivars.json` 用于一致性校验与维护

## 图片与缩略图
- 原图保留在原路径，不要为缩略图改写原图路径
- 缩略图输出 `public/thumbs/{source-dir}/{cultivar-id}/{file-base}-w480.webp` 与 `-w960.webp`
- 默认只处理 `public/data/` 引用的图片，跳过小于 250 KB 的非封面源图；`--all` 全量
- 生成命令会更新 `public/data/image-thumbs.json`；前端只对 manifest 中存在的图用缩略图，灯箱始终用原图
- 原图与缩略图走 Git LFS（见 `.gitattributes`）；Pages CI 会 `git lfs pull` 缩略图
- Pages 产物只含应用、JSON 与 `public/thumbs`；原图目录与 `user-images` 被 CI 显式排除，因此引用 `/user-images/...` 的详情图在线上为 404（仅本地开发可见）

## 部署
- 唯一线上环境：GitHub Pages（`https://tanghuaizhe.github.io/maple/`），推 `main` 触发 `.github/workflows/deploy-pages.yml`
- CI 依次执行 `check:data` → `test` → `build`，并断言产物无 LFS 指针、无原图目录、体积 < 950 MB
- `deploy:firebase*` 与 `deploy:cloudbase*` 脚本保留仅作历史回滚，不是发布目标

## 小程序注意事项
- `mini/config/index.ts` 中**不要**设置 `runtimeChunk(false)`（会导致 `Current.app` 为 null）
- `mini/project.config.json` 中 `es6: false`、`enhance: false`
- 数据与图片基址在 `mini/.env.development` / `.env.production`，均指向 Pages 站点
- tabBar 只暴露 目录 / RHS 获奖 / 收藏；`popular`、`search`、`about` 为普通页面

## 代码风格
TypeScript（strict）、ES Modules、React 函数组件、2 空格缩进、双引号、分号。组件 `PascalCase`，工具函数 `camelCase`，常量 `PAGE_SIZE` 风格。品种 JSON 文件名与 `id` slug 一致。

## 测试
17 个测试文件（`src/__tests__` + `scripts/__tests__`），使用 Node 内置 `node:test` + `tsx`。改数据、搜索、收藏、SEO 或缩略图逻辑后跑 `npm run check:build`。
