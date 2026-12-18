## 数据

- `public/data/` 下的 JSON 是最终数据，直接编辑维护
- `npm run build` / `npm run dev` 不会触发 sync-data
- 修改品种信息需同时更新 `catalog.json`、`details/{id}.json`、`merged-cultivars.json`
- `npm run sync-data` 会从 `data-source/` 重建数据，覆盖手动修改，慎用

## Web

- `src/App.tsx`（React 19 + BrowserRouter）承载全部页面：`/`、`/catalog`、`/rhs-awards`、`/favorites`、`/cultivar/:id`；旧 `#/xxx` 链接在 `main.tsx` 中重写到新路径
- 搜索依赖 JSON 里预计算的 `search_index`（英文名、中文名、别名、分类、拼音全拼与首字母），`matchesQuery()` 只做子串匹配
- 列表读 `/data/catalog.json`，详情懒加载 `/data/details/{id}.json`；RHS 获奖读 `/data/awards.json`
- 收藏：未登录用 `localStorage`，登录后由 `favoriteSync.ts` 迁移到 Supabase 账户并维护离线队列
- `import.meta.env.DEV` 下启用本地编辑器：`vite.config.js` 的 `dev-record-editor` 中间件提供 `/__dev/record`、`/__dev/upload-image`、`/__dev/image-action`，直接写回 `data-source`

## 小程序 (mini/)

- Taro 4.2.0 + React 18 + TypeScript + Webpack 5
- **绝不**在 `config/index.ts` 中设置 `chain.optimization.runtimeChunk(false)`，会导致页面模块与 app 模块缓存隔离，`Current.app` 为 null
- `project.config.json` 中 `es6` 和 `enhance` 必须为 `false`
- 流行品种 ID 维护在 `mini/src/pages/popular/popular-ids.json`（包内 JSON，51 条），源文件是 `public/data/popular-ids.json`，由 `npm run sync-mini-popular-ids` 同步；Web 端已无流行页面
- 数据与图片基址配置在 `mini/.env.development` / `mini/.env.production`，均指向 `https://tanghuaizhe.github.io/maple`
- tabBar 只有 目录 / RHS 获奖 / 收藏；`popular`、`search`、`about` 是普通页面

## 部署

- 唯一线上环境：GitHub Pages（`https://tanghuaizhe.github.io/maple/`），推 `main` 触发 `.github/workflows/deploy-pages.yml`
- Pages 产物只含应用、JSON 与 `public/thumbs`；原图目录和 `user-images` 被 CI 显式排除
- Firebase Hosting 与腾讯云 CloudBase 的脚本/配置仅保留作历史回滚，不是发布目标

## 品种列表

- 品种：580 个（`public/data/catalog.json` + `details/*.json`）
- 流行品种：51 个，仅小程序使用
- RHS 获奖：29 个，来自 `public/data/awards.json`
