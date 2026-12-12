import type { ReactNode } from 'react'

type BlockItem = string | { b?: string; text: string }
interface MethodBlock {
  p?: string
  quote?: string
  ul?: BlockItem[]
  ol?: BlockItem[]
}

const METHOD = [
  {
    n: '01',
    title: '一句话故事核',
    body: [
      {
        p: '公式：一个【身份】的人，为了【具体欲望】，必须【行动】，否则【代价】；但他【缺陷】，而【阻碍】。',
      },
      {
        quote:
          '一个被验为废灵根的少年，为了保住妹妹不被逐出山门，必须替长老进入一座只进不出的秘境；但他一旦动用体内的东西，就会变成长老要杀的那种人。',
      },
      {
        p: '检查：欲望能不能用「赢 / 拿到 / 救下」来判定？阻碍是不是一个人或一条规则？代价是不是他真正在乎的东西？三样缺一样，故事核就还没成立。',
      },
    ],
  },
  {
    n: '02',
    title: '四层结构，各答一个问题',
    body: [
      {
        ul: [
          { b: '设定层', text: '：世界怎么运转？只写会改变剧情的规则。' },
          { b: '结构层（卷）', text: '：这一阶段赌什么？' },
          { b: '单元层（副本）', text: '：这一趟拿到什么、失去什么？' },
          { b: '章节层', text: '：这一页为什么让人翻页？' },
        ],
      },
      { p: '写的时候从上往下立项，从下往上落笔。不要先写一百页设定——先写卷一和前十章，缺什么再补什么。' },
    ],
  },
  {
    n: '03',
    title: '一卷五拍',
    body: [
      { p: '目标 → 阻碍 → 转折 → 代价 → 新钩子。五拍不全，这一卷就会「打得热闹但没变化」。' },
      {
        ul: [
          { text: '目标必须能被读者一眼说清，且和主线不是同一件事。' },
          { text: '阻碍最好来自「他想要的东西的另一面」，而不是临时冒出的敌人。' },
          { text: '转折要改规则：他原先的做法不成立了。' },
          { text: '卷末必须失去点什么，或者变成一个不一样的人。' },
          { text: '新钩子指向下一卷，而不是把这一卷的问题拖下去。' },
        ],
      },
      { p: '篇幅：网文一卷约 15–40 万字；传统长篇可把「卷」换成「部」，逻辑不变。' },
    ],
  },
  {
    n: '04',
    title: '副本六件套',
    body: [
      { p: '秘境、试炼、任务、单元案件，本质都是「封闭空间里的一次压力测试」。填满这六格，副本就不会注水。' },
      {
        ol: [
          { b: '进入条件', text: '：谁、凭什么、什么时候能进。条件本身可以筛掉一批人，制造冲突。' },
          {
            b: '规则',
            text: '：一进去就生效、不能违反的禁令，附违反后果。规则要能被钻空子——这是智斗的来源。',
          },
          { b: '关卡', text: '：三到五道递进的难题，每道消耗一种资源（时间、信任、底牌）。' },
          { b: '代价', text: '：赢了也要付的东西。没有代价的收获，会削弱后面的紧张感。' },
          { b: '收获', text: '：实物、情报、人情，三选一，不要三样都给。' },
          { b: '对主线的改变', text: '：出来后，主角的处境必须和进去前不同。做不到，就删掉这个副本。' },
        ],
      },
      { p: '副本之间要有节奏差：解谜 → 硬战 → 人心，三连之后给一章喘息。' },
    ],
  },
  {
    n: '05',
    title: '势力必须「正在做一件事」',
    body: [
      { p: '静态势力只是背景板。每个势力至少写清五样：目标、资源、铁律、对外关系、当前动作。' },
      { p: '「当前动作」最重要：它下一步要干什么，和主角的目标在哪一点交叉。两个势力同时动，主角才有夹缝。' },
      { p: '关系不要只写「敌对」。写「因为什么敌对、敌对到什么程度、什么情况下会暂时合作」。' },
    ],
  },
  {
    n: '06',
    title: '人物卡：四格就够',
    body: [
      {
        p: '欲望（他要什么）、恐惧（他怕失去什么）、缺陷（让他做错事的性格）、弧光（从什么状态走到什么状态）。',
      },
      {
        p: '配角一张功能卡即可：他挡住什么、他给出什么、他最后怎样。反派尤其要写欲望——读者可以不认同，但必须理解。',
      },
      { p: '语言习惯是一条捷径：句长、称呼、口头禅。三样定住，人物在对话里就立起来了。' },
    ],
  },
  {
    n: '07',
    title: '伏笔台账',
    body: [
      {
        p: '每埋一条，立刻记两件事：在哪一章埋的、准备在哪一章收。没有回收点的伏笔，要么现在想好，要么标成「已放弃」。',
      },
      { p: '规矩：埋三收一；回收要付代价；超过三十章未回收就回来看一眼。读者记性比你想的好。' },
    ],
  },
  {
    n: '08',
    title: '节奏与字数',
    body: [
      {
        ul: [
          { text: '每章一个信息增量 + 一个钩子。两样都没有，就并章。' },
          { text: '三章一小爆，十章一大爆；爆点之间允许平，但不能连续两章平。' },
          { text: '网文单章 2000–3000 字，日更 4000–6000 字；先稳定，再提速。' },
          { text: '写完一卷回看：删掉所有「两个人在说话，但谁也没有改变」的场景。' },
        ],
      },
    ],
  },
  {
    n: '09',
    title: '把一章交给 AI 之前',
    body: [
      {
        p: 'AI 缺的不是文笔，是上下文。把这一章的卡片（梗概、节拍、钩子）、上一章结尾，以及全书人物的欲望与势力目标一起给它，它才写得像这本书。',
      },
      {
        p: '流程：正文页 → 选中章节 → 复制写作指令 → 在对话里发送。助手会先用 fiction_brief 读完整本书架构，再展示草稿。你确认保存后，助手会用 fiction_content 写入这一章。',
      },
      { p: '验收只看三条：这一章有没有推进主线；结尾有没有落在钩子上；人物的选择是不是他会做的。' },
    ],
  },
  {
    n: '10',
    title: '开写前的自检',
    body: [
      {
        ul: [
          { text: '主角这一章做主动选择了吗？' },
          { text: '读者知道了什么新东西？' },
          { text: '结尾那句话，能让人想翻页吗？' },
          { text: '这一章删掉，后面的剧情会塌吗？不会，就删。' },
        ],
      },
    ],
  },
]

