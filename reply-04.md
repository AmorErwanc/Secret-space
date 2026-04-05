# Reply 04 · reply-03 答案确认 + 批次 A 交付 + PRD v1.1

> 状态：**PRD v1.1 已同步**、**批次 A（types.ts + 核心状态机 + HomeView）已落地**、vite HMR 在 `http://localhost:5174/` 上跑着
> 原则：先交一小块给你看，你点头我继续批次 B/C/D

---

## 1. 你的答案我的落点对照（逐条确认）

| 编号 | 你的答案 | 我的落点 |
|---|---|---|
| **Q1.1** | 只有最近上架的带「上新」 | `UP_NEW_BADGES` 配置 + `getUpNewBadge(theme_id)` 命中判断，本期只塞了 `ta_world_browser` 一条 |
| **Q1.2** | 摘掉由运营配置决定 | `until` 字段 ms 时间戳，前端 `until > now` 才渲染；前端不做自动摘除逻辑（除过期判断） |
| **Q2.1** | 所有生成过的资产都沉淀到档案，不管入口 | 新增 `archiveEntries` state，Job 落地 / 自动掉落两条路径都**同步**写一条 `ArchiveEntry` |
| **Q2.2** | toast 文案更明确，字段可配置 | 四套 `LOADING_CONFIGS` 的 `exit_toast` 全部重写为"已放进后台，准备好了我会在「新事件」里叫你 · 想直接看的话留在这里就行"风格，并新增 `exit_hint`（× 按钮旁小字）+ `stay_reward_hint`（守到底奖励暗示） |
| **Q3.1** | B · 大字 + 副标 | HomeView 激活卡：「陆沉 · {location}」大字 + 「{activity}」副标 + 「心情：{mood} · 查看当前此刻 →」尾字；每次新 snapshot 掉落，`AnimatePresence` 让旧文字淡出、新文字下滑上移 0.6s |
| **Q4.1** | 不要邀约卡前置 | DateSheet「由 Ta 主导」Tab 点 CTA 直接 `startJob('date', { mode: 'ta_led' })`，不加任何前置确认（批次 C 实装） |
| **Q4.2** | 预设一行，自定义一行，两者互斥 | PRD 3.6.1 已按两行互斥规范写死；模型读取上下文记忆这事归后端，前端只负责传参（批次 C 实装） |
| **Q4 · Ta 主导上下文** | 模型会自动读上下文，不需要前端锁激活态 | v1.0 我担心的"Ta 主导需要锁定激活态"已撤回，前端不做限制 |
| **Q5.1** | 一问一答 = 1 轮，前端可切多段显示但模型只返一次 | PRD 3.6.2 写死「1 轮 = 一问一答（共 10 次用户发言）」+「模型每轮只返回一次，前端可切多段气泡」 |
| **Q5.2** | 软引导 | 10 轮结束后出底部持续提示条 + 两个按钮，不强制拦截 |
| **Q5.3** | 旁白由后端请求模型一次生成 | PRD 写死「预设阶段由后端一次性返回 `{scenes: [{type, text}]}` 结构」 |
| **Q5.4** | 用我的方案 | 历史记录面板按时间顺序列旁白 + 角色台词 + 用户发言，三种小图标区分 |
| **10 轮结束回主聊免费** | 明确 | PRD 3.6.2 末尾写死「回主聊天完全免费」 |
| **背景立绘占位** | 用现有代码图片 | 批次 C 会直接复用 legacy 里 DateResultView 的场景图 URL |
| **旁白字体** | 用我说的细衬线淡金 | PRD 3.6.2 表格写死「淡金色细衬线体 + 0.4 透明阴影」 |
| **游戏结算退出** | 不等就回首页 | `exit_behavior: 'to_home_silent'` 已配到 `LOADING_CONFIGS.game_settlement`，App.tsx `minimizeActiveJob` 已分支处理 |
| **Q6.1/6.2/6.3** | 全同意 | 批次 D 严格按 PRD 3.11 实装 |
| **档案「带去聊天」一次性说明位置** | 要补说明让用户知道 | PRD 3.11 最后一段写死：按钮置灰 + 正下方灰字"每段羁绊只能在主聊天里展开一次" + 首次进入档案页有一次性引导 tooltip |
| **删「暂停/播放」+「进度」** | 明确删 | PRD 3.6.2「删除项」三条明确列出 |
| **右上角时钟 icon 做历史记录** | 明确 | PRD 3.6.2 布局表调整到右上时钟 |
| **初次点击引导** | 明确 | PRD 3.6.2 新增"一次性引导层 + 手指下落图标"强约束 |

---

## 2. 本次代码已落地（批次 A）

**git 节点**：
```
791c7bc  snapshot: reply-03 规格已确认（14 答案 + 7 意见全采纳），准备执行批次 A
(工作区)  批次 A 改动待提交：types.ts + App.tsx 核心状态机 + HomeView 文字/角标
```

