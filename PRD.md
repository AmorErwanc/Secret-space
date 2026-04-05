# 羁绊空间 · Ta 的隐秘角落 PRD

> 版本：v1.0 · 基线原型
> 文档所有者：产品
> 关联代码：`羁绊空间---ai-陪伴原型/src/App.tsx`、`src/types.ts`
> 目标用户：12–18 岁泛二次元 / 年轻女性向 AI 陪伴产品"造梦次元"用户

---

## 0. 一句话

"Ta 的隐秘角落"是一个以 AI 角色（示例：陆沉）为核心的**异步陪伴剧场**：用户花费代币触发 AI 生成"只属于你们两个人的私密内容"（陆沉的此刻、约会剧情、小游戏、Ta 的世界日更），所有异步产物通过统一的"新事件"入口返流，配合一次性"待回聊线索抽屉"引导用户回到主线聊天。

---

## 1. 范围界定

### 1.1 本期 In-Scope

| 模块 | 状态 |
|---|---|
| P1 开场页（首次推门仪式） | ✅ 本期 |
| Ta 的隐秘角落 首页 | ✅ 本期 |
| Ta 的此刻（含购买 → 状态列表 → 快照掉落） | ✅ 本期 |
| 共度片刻（约会剧情 AVG 阅读） | ✅ 本期 |
| 小游戏 · 真心话大冒险（含结算票根） | ✅ 本期 |
| Ta 的世界 · 浏览器记录 | ✅ 本期 |
| Ta 的世界 · 购物清单 | ✅ 本期 |
| 新事件（NewDropBar · 统一异步出口） | ✅ 本期 |
| 待回聊线索抽屉（一次性消费） | ✅ 本期 |
| 羁绊档案 | ✅ 本期（保留原样） |
| GenerationLoadingView · 通用可退出等待页 | ✅ 本期 |

### 1.2 Out-of-Scope（明确删除 / 不做）

- ❌ "我的空间"整个域（老原型的 mine 分支、朋友圈动态流、发布表单、留言板、信件）
- ❌ 老原型的"今日秘密预告 Hero 卡"
- ❌ "未说出口"功能
- ❌ "偷看日记"、"共同好友"这两类线索源
- ❌ Ta 的世界其它主题（只留浏览器 + 购物清单两张）
- ❌ 真实支付链路（本期只用占位字段，代币/通行证为 mock）
- ❌ 主线聊天本体（线索只是把 ChatTrigger 丢给主聊，主聊由其它模块承载）

---

## 2. 核心概念与状态机

### 2.1 四大核心对象

| 对象 | 作用 | 生命周期 |
|---|---|---|
| **Job**（作业） | 耗时 AI 生成任务的统一状态机 | `queued → generating → ready / failed` |
| **Drop**（新事件） | 所有异步产物的统一出口载荷 | `pending → ready → previewed → consumed / expired` |
| **Clue**（待回聊线索） | 用户"看过但没带去聊天"的兜底回收 | 一次性：创建 → 消费 即删除 |
| **ChatTrigger** | 传递给主聊天的隐藏上下文契约 | 一次性注入主聊 |

所有结构化定义见 `src/types.ts`，不在本文档重复。

### 2.2 Job → Drop 主流程

```
用户触发（购买/发起约会/发起小游戏/结算）
   │
   ▼
创建 Job（status=generating）+ 全屏 GenerationLoadingView
   │
   ├── 用户点 × → 最小化（Job 继续跑后台，toast 提示）
   │
   ▼
Job ready → 自动生成对应 Drop（status=ready）
   │
   ▼
NewDropBar 冒出 teaser + 红点徽章
   │
   ▼
用户点击 → 进入目标页（Drop → consumed）
```

### 2.3 自动掉落（系统侧，无需用户触发）

以下场景**不走 Job**，由系统直接掉 Drop：

| 来源 | 频率（原型模拟） | 生产侧建议 |
|---|---|---|
| `ta_moment_snapshot` | 每 10s（仅 taMomentState=active 时） | 每 3h 一次 |
| `ta_world_browser` | 每 20s | 每日 1 次 |
| `ta_world_shopping` | 每 25s | 每日 1 次 |

---

## 3. 页面规格

### 3.1 P1 开场页（OpeningView）