export function Method() {
  const hero = (
    <div className="fic-hero fic-hero-compact">
      <div>
        <div className="fic-eyebrow">{'方法'}</div>
        <h1 className="fic-hero-title fic-serif">{'先搭骨架，再填血肉'}</h1>
        <p className="fic-hero-sub fic-serif">
          {'这套流程只服务一件事：让你在第 30 章还知道自己为什么写这一章。'}
        </p>
      </div>
    </div>
  )

  const sections = METHOD.map((section) => (
    <Step key={section.n} n={section.n} title={section.title}>
      {section.body.map((block, index) => renderBlock(block, `${section.n}-${index}`))}
    </Step>
  ))

  const foot = (
    <div className="fic-prose-foot">
      <p>
        {
          '把这套方法落进工具里的顺序：先填「故事核」和卷一 → 建 3 个主要人物 → 建第一个副本 → 拆前十章。其余空白，边写边补。'
        }
      </p>
    </div>
  )

  const prose = (
    <div className="fic-prose">
      {sections}
      {foot}
    </div>
  )

  return (
    <div className="fic-page fic-page-narrow">
      {hero}
      {prose}
    </div>
  )
}

function renderBlock(block: MethodBlock, key: string) {
  if (block.p) return <p key={key}>{block.p}</p>
  if (block.quote) return <blockquote key={key}>{block.quote}</blockquote>
  const items = block.ul ?? block.ol ?? []
  const Tag = block.ul ? 'ul' : 'ol'
  return (
    <Tag key={key}>
      {items.map((item, index) => (
        <li key={index}>
          {typeof item === 'object' && item.b ? <b>{item.b}</b> : null}
          {typeof item === 'string' ? item : item.text}
        </li>
      ))}
    </Tag>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="fic-step">
      <div className="fic-step-head">
        <span className="fic-step-n fic-serif">{n}</span>
        <h2 className="fic-serif">{title}</h2>
      </div>
      <div className="fic-step-body">{children}</div>
    </section>
  )
}
