# 小说创作台 · dsh-fiction-plugin

<p align="center">中文 | <a href="./README.en.md">English</a></p>

<p align="center">
  <img src="./docs/banner.svg" alt="小说创作台：书架、大纲、人物、副本、势力、伏笔、正文与 AI 协作" width="880">
</p>

<p align="center"><strong>把一部长篇的骨架，放进 DeepSeek Harness 的侧栏。</strong><br>
<em>书架 · 大纲 · 人物 · 副本 · 势力 · 伏笔 · 正文 · AI 协作</em></p>

<p align="center">
<a href="https://www.npmjs.com/package/dsh-fiction-plugin"><img src="https://img.shields.io/npm/v/dsh-fiction-plugin.svg?style=flat-square" alt="npm"></a>
<a href="./LICENSE"><img src="https://img.shields.io/npm/l/dsh-fiction-plugin.svg?style=flat-square" alt="license"></a>
<a href="https://github.com/kiddSun/dsh-fiction-plugin"><img src="https://img.shields.io/badge/GitHub-kiddSun%2Fdsh--fiction--plugin-181717?style=flat-square&logo=github" alt="GitHub"></a>
<img src="https://img.shields.io/badge/DSH-%E2%89%A5%200.2.2--rc.5-4B6BFB?style=flat-square" alt="DSH">
</p>

<p align="center"><code>dsh plugin --profile &lt;profile&gt; add dsh-fiction-plugin</code></p>

---

写长篇最耗神的不是句子，是「第 30 章还记不记得第 3 章埋了什么」。

这个插件把一部长篇的设定、结构、正文放进同一份数据：书架里可以有多本书，每本书的故事完全隔离；大纲、人物、副本、势力、伏笔各有一页；正文按章管理并自动保存。同一份数据也暴露给 agent——它可以读完整本书的架构，再帮你把某一章写出来。

> **一句话：大纲、设定、正文、AI 协作，不再散落在聊天记录和十几个 Markdown 文件里。**

## 目录