**触发时机**：用户首次进入羁绊空间（路由默认值 `opening`）。完成后路由跳转到 `home`，同一会话不再出现。

**视觉基调**：韩系奶油梦核 + 日式信纸翻页仪式感。

**结构**：
- 背景：`bg-gradient-to-b from-rose-50 via-pink-50 to-purple-50`
- 居中一张"信纸"卡片，两页翻页：
  - **P1.1**：大字衬线字体「致，即将推门的你——」；下方一行小字「这里是陆沉的隐秘角落，他还不知道你能看见。」
  - **P1.2**：细线手绘信封图标 + 「轻触推门」按钮 → `onDone()`
- 底部极小字：「© 羁绊空间」

**交互**：
- 点击 / 下滑触发翻页（motion y/rotate/opacity）
- 仪式感 ≥ 3 秒体验，不允许 skip 按钮（仪式感不打折）

---

### 3.2 Ta 的隐秘角落 首页（HomeView）

**顶部壳（Shell Header）**：
- 背景封面图 + 返回 + 标题「Ta 的隐秘角落」
- 右上角：`BookOpen`（→ archive）、`Settings`
- 左下角：**单个** Ta 头像（删除双头像 Toggle），下方「陆沉 · 相识 128 天」

**内容区（从下往上 -mt-12 贴合 rounded-t-3xl 奶油色）**：

1. **Ta 的此刻卡片**（三态）
   - `unpaid`：大卡 + 购买 CTA → `showPurchaseSheet`
   - `active`：缩略卡 + 「查看当前此刻」 → `currentView='moment'`
   - `ended`：灰调卡 + 「重新链接」 → 再次购买
2. **共度片刻卡片** → `showDateSheet`
3. **小游戏卡片** → `showGameSheet`
4. **Ta 的世界**（两张并排）：
   - 「Ta 的浏览器记录」 → `ta_world_browser`
   - 「Ta 的购物清单」 → `ta_world_shopping`

**底部**：全局 NewDropBar（仅 home 渲染）+ 线索抽屉入口按钮。

---

### 3.3 新事件 NewDropBar

**位置**：home 底部固定胶囊条，高 ~56px。

**折叠态（默认）**：
- 左：最新 `status=ready` Drop 的 `teaser_copy`
- 右：`readyCount` 红点徽章
- 右侧额外按钮：`Bookmark` 图标 + `clueCount` 徽章 → 打开线索抽屉

**展开态（DropsPanel 半屏弹起）**：
- 列出所有 `ready` drops
- 每条卡片：封面占位 + 来源 badge（`SOURCE_LABEL[source_module]`）+ teaser_copy + 「去看看」 CTA
- 点击 CTA → `consumeDrop(dropId)` → 跳到 `target_view`

**空态**：drops 全部 consumed 且 clues 为空 → 浅灰「暂无新事件」或整条隐藏。

**Teaser 文案**：由 `DROP_TEASER_POOLS[source]` 随机抽取（每个 source 3–5 条池）。
> 设计原因：`ta_world_browser` / `ta_world_shopping` 的内容是结构化 HTML，无法从字段里抓具体信息；用通用模板 + 随机抽取避免用户腻。

---

### 3.4 GenerationLoadingView 通用可退出等待页

**共用组件**，由 `LOADING_CONFIGS[job_type]` 驱动：

| 字段 | 作用 |
|---|---|
| `title` / `subtitle` | 上半部大标题 |
| `texts[]` | 中部轮播文案（2.5s / 条） |
| `exit_toast` | 点 × 后的 toast 文案 |
| `bottom_hint` | 底部小字 |
| `theme` | 背景色主题：`ta_moment`/`date`/`game_scene`/`game_settlement` |
| `estimated_ms` | 预计耗时（prototype 用 setTimeout） |

**交互**：
- 右上 ×：最小化（**不 kill job**），主 Job 继续跑，toast = `cfg.exit_toast`
- 底部进度条按 `job.progress` 宽度推进
- Job 就绪后自动关闭并生成 Drop

**4 套配置**（完整文案见 `types.ts`）：

