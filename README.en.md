# Fiction Studio · dsh-fiction-plugin

<p align="center"><a href="./README.md">中文</a> | English</p>

<p align="center">
  <img src="./docs/banner.svg" alt="Fiction Studio: bookshelf, outline, characters, dungeons, factions, foreshadowing, manuscript and AI drafting" width="880">
</p>

<p align="center"><strong>A story bible and manuscript desk for long-form fiction, inside DeepSeek Harness.</strong><br>
<em>Bookshelf · Outline · Characters · Dungeons · Factions · Foreshadowing · Manuscript · AI drafting</em></p>

<p align="center">
<a href="https://www.npmjs.com/package/dsh-fiction-plugin"><img src="https://img.shields.io/npm/v/dsh-fiction-plugin.svg?style=flat-square" alt="npm"></a>
<a href="./LICENSE"><img src="https://img.shields.io/npm/l/dsh-fiction-plugin.svg?style=flat-square" alt="license"></a>
<a href="https://github.com/kiddSun/dsh-fiction-plugin"><img src="https://img.shields.io/badge/GitHub-kiddSun%2Fdsh--fiction--plugin-181717?style=flat-square&logo=github" alt="GitHub"></a>
<img src="https://img.shields.io/badge/DSH-%E2%89%A5%200.2.2--rc.5-4B6BFB?style=flat-square" alt="DSH">
</p>

<p align="center"><code>dsh plugin --profile &lt;profile&gt; add dsh-fiction-plugin</code></p>

---

Long novels break in the middle, not at the sentence level: by chapter 30 nobody remembers what was planted in chapter 3.

Fiction Studio keeps the whole book — premise, volumes, chapter cards, characters, dungeons, factions, foreshadowing, and the manuscript itself — in one structured store. Every book is isolated; the bookshelf can hold as many as you like. The same store is exposed to the agent, so it can read the full architecture of a book and draft a chapter that actually fits.

> **One line: outline, worldbuilding, manuscript and AI drafting stop living in chat logs and scattered Markdown files.**

## Features

- **Bookshelf** — multiple books, fully isolated; create, open, rename, delete (moved to `trash/`), import from JSON. An empty shelf walks you through creating the first book.
- **Covers** — upload PNG / JPEG / WebP (≤4MB) per book; otherwise a typographic cover is generated from the title.
- **Outline** — volumes → chapters. Each volume carries five beats (goal / obstacle / turn / cost / next hook); each chapter card has POV, summary, scene beats, ending hook, word count and status.
- **Characters** — desire, fear, flaw, arc, speech habits, secret, and relations.
- **Dungeons** — entry condition, rules, stages, obstacles, cost, rewards, effect on the main line, cast.
- **Factions** — goal, resources, iron rule, current move, relations; incoming relations are summarised automatically.
- **Foreshadowing** — planted in, paid off in, status, notes.
- **World** — book info, one-line story, premise, tone, cultivation tiers, world rules, timeline.
- **Manuscript** — chapter-by-chapter editor with autosave and live word count; the chapter card stays beside the text; one click copies a drafting instruction for the agent.
- **Method** — a built-in, actionable guide for long-form structure.

## Install

**DSH Desktop** — Settings → Plugins, search `dsh-fiction-plugin`, install, refresh.

**CLI**

```sh
dsh plugin --profile <profile> add dsh-fiction-plugin
```

**From source**

```sh
git clone https://github.com/kiddSun/dsh-fiction-plugin.git
cd dsh-fiction-plugin
dsh plugin --profile <profile> add .
```

## Quick start

1. Create a book (title, genre, target length).
2. Write the premise: who wants what, what blocks them, what it costs.
3. Create a volume and its five beats.
4. Break it into chapters: summary, scene beats, ending hook.
5. Add the protagonist and one person who makes their life hard.
6. Open Manuscript → pick a chapter → write, or copy the drafting instruction and let the agent draft.

## AI tools

| Tool | Purpose |
| --- | --- |
| `fiction_books` | list / create / select / rename / delete books |
| `fiction_brief` | full architecture + target chapter card + previous chapter ending |
| `fiction_content` | read / write / append a chapter, syncing word count and status |
| `fiction_read` | read outline, characters, dungeons, factions, threads, world |
| `fiction_edit` | upsert / delete / move any record, optionally in another book |

Drafting flow: Manuscript → select chapter → **Copy drafting instruction** → paste into the chat. The agent calls `fiction_brief`, writes, then saves through `fiction_content`; the chapter appears in the editor.

## Data

```
$DSH_HOME/fiction/
├── library.json
├── books/<bookId>/state.json
├── books/<bookId>/cover.png
├── books/<bookId>/chapters/<chapterId>.md
└── trash/<bookId>-<timestamp>/
```

Atomic writes; corrupt files are preserved as `state.corrupt-*` before anything is written; a lost index is rebuilt from `books/`. **No manuscript data lives in this repository.**

## Development

Run these commands from the repository root with Node.js 18 or later.

```sh
npm ci
npm run typecheck
npm test
npm run build
```

The React and TypeScript client lives in `src/client/`. The entry point registers the panel in DSH, and `app.tsx` manages navigation. `features/` contains the workspaces, `components/` contains shared controls, and `hooks/use-novel.ts` manages the library, novel state, and autosave. `domain/` contains the data types and local operations, while `host/api.ts` wraps the host API.

The build type-checks the client, then bundles it into `client.js` with esbuild. DSH supplies React. The workspace uses locally adapted shadcn/ui controls and Magic UI effects, styled within the plugin panel. Rebuild and reload the page to see client changes. For host changes in `index.js` or `lib/`, reinstall the bundle or restart DSH.

## Compatibility & license

- DSH `>= 0.2.2-rc.5`.
- MIT License, see [LICENSE](./LICENSE).

### AI settings

Open **AI 设置** to configure OpenAI Chat Completions or Anthropic Messages. Save a profile before testing it. Tests send a short, potentially billable request to the selected endpoint. HTTPS is required except on loopback. The first profile is the default. Re-enter credentials after changing providers.

Use a trusted local host. Profiles and plaintext secrets are stored separately under `$DSH_HOME/fiction-ai` (POSIX directory mode 700, file mode 600). Keep this directory outside source control and cloud sync. Requests send authentication and necessary content to the selected provider. Right-click selected manuscript text to polish only that passage. Right-click an outline selection to draft new prose. Summary generation sends the selected chapters to the provider. Restart the host after installing dependencies.
