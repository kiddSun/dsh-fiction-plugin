import { Card } from '../components/shadcn/primitives'
import { ShineBorder } from '../components/magicui/shine-border'
import { DotPattern } from '../components/magicui/dot-pattern'
import type { ReactNode } from 'react'
import type { Navigate, NovelState } from '../domain/types'
import { cx, nfmt, issuesOf } from '../domain/novel'
import { Btn, StatusDot } from '../components/ui'

export function Dashboard({
  state,
  go,
  onAddVolume,
}: {
  state: NovelState
  go: Navigate
  onAddVolume: () => void
}) {
  const meta = state.meta
  const words = state.chapters.reduce((sum, chapter) => sum + (chapter.words || 0), 0)
  const target = meta.targetWords || 0
  const percent = target > 0 ? Math.min(100, Math.round((words / target) * 100)) : 0
  const done = state.chapters.filter((chapter) => chapter.status === '完成').length
  const openThreads = state.threads.filter(
    (thread) => thread.status !== '已回收' && thread.status !== '已放弃',
  )
  const todo = state.chapters.filter((chapter) => chapter.status !== '完成')
  const issues = issuesOf(state)
  const oneLiner = meta.oneLiner || state.world.premise
  const isEmpty =
    state.volumes.length === 0 &&
    state.chapters.length === 0 &&
    state.characters.length === 0 &&
    state.instances.length === 0 &&
    state.factions.length === 0 &&
    state.threads.length === 0 &&
    !state.world.premise

  if (isEmpty) {
    return (
      <div className="fic-page fic-dashboard">
        <div className="fic-hero fic-feature-hero">
          <DotPattern />
          <ShineBorder borderWidth={2} duration={9} shineColor={['#a897ff', '#dfb5f3']} />
          <div>
            <h1 className="fic-hero-title fic-serif">{meta.title || '未命名作品'}</h1>
            <p className="fic-hero-sub fic-serif">{'从一句话故事核开始，再建第一卷和第一章。'}</p>
          </div>
        </div>
        <div className="fic-start">
          <StartCard
            step="①"
            title="写一句话故事核"
            body="写下主角想要什么、遇到了什么阻碍，以及愿意付出的代价。"
            action="去设定"
            onClick={() => go('world')}
          />
          <StartCard
            step="②"
            title="立三到五卷"
            body="每卷一个阶段目标和一个必须付出的代价。卷一不需要写细，能看出升级路径就够。"
            action="建第一卷"
            onClick={onAddVolume}
          />
          <StartCard
            step="③"
            title="写下第一章的钩子"
            body="第一章只做一件事：让读者想知道下一页。"
            action="去大纲"
            onClick={() => go('outline')}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="fic-page fic-dashboard">
      <div className="fic-hero fic-feature-hero">
        <DotPattern />
        <ShineBorder borderWidth={2} duration={9} shineColor={['#a897ff', '#dfb5f3']} />
        <div className="fic-hero-main">
          <div className="fic-eyebrow">{`${meta.genre || '未定题材'} · ${meta.status || '构思'}`}</div>
          <h1 className="fic-hero-title fic-serif">{meta.title || '未命名作品'}</h1>
          <p className="fic-hero-sub fic-serif">{oneLiner || '到「设定」为这本书写一句话故事核。'}</p>
          <Btn tone="primary" icon="doc" onClick={() => go('content')}>
            继续写正文
          </Btn>
        </div>
        <div className="fic-hero-side">
          <div className="fic-kv">
            <span>{'目标'}</span>
            <b className="fic-num">{nfmt(target)}</b>
          </div>
          <div className="fic-kv">
            <span>{'已写'}</span>
            <b className="fic-num">{nfmt(words)}</b>
          </div>
          <div className="fic-kv">
            <span>{'完成章'}</span>
            <b className="fic-num">{`${done}/${state.chapters.length}`}</b>
          </div>
        </div>
      </div>
      <Card className="fic-meter">
        <div className="fic-meter-labels">
          <span>{'字数进度'}</span>
          <span className="fic-num">{`${percent}%`}</span>
        </div>
        <div
          className="fic-meter-track"
          role="progressbar"
          aria-label="字数进度"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="fic-meter-fill" style={{ width: `${percent}%` }} />
        </div>
      </Card>
      <div className="fic-stats">
        <StatCell value={state.volumes.length} label="卷" />
        <StatCell value={state.chapters.length} label="章节" />
        <StatCell value={state.characters.length} label="人物" />
        <StatCell value={state.instances.length} label="副本" />
        <StatCell value={state.factions.length} label="势力" />
        <StatCell
          value={openThreads.length}
          label="待回收伏笔"
          tone={openThreads.length ? 'warn' : undefined}
        />
      </div>
      <div className="fic-columns">
        <Column title="待写章节" count={todo.length} onMore={() => go('outline')}>
          {todo.length === 0 ? (
            <p className="fic-muted">{'没有待写章节，去建一卷吧。'}</p>
          ) : (
            todo.slice(0, 8).map((chapter) => (
              <button
                key={chapter.id}
                type="button"
                className="fic-line-row"
                onClick={() => go('outline', 'chapter', chapter.id)}
              >
                <span className="fic-line-title">{chapter.title || '未命名章节'}</span>
                <span className="fic-line-meta">{chapter.status || '待写'}</span>
                <span className="fic-num fic-line-words">{chapter.words ? `${chapter.words}` : '—'}</span>
              </button>
            ))
          )}
        </Column>
        <Column title="待回收伏笔" count={openThreads.length} onMore={() => go('threads')}>
          {openThreads.length === 0 ? (
            <p className="fic-muted">{'全部回收了。可以开始埋新的。'}</p>
          ) : (
            openThreads.slice(0, 8).map((thread) => (
              <button key={thread.id} type="button" className="fic-line-row" onClick={() => go('threads')}>
                <span className="fic-line-title">{thread.title || '未命名伏笔'}</span>
                <span className="fic-line-meta">
                  {thread.payoffIn ? `回收于 ${thread.payoffIn}` : '未定回收点'}
                </span>
              </button>
            ))
          )}
        </Column>
      </div>
      {issues.length > 0 ? (
        <div className="fic-checks">
          <div className="fic-checks-head">
            <h3 className="fic-section-title">{'开写前值得补的'}</h3>
            <span className="fic-muted">{`${issues.length} 项`}</span>
          </div>
          <div className="fic-check-grid">
            {issues.slice(0, 9).map((issue, index) => (
              <button
                key={`${issue.kind}-${index}`}
                type="button"
                className="fic-check"
                onClick={() => go(issue.view, issue.entity, issue.id)}
              >
                <StatusDot tone={issue.tone}>{issue.kind}</StatusDot>
                <span className="fic-check-label">{issue.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function StartCard({
  step,
  title,
  body,
  action,
  onClick,
}: {
  step: string
  title: string
  body: string
  action: string
  onClick: () => void
}) {
  return (
    <Card className="fic-start-card">
      <span className="fic-start-step fic-serif">{step}</span>
      <h3 className="fic-serif">{title}</h3>
      <p>{body}</p>
      <Btn tone="line" onClick={onClick}>
        {action}
      </Btn>
    </Card>
  )
}

function StatCell({ value, label, tone }: { value: ReactNode; label: string; tone?: string }) {
  return (
    <div className={cx('fic-stat', tone && `is-${tone}`)}>
      <b className="fic-num fic-stat-value">{value}</b>
      <span className="fic-stat-label">{label}</span>
    </div>
  )
}

function Column({
  title,
  count,
  onMore,
  children,
}: {
  title: string
  count: number
  onMore: () => void
  children: ReactNode
}) {
  return (
    <Card as="section" className="fic-column">
      <div className="fic-column-head">
        <h3 className="fic-section-title">
          {title}
          <span className="fic-count fic-num">{count}</span>
        </h3>
        <button type="button" className="fic-link" onClick={onMore}>
          {'全部'}
        </button>
      </div>
      <div className="fic-column-body">{children}</div>
    </Card>
  )
}