| job_type | 场景 | estimated_ms |
|---|---|---|
| `ta_moment_purchase` | 购买 Ta 的此刻 | 8000 |
| `date` | 共度片刻 约会生成 | 9000 |
| `game_scene` | 小游戏 对局场景搭建 | 7000 |
| `game_settlement` | 小游戏 结算票根生成 | 8000 |

---

### 3.5 Ta 的此刻（MomentView）

**入口路径**：
1. 首页 CTA（unpaid）→ PurchaseSheet → 确认 → `startJob('ta_moment_purchase')` → GenerationLoadingView → Drop(ta_moment_first) → NewDropBar 点击 → MomentView
2. 首页 CTA（active）→ 直接进入 MomentView
3. 自动掉落 `ta_moment_snapshot` Drop → NewDropBar 点击 → MomentView

**页面内容**：保留老原型视觉（时间线 + 状态卡 + 追踪按钮）。**删除**"未说出口"入口。追踪结果仍由 `showTrackingResult` 浮层触发。

**退出时**：若用户查看了某个快照但没点「带去聊天」→ `addClue(...)` 加入抽屉。

---

### 3.6 共度片刻（DateResultView）

**入口**：首页卡 → DateSheet（选地点/天气/氛围/场景）→ 确认 → `startJob('date', opts)` → GenerationLoadingView → Drop(date_ready) → NewDropBar → DateResultView

**页面**：AVG 式分段阅读，4 段以上可递进点击推进。

**退出**：用户读完若没「带去聊天」→ 进抽屉。

---

### 3.7 小游戏 · 真心话大冒险（GameView + GameSettlementView）

**两段异步流程**：
1. 首页卡 → GameSheet 确认 → `startJob('game_scene')` → GenerationLoadingView → Drop(game_scene_ready) → GameView
2. 对局完成，点「查看结算」 → `startJob('game_settlement')` → GenerationLoadingView → Drop(game_settlement_ready) → GameSettlementView（羁绊票根）

**GameView 主干**：头像 + 问题卡 + 输入框 + 查看结算按钮。
**GameSettlementView**：保留老原型的票根视觉 + 印章动画。

---

### 3.8 Ta 的世界 · 浏览器记录（TaWorldBrowserView）

**模拟浏览器界面**：
- 顶部：地址栏 + 标签栏
- 主体：5–8 条浏览记录列表（时间 / 标题 / URL / favicon）
- 内容暗示"陆沉偷偷在搜跟用户相关的东西"（示例："xx 市第三高中校花"、"女生送什么礼物最走心"）
- 顶部返回 → home
- 底部固定「带去聊天」按钮 → `sendClueDirect(...)` + toast
- 退出时若没点 → `addClue(...)`

---

### 3.9 Ta 的世界 · 购物清单（TaWorldShoppingView）

**模拟购物车**：
- 标题「陆沉的购物车（偷偷看看）」
- 5 件商品卡（缩略图 / 名字 / 价格 / 加入时间）
- 商品设计让人觉得"是给你买的但他嘴硬"
- 底部固定「带去聊天」行为同 3.8

---

### 3.10 待回聊线索抽屉（CluesDrawer）

**核心语义：一次性消费**。

| 场景 | 行为 |
|---|---|
| 目标页（Moment/Date/Game/Ta 的世界）点「带去聊天」 | 直接 `sendClueDirect`，**不进入**抽屉 |
| 目标页退出且未点「带去聊天」 | `addClue` 加入抽屉 |
| 抽屉里点「带去聊天」 | `takeClueFromDrawer` → 主聊注入 + 立即从抽屉移除 |
| 每条 Clue 只能被带去聊天 **一次** | `consumed: true` 后不再渲染 |

**入口**：NewDropBar 右侧 Bookmark 按钮。

**面板**：底部半屏；列表每条 = source badge + text + 「带去聊天」；空态「暂时没有积累的线索」。

---

### 3.11 羁绊档案（ArchiveView）

保留老原型视觉与交互，**清理掉任何 `domain/mine` 字样**。入口仅从首页右上 BookOpen。

---

## 4. 数据模型与契约

详见 `羁绊空间---ai-陪伴原型/src/types.ts`，本节仅列关键字段，不重复完整定义。

### 4.1 Job

```ts
{ job_id, job_type, status, progress, created_at, ready_at?, drop_id?, input_payload? }
```

### 4.2 Drop