- [为什么](#为什么)
- [功能](#功能)
- [安装](#安装)
- [5 分钟上手](#5-分钟上手)
- [AI 协作](#ai-协作)
- [数据与隔离](#数据与隔离)
- [开发](#开发)
- [常见问题](#常见问题)
- [兼容性与许可](#兼容性与许可)

## 为什么

- **架构会散**：卷、章、人物、势力、伏笔、境界体系各写各的，写到后面自己都找不到。
- **AI 缺上下文**：直接把「帮我写第三章」丢给模型，它不知道这本书的规则、人物的欲望、上一章结尾停在哪。
- **多本书会串**：同时写两本，设定和人物很容易互相污染。

这个插件用一套明确的数据模型解决这三件事：单本书一个状态文件，多本书各存一份；正文按章独立文件；给 AI 的不是一句提示，而是整本书的结构化摘要。

## 功能

- **书架**：多本书，各自独立；侧栏左下角固定入口；新建、打开、改名、删除（移到 `trash/`，不直接销毁）、从 JSON 导入为新书。没有书时先引导你建第一本。
- **封面**：每本书可上传 PNG / JPEG / WebP 封面（≤4MB），不传时默认用书名生成文字封面。
- **大纲**：卷 → 章目录；卷有五拍（目标 / 阻碍 / 转折 / 代价 / 新钩子），章节卡含视角、梗概、场景节拍、章末钩子、字数、状态。
- **人物**：欲望、恐惧、缺陷、弧光、语言习惯、秘密，以及人物之间的关系。
- **副本**：进入条件、规则、关卡、阻碍、代价、收获、对主线的改变、涉及人物。
- **势力**：目标、资源、铁律、当前动作、对外关系；自动汇总「别人怎么看它」。
- **伏笔**：埋设位置、回收位置、状态、备注。
- **设定**：作品信息、一句话故事、故事核、基调、境界体系、世界规则、时间线。
- **正文**：按卷/章管理稿件，自动保存、实时字数；右侧（窄屏为上方）常驻本章卡片；一键复制写作指令交给助手起草。
- **方法**：内置一份可直接照做的长篇架构方法：一句话故事核、一卷五拍、副本六件套、势力五要素、伏笔台账、节奏与自检。

所有改动停止输入约半秒后自动落盘；顶栏显示保存状态；整本书可导出 Markdown。

## 安装

**DSH Desktop（推荐）**

打开 Settings → Plugins，搜索 `dsh-fiction-plugin`，点击安装，然后刷新页面。

**命令行**

```sh
dsh plugin --profile <profile> add dsh-fiction-plugin
```

`<profile>` 换成你正在用的 profile（Desktop 默认是 `desktop`，Web 默认是 `web`）。

**从源码 / 本地目录**

```sh
git clone https://github.com/kiddSun/dsh-fiction-plugin.git
cd dsh-fiction-plugin
dsh plugin --profile <profile> add .
```

安装后在左侧栏出现「小说」入口。首次打开如果是空书架，会先让你新建一本。

## 5 分钟上手

1. **建书**：填书名、题材（下拉预设或自定义）、目标字数。
2. **写故事核**：设定 → 作品信息 + 故事核。一句话说清「谁、想要什么、被什么挡住、代价是什么」。
3. **立卷**：大纲 → 新建卷，写这一卷的五拍。
4. **拆章**：给卷加章节，每章写三件事：梗概、场景节拍、章末钩子。
5. **建人物**：至少一个主角、一个让他难受的人；填欲望、恐惧、缺陷。
6. **开始写**：正文 → 选章 → 写，或复制写作指令交给 AI 起草。

不知道先填什么，就按「方法」页的顺序来。

## AI 协作

插件向 agent 暴露 5 个工具：

| 工具 | 作用 |
| --- | --- |
| `fiction_books` | 列出 / 新建 / 切换 / 改名 / 删除书 |
| `fiction_brief` | 读整本书架构 + 目标章节卡 + 上一章结尾，专为起草准备 |
| `fiction_content` | 读取 / 覆盖 / 追加某一章正文，自动同步字数与状态 |
| `fiction_read` | 按实体读取：大纲、人物、副本、势力、伏笔、设定、总览 |
| `fiction_edit` | 增删改与排序任何实体，支持指定书 |

**起草一章的流程**

1. 正文页选中章节，点「复制写作指令」。
2. 把指令粘贴到对话框发送。
3. 助手会先用 `fiction_brief` 读整本书的结构、人物的欲望与恐惧、本章卡片和上一章结尾，再写正文，最后用 `fiction_content` 存回这一章。
4. 回到正文页改稿；字数、状态、书架统计自动更新。

**可以直接这样说**

> 读一下《雾隐山河》的完整架构，写第三章，写完存回去。

> 检查前五章，人物的选择和他们各自的欲望、恐惧是否一致。

> 卷二还缺一个副本，按「规则能被钻空子」的要求设计一个，放进大纲。

> 把所有未回收的伏笔列出来，哪些应该在这一卷收掉？

## 数据与隔离

```
$DSH_HOME/fiction/
├── library.json                     书架索引（当前书 + 每本摘要）
├── books/<bookId>/state.json        单本书的全部设定与大纲
├── books/<bookId>/cover.png         可选封面（jpg / webp 同理）
├── books/<bookId>/chapters/<id>.md  每章正文
└── trash/<bookId>-<时间>/           删除的书，可手动找回
```

- 默认在 `~/.dsh/fiction/`，可在插件配置 `dataDir` 改到项目目录（适合跟稿件一起进 git）。
- 单本书一个文件、单章一个文件：写作时不会因为几百章正文把整个状态文件撑爆。
- 写入是临时文件 + `rename` 的原子替换；书文件损坏会先留档成 `state.corrupt-*` 并暂停写入；书架索引丢失会从 `books/` 重建。
- **作品数据不会进入插件仓库**：仓库里只有代码、测试和文档，`.gitignore` 也显式排除了数据目录。

## 开发

使用 Node.js 18 或更新版本，在仓库根目录执行：

```sh
npm ci
npm run typecheck
npm test
npm run build
```

- `src/client/entry.tsx` 注册 DSH 面板，`app.tsx` 管理导航与页面布局。
- `features/` 按工作区拆分页面，`components/` 提供共享控件，`hooks/use-novel.ts` 管理书架、作品状态和自动保存。
- `domain/` 定义作品数据类型和本地状态操作，`host/api.ts` 封装宿主请求。界面结构样式位于 `styles.css`，配色与响应式布局位于 `workspace-theme.css`。
- `components/shadcn/` 提供按钮、表单控件和卡片，`components/magicui/` 提供点阵和边框效果。组件样式集中在插件面板内。
- `npm run build` 先检查类型，再由 esbuild 生成 `client.js`。React 运行时由 DSH 提供。客户端改动重新构建并刷新页面即可查看，宿主侧 `index.js` 和 `lib/` 的改动需要重新安装 bundle 或重启 DSH。

## 常见问题

**装了但侧栏没有「小说」？**
确认插件在 Settings → Plugins 里处于启用状态，然后刷新页面（Cmd+R）。宿主侧的改动需要重启 DSH 才会生效。

**删除书会丢稿吗？**
不会。删除只是把 `books/<id>/` 移到 `trash/<id>-<时间>/`，需要彻底删除时再手动清理。

**一本书能写多少章？**
没有硬上限；正文按章拆分，状态文件只存卡片和摘要，千章级别不会因为正文而变慢。

**可以和别的写作插件一起用吗？**
可以。数据完全独立；如果你另有 Markdown 稿件，可以用「导出」生成大纲，或从 JSON 导入。

**数据在 git 里冲突了怎么办？**
每本书是独立文件；冲突时优先保留你自己的版本，并把另一份改名成 `state.conflict-*` 留档。插件读取失败会自动留档损坏文件，不会静默覆盖。

## 兼容性与许可

- 需要 DSH `>= 0.2.2-rc.5`（依赖 Web 面板的 slot 与宿主 HTTP 路由）。
- MIT License，见 [LICENSE](./LICENSE)。
- 作品保存在本地。主动使用 AI 写作时，所选模型服务会收到写作上下文。生成摘要时，该服务会收到所选章节的正文。

### AI 模型设置

在左侧栏「方法」上方点击「AI 设置」，添加 OpenAI Chat Completions（通常以 `/v1` 结尾）或 Anthropic Messages（通常不带 `/v1`）服务，填写模型 ID，保存后测试连接。首次保存即设为默认。连接测试向所选服务发送一条简短请求，可能计费。自定义地址需使用 HTTPS，本机回环服务允许 HTTP 及免密访问。修改地址或协议后请重新填写密钥。

仅在可信的本机环境使用。插件将配置和明文密钥分别保存在 `$DSH_HOME/fiction-ai/models.json` 与 `credentials.json`，默认目录为 `~/.dsh/fiction-ai`。目录和文件使用 POSIX 权限 700 和 600。同一系统用户仍可读取，请勿把 DSH_HOME 放入仓库或云同步目录。模型调用使用独立的 Node.js 工作线程，禁用宿主环境中的追踪与重定向。服务商会收到鉴权密钥及所需内容，请核对地址。系统提示词在 `lib/ai/prompts.js` 中预留。

在正文中选中文字，右键选择「使用 AI 润色选文」。在大纲中选中文字，右键选择「使用 AI 编写正文」。侧栏「章节摘要」可管理摘要，详见[智能写作指南](docs/AI-WRITING.md)。安装依赖后重启 DSH 加载服务端更新。