### 2.1 `src/types.ts`
- 新增 `Drop.favorited / archived_at / snapshot_summary` 字段
- 新增 `ArchiveEntry` 接口 + `ARCHIVE_TAB_OF_SOURCE` 映射
- 新增 `UpNewBadgeConfig` + `UP_NEW_BADGES`（运营配置数组）
- `LoadingConfig` 新增 `exit_hint / stay_reward_hint / exit_behavior`
- 四套 `LOADING_CONFIGS` 文案全量重写，`game_settlement` 的 `exit_behavior='to_home_silent'`

### 2.2 `src/App.tsx` 核心状态机
- 新增 `archiveEntries: ArchiveEntry[]` state
- 新增 `latestMomentSummary: { mood, location, activity }` state，Ta 的此刻快照掉落时自动刷新
- `startJob` 内部重写：Job ready 时通过 `setActiveJobId(cur => ...)` 函数式更新判断用户是否还守着 loading 页
  - 守到底 → Drop 直接 `consumed` + `setCurrentView(targetView)`
  - 最小化 + `to_drop` → Drop 置 `ready`，走 NewDropBar
  - 最小化 + `to_home_silent` → Drop 直接 `consumed`，静默
  - 无论哪条路径 → 同步写一条 `ArchiveEntry`
- `minimizeActiveJob` 分支：`to_home_silent` 直接 `setCurrentView('home')`，其它进新事件
- 新增 `makeArchiveTitle(source, input)` 生成档案条目标题
- `ta_moment_snapshot` 自动掉落的 interval 里：随机生成 `summary: { mood, location, activity }`，同步写 `setLatestMomentSummary` 和 `archiveEntries`

### 2.3 `src/App.tsx` HomeView
- `HomeViewProps` 新增 `latestMomentSummary`
- `getUpNewBadge(theme_id)` 辅助函数：读 `UP_NEW_BADGES` + `until > now` 过滤
- **Ta 的此刻激活卡**：`AnimatePresence` key 绑定 `${location}-${activity}`，旧文字 y:0→y:-8 淡出，新文字 y:8→y:0 下滑上移，0.6s ease-out
- **Ta 的世界两张卡**：`日更` 右上角角标删除，改为**左上角渐变「上新」角标**，仅 `UP_NEW_BADGES` 命中的主题显示

### 2.4 TS 检查
```
9 处 key prop 预存错误（reply-02 已记录，非本轮引入）
本轮改动：0 新增错误
```

---

## 3. PRD v1.1 改动清单

```
PRD.md 头部  v1.0 → v1.1，加差异说明
3.2          HomeView 激活卡动态文字规则 + 上新角标规则
3.4          GenerationLoadingView 全量重写：新增 exit_hint/stay_reward_hint/exit_behavior，
             Job ready 分支三条路径（守到底 / 最小化 to_drop / 最小化 to_home_silent）
3.6          共度片刻完全重写：3.6.1 DateSheet 双向邀请 + 3.6.2 DateResultView 乙游对话体
3.7          game_settlement 退出特例明确说明
3.11         羁绊档案 4 Tab + 筛选漏斗 + 收藏 + 一次性说明文案强约束
4.2          Drop 新增字段
4.2a         ArchiveEntry 接口完整描述
4.2b         LoadingConfig 新增字段描述
4.2c         UpNewBadgeConfig 描述
5            "关键体验规则"完全重写：拆成 5.1 分发规则表 + 5.2 其它 12 条强约束
8            v1.1 变更日志 9 条
```

---

## 4. 在线预览

Vite dev server `http://localhost:5174/` 一直在跑，批次 A 的改动会自动 HMR 热更。

**你验收重点**：
1. 首页 Ta 的世界「**Ta 的浏览器记录**」左上角是否有 🔴 渐变「上新」角标（购物清单那张没有，因为 `UP_NEW_BADGES` 只配了 browser）
2. 先点购买 Ta 的此刻 → 守到 loading 结束 → **应该直接跳 MomentView，NewDropBar 不冒红点**（v1.1 新行为）
3. 回首页后，每 10s 会自动掉一张 snapshot，**首页激活卡的大字 + 副标应该会淡出切换到新的 location/activity**

---

## 5. 未做的（等你 ok 后继续）

- **批次 B** · Loading 页 UI 层接入 `exit_hint`/`stay_reward_hint` 文字渲染
- **批次 C** · DateSheet 双向邀请 Tab + DateResultView 乙游对话体（大头，300+ 行）
- **批次 D** · ArchiveView 4 Tab + 漏斗筛选 + 收藏 + 一次性说明
- **后续** · 清理 9 处预存 key prop TS 报错

---

## 6. 需要你确认再继续的两点（如果有歧义）

1. **Ta 的此刻激活卡 · 柔光脉冲**：我目前只做了文字的淡入淡出切换（0.6s），没做卡片整体的 box-shadow 脉冲。如果你希望卡片每次刷新时整张卡"亮一下"，告诉我我加上
2. **初次进入羁绊档案的 tooltip 引导**："每条只能带去一次，挑最想和他聊的那张"这句话要不要再润色一下口吻？目前写的是功能性提示，可能有点硬

没有歧义的话直接说"继续 B/C/D"，我就按顺序推。