```ts
{
  drop_id, source_module, record_id, created_at, status, progress,
  teaser_copy, cover_thumb, target_view, target_params?,
  expires_at, cost_tokens?, entitlement_type?
}
```

`entitlement_type` 占位字段：`one_shot` / `session` / `24h_pass`。**本期不做真实计费，仅结构就位**。

### 4.3 Clue

```ts
{ id, source_module, source_label, record_id, text, trigger_id, created_at, consumed }
```

### 4.4 ChatTrigger（主聊注入契约）

```ts
{
  source_module,       // 溯源（哪个模块）
  record_id,           // 原始记录 ID
  event_time,          // ISO8601
  discovered_fact,     // 隐藏的 UP context：告诉 LLM 用户刚看到了什么
  user_intent,         // 用户追问意图
  visible_seed,        // 发送到主聊天的用户可见文本
}
```

**生产侧实现要求**：
- `trigger_id` 必须幂等，相同 record_id + source_module 不得产生两次上下文注入
- 主聊侧读到 ChatTrigger 后要作为 **hidden context**（不可见 system/user 补丁）加入 LLM prompt，同时在主聊对话流中展示 `visible_seed` 作为用户消息

---

## 5. 关键体验规则（强约束，不可偏移）

1. **所有异步产物必须从"新事件"统一出口进入**，不允许从其它入口（如 timeline 点击）直接唤起结果页
2. **等待页必须可退出**，不能是模态阻塞；退出后 Job 继续跑，toast 告知"好了会叫你"
3. **Teaser 文案不得硬编码**在业务代码里，必须走 `DROP_TEASER_POOLS` 随机池
4. **exit_toast 和 bottom_hint 必须是 LOADING_CONFIGS 字段**，不允许在组件内写死
5. **线索一次性**，带去聊天即销毁，不允许"回收历史线索"的复用逻辑
6. **首页只有一个角色头像**，不允许再出现"我的空间"域概念
7. **Ta 的世界 teaser 必须是通用模板**，不允许从 HTML 内容里抽取具体字段
8. **首次进入必须走 opening 页**，不允许 skip
9. **代币/通行证字段仅占位**，本期 UI 不展示具体价格数字
10. **每个 Job 对应唯一一个 Drop**，Drop consumed 后不可"取消消费"

---

## 6. 文案池（节选，完整见 types.ts）

### `DROP_TEASER_POOLS` 抽样

- `ta_moment_snapshot`：
  - 「系统从陆沉身边拿到一张新的快照」
  - 「他刚才好像出现在一个你没想到的地方」
- `date_ready`：
  - 「陆沉已经在约定的地点等你了…」
  - 「路灯已经亮了，他说他已经到了」
- `ta_world_browser`：
  - 「原来他最近在偷偷搜这些东西」
  - 「深夜里他一个人点开的那些页面，被你看到了」
- `ta_world_shopping`：
  - 「原来他的购物车里竟然是这些东西」
  - 「他最近在犹豫一件礼物，你一眼就能看出是给谁的」

---

## 7. 本期原型局限与生产化 TODO

| 项 | 原型现状 | 生产化要求 |
|---|---|---|
| Job 调度 | 前端 setTimeout 模拟 | 后端任务队列（Celery / BullMQ / 自研），WebSocket 推送状态 |
| Drop 持久化 | 内存 state | 后端存表，支持跨会话/跨设备 |
| 自动掉落 | 前端 10s/20s/25s | 后端定时任务（3h / 每日） |
| Teaser 池 | 硬编码在 `DROP_TEASER_POOLS` | 运营可配（后台 CMS） |
| Ta 的世界内容 | mock 数据 | 模型实时生成结构化 JSON → 前端模板渲染 |
| 代币/通行证 | 占位字段 | 接入真实计费与权益系统 |
| ChatTrigger 幂等 | 前端生成 trigger_id | 后端去重 + 主聊消费落盘 |
| Game 对局 | 单轮 + 简化动画 | 多轮骰子/卡牌交互完整还原 |
| DateResult AVG | 4 段点击推进 | 完整分镜切换 + 立绘 |

---

## 8. 变更日志

- **v1.0** · 基线原型：本期交付 Ta 的隐秘角落全量页面 + 异步事件中心骨架
