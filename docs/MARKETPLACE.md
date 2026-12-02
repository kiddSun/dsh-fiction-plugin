# 上架到插件市场

市场（dshmarket / Discover）读的是 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 这份精选列表。列表里只收录**已发布到 npm** 的包，所以顺序是：先发 npm，再提 PR。

## 1. 发布 npm

```sh
npm login                 # 只需要一次
npm pack --dry-run        # 确认包里没有作品数据、只含代码与文档
npm publish
npm view dsh-fiction-plugin version
```

包名 `dsh-fiction-plugin` 已在 npm 上确认可用（2026-12）。如果之后被占用，改成 `dsh-fiction` 或带 scope 的名字，同时更新 `package.json`、`build.mjs` 里的 `__ModuleLoader__` id、`cordis.patch.yml` 的 name，并重新构建。

发布前检查：

- `package.json` 有 `dsh.bundle.patch`、`dsh.client.platform: web`；
- `exports["./client"]` 指向构建好的 `client.js`；
- `engines.dsh` 已声明；
- `icon.svg` 存在且小于 256 KiB；
- `client.js` 是最新的（`npm publish` 会跑 `prepack` 自动构建）。

## 2. 提 PR 到 awesome-dsh-plugin

在 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 的 `README.md`（以及 `README.zh.md`）里，找到 **Workflow & Automation** 分类，加一条：

```md
- [kiddSun/dsh-fiction-plugin](https://github.com/kiddSun/dsh-fiction-plugin) - Long-form fiction studio for DSH: a multi-book bookshelf with covers, volumes and chapter cards, characters, dungeons, factions, foreshadowing, a per-chapter manuscript editor, and agent tools (fiction_brief / fiction_content) that read the whole book architecture and draft a chapter into place.
```

提交前对照他们的 [contributing.md](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)：

- 能通过 `dsh plugin add` 安装；
- 一行描述与实际功能一致（他们真的会核对）；
- 分类正确；
- 仓库可访问、有 README、有 LICENSE。

PR 合并后，市场与两个镜像（`awesome-dsh-plugin.com`、`dshmarket.com`）通常一天内自动收录。

## 3. 验证

- 在 DSH 的 **Plugins → Discover** 搜索 `dsh-fiction-plugin`，或添加索引源 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json` 后搜索。
- 卡片应显示 npm 版本、DSH 兼容性、README 里的 banner 图。
- 点击安装，刷新页面，左侧栏出现「小说」。

## 注意

- 市场条目来自公开索引，**不会**因为仓库存在就自动上架；必须完成 npm 发布 + PR。
- 不要提交任何作品数据；仓库 `.gitignore` 已排除 `data/`、`books/`、`state.json`、`library.json`。
- 插件描述里不要承诺未实现的功能；市场条目会被人工核对。
