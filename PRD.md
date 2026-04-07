# 羁绊空间 · Ta 的隐秘角落 PRD

> 版本：v1.3 · 作品绑定 + 首页重设计 + 全功能技术方案（reply-20 确认稿）
> 文档所有者：产品
> 关联代码：`羁绊空间---ai-陪伴原型/src/App.tsx`、`src/types.ts`
> 目标用户：12–18 岁泛二次元 / 年轻女性向 AI 陪伴产品"造梦次元"用户
> 角色名变量：`CHARACTER_NAME`（当前 = 陆沉），代码和文案中不允许硬编码角色名
> 货币统一：**造梦豆**（代码中所有币种文案统一为此名称，价格字段可配置）
> 绑定维度：秘密空间绑定**作品**（不是角色），从聊天作品页点击进入自动绑定，支持切换

---

## 0. 一句话

"Ta 的隐秘角落"是一个以 AI 角色为核心的**异步陪伴剧场**：用户花费造梦豆触发 AI 生成"只属于你们两个人的私密内容"（Ta 的此刻、约会剧情、小游戏、Ta 的世界），所有异步产物通过统一的"新事件"入口返流，配合一次性"待回聊线索抽屉"引导用户回到主线聊天。角色名通过 `CHARACTER_NAME` 变量注入，不硬编码。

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
| 作品绑定与切换 | ✅ 本期 |
| 新手引导（5 步遮罩） | ✅ 本期 |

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

### 2.3 快照与主题的触发方式（v1.2 重写）

**v1.2 关键变更**：删除所有自动掉落定时器。所有内容都由用户主动触发。

| 来源 | 触发方式 | 原型模拟 | 生产侧 |
|---|---|---|---|
| `ta_moment_snapshot` | 购买时推首张 + MomentView 手动刷新第 2/3 张 | 手动按钮 | 后端定时 3h/6h 推送 |
| `ta_world_browser` | 用户购买 → `startJob('ta_world_browser')` → 生成 | 购买触发 | 后端 LLM 生成 |
| `ta_world_shopping` | 用户购买 → `startJob('ta_world_shopping')` → 生成 | 购买触发 | 后端 LLM 生成 |

**已删除**：`ta_world_*` 的"每日 1 次自动掉落"概念。Ta 的世界主题为一次性购买生成，每次购买内容不同，用户想看新的就再买一次。

---

## 3. 页面规格

### 3.1 P1 开场页（OpeningView）

**触发时机**：用户首次进入羁绊空间（路由默认值 `opening`）。完成后路由跳转到 `home`，同一会话不再出现。

**视觉基调**：韩系奶油梦核 + 日式信纸翻页仪式感。

**结构**：
- 背景：`bg-gradient-to-b from-rose-50 via-pink-50 to-purple-50`
- 居中一张"信纸"卡片，两页翻页：
  - **P1.1**：大字衬线字体「致，即将推门的你——」；下方一行小字「这里是 Ta 的隐秘角落，Ta 还不知道你能看见。」
  - **P1.2**：细线手绘信封图标 + 「轻触推门」按钮 → `onDone()`
- 底部极小字：「© 羁绊空间」

**交互**：
- 点击 / 下滑触发翻页（motion y/rotate/opacity）
- 仪式感 ≥ 3 秒体验，不允许 skip 按钮（仪式感不打折）

---

### 3.2 Ta 的隐秘角落 首页（HomeView）· v1.3 重设计

**视觉架构**：
- **全屏氛围背景图**：可爱风格无人像（花朵/书桌/暖光小物件），铺满整个首页
- **全局毛玻璃层**：`backdrop-blur-2xl bg-white/30`，让背景图案隐约透出
- **功能卡片**在毛玻璃层上浮动，`backdrop-blur-2xl bg-xxx/80`

**顶部标题栏**：
- 左：返回 ←
- 右：「📖 羁绊档案」胶囊按钮（配功能文字，非单独图标）
- ~~设置图标~~（已删除）

**设计感标题区**：
- 小字：`SECRET CORNER`（玫红色，tracking 0.3em，uppercase）
- 大字：`Ta 的隐秘角落`（2xl font-black）
- 作品绑定横条：`✨ {角色名} · {作品名}` 胶囊 + `切换 ▶` 按钮

**内容区布局（v1.3 保持现有排列不变）**：
1. **Ta 的此刻**大卡（三态：unpaid / active / ended）
2. **共度片刻 + 真心话大冒险**并排两小卡
3. **Ta 的世界**标题 + 主题卡片并列堆叠（浏览器/购物清单 + 未来新主题）
4. 底部：NewDropBar + 线索抽屉入口

**删除项**：
- ~~角色封面大图~~
- ~~角色头像圆框 + 相识天数~~
- ~~设置按钮~~
- ~~小游戏选择列表~~（直接改为真心话大冒险卡片）

**文案方向（功能导向，去角色强绑定）**：
| 功能 | 文案 |
|---|---|
| Ta 的此刻 · active | 「深度追踪中 · 同频连接」 |
| 共度片刻 | 「创造只属于你们的故事」 |
| 真心话大冒险 | 「骰子决定谁先说真话」 |
| Ta 的世界标题 | 「Ta 不想让你看到的」 |

**作品切换面板**：点击作品横条的 `切换▶` → 底部半屏弹起，列出所有互动过的作品：
- 每个作品：📖 + `{角色名} · {作品名}` + 上次访问时间
- 当前作品高亮标「当前」
- 切换后数据完全替换（drops/clues/archive 都跟作品走）
- 进行中的会话自动暂停保留，切回可恢复

**首次进入新手引导（5 步遮罩）**：
| 步骤 | 高亮区域 | 说明文案 |
|---|---|---|
| 1/5 | Ta 的此刻大卡 | 开启 12h 深度追踪，实时窥探 Ta 的状态、心情和内心独白 |
| 2/5 | 共度片刻 + 真心话 | 和 Ta 创造只属于你们的约会或对局，每一次都是独一无二的 |
| 3/5 | Ta 的世界卡片 | 偷看 Ta 不想让你知道的秘密——搜索记录、购物车里藏着什么 |
| 4/5 | 羁绊档案 + 切换作品 | 羁绊档案保存了你和 Ta 在秘密空间中的所有回忆，切换作品可以查看不同故事的秘密空间中的回忆 |
| 5/5 | 新事件 + 线索 | 生成的内容会在这里通知你，没来得及带去聊天的线索也在这里等你 |

- 引导时：暗色遮罩 `z-[150]` + 对应功能区域提升至 `z-[160]` 高亮穿透 + 底部说明卡片 `z-[170]`
- 完成后 localStorage 标记，不再显示

---

### 3.2a 作品绑定与切换

**绑定维度**：秘密空间绑定**作品**（非角色）。同一个 AI 角色在不同互动作品中可能有不同身份/人设，秘密空间的数据（追踪/约会/档案）按作品隔离。

**自动绑定**：用户从聊天作品页点击秘密空间入口 → 自动绑定该作品，`CHARACTER_NAME` 取该作品的角色名。

**切换规则**：
- 切换后：所有内存态数据（drops/clues/archiveEntries）清空，重新从后端拉取该作品的数据
- 进行中的会话（约会/对局）：自动暂停保留，切回来可恢复
- 羁绊档案：只显示当前绑定作品的记录

**数据模型**：
| 字段 | 说明 |
|---|---|
| `user_id` | 用户 ID |
| `work_id` | 当前绑定的作品 ID |
| `character_id` | 该作品中的角色 ID |
| `character_name` | 角色名（注入 CHARACTER_NAME） |
| `character_profile` | 该作品中的角色人设 |
| `last_accessed_at` | 上次访问时间 |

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
| `exit_toast` | 点 × 最小化后的 toast 文案（运营可配） |
| `exit_hint` | × 按钮旁边的小字提示（v1.1 新增，防用户误以为点 × 就是取消） |
| `bottom_hint` | 底部小字（鼓励留在页面） |
| `stay_reward_hint` | 守到底的奖励暗示文案（v1.1 新增，告诉用户留下来有即时跳转奖励） |
| `theme` | 背景色主题：`ta_moment`/`date`/`game_scene`/`game_settlement` |
| `estimated_ms` | 预计耗时（prototype 用 setTimeout） |
| `exit_behavior` | v1.1 新增：`to_drop`（默认，最小化到新事件） / `to_home_silent`（仅 `game_settlement`，退出直接回首页不通知） |

**交互（v1.1 重写）**：
- 右上 `×`：最小化（**不 kill job**），toast = `cfg.exit_toast`；按钮旁常驻 `cfg.exit_hint` 小字
- 底部进度条按 `job.progress` 宽度推进，配合 `cfg.bottom_hint` 和 `cfg.stay_reward_hint` 鼓励用户留下
- **Job ready 时的分支**（关键）：
  - 如果用户**还在等待页**（`activeJobId === job.job_id`）→ Drop 直接置 `consumed` + 自动 `setCurrentView(target)`，**不经过新事件**
  - 如果用户**已最小化** + `exit_behavior='to_drop'` → Drop 置 `ready`，NewDropBar 冒气泡
  - 如果用户**已最小化** + `exit_behavior='to_home_silent'` → Drop 置 `consumed`，不通知（game_settlement 专用，避免"结算票根"等待过度）
- 无论哪条路径，**结果都沉淀进羁绊档案**（同步写一条 `ArchiveEntry`）

**4 套配置**（完整文案见 `types.ts`）：

| job_type | 场景 | estimated_ms |
|---|---|---|
| `ta_moment_purchase` | 购买 Ta 的此刻 | 8000 |
| `date` | 共度片刻 约会生成 | 9000 |
| `game_scene` | 小游戏 对局场景搭建 | 7000 |
| `game_settlement` | 小游戏 结算票根生成 | 8000 |

---

### 3.5 Ta 的此刻（MomentView）· v1.3 状态刷新机制重写

**追踪时长**：12h

**购买包权益**（200 造梦豆）：

| 权益 | 次数 | 触发方式 | 说明 |
|---|---|---|---|
| 实时状态刷新 | 5 次 | **用户主动**点击刷新按钮 | 每次请求模型生成 1 个 StatusNode（轻量，用便宜模型，只传 5 轮对话上下文） |
| 深度追踪定格 | 3 次 | **定时掉落**（12h 内自动，用户不可控） | 每次请求模型生成 1 个 TrackingSnapshot（重量级：心声+环境+物品+隐藏细节） |

购买后自动赠送 1 次免费状态刷新（不计入 5 次额度），让用户进入页面就有数据看。

**状态刷新冷却**：每次刷新后 5 分钟冷却，冷却期间按钮置灰。

**入口路径**：
1. 首页 CTA（unpaid）→ PurchaseSheet（含权益说明卡）→ 确认 → loading → MomentView（自动免费刷新一次）
2. 首页 CTA（active）→ 直接进入 MomentView

**购买弹窗（PurchaseSheet）**：
- 标题 + 副标题（"持续看到 Ta 的实时状态"）
- **权益说明卡**（新增）：📡 实时状态刷新 ×5 + 🔍 深度追踪定格 ×3（定时掉落）
- CTA「开启深度追踪」200 造梦豆 + 「再想想」

**MomentView 页面结构（v1.3）**：

| 区域 | 内容 |
|---|---|
| 顶栏 | `● 同频成功` + `{时间} 捕获`（粉色标签，不用 LIVE，强调时间点而非持续） |
| 地点+活动 | MapPin 图标 + 大字地点 + 副标活动描述 |
| 心情+心率双卡 | 心情：emoji + 文字；心率：心脏图标**实时跳动**（速率 = 60000/BPM ms），数字每 1.5s ±5 波动 |
| 内心独白 | `💭 此刻内心` + 斜体紫字 |
| **状态刷新区**（新增） | `📡 状态刷新：{n}/5` + 冷却倒计时标签（`冷却中 4:32`，玫红色）+ 刷新按钮 |
| 追踪进度 | `追踪定格：{n}/3` + 「定时掉落」标签 + 模拟按钮 |
| 时间线 | 每个追踪定格节点可点击 → 跳到结果页 |

**刷新按钮状态**：
| 状态 | 样式 |
|---|---|
| 有余次 + 冷却结束 | 渐变按钮「🔄 刷新 Ta 的当前状态」 |
| 刷新中 | loading 旋转 + 「正在连接 Ta 的状态…」 |
| 冷却中（5 分钟内） | 灰色按钮「冷却中 · 4:32 后可刷新」（实时倒计时，每秒更新） |
| 次数用完 | 灰色文字「状态刷新次数已用完」 |

**~~状态流式切换~~**（v1.3 删除）：不再预生成多个 StatusNode 自动流转。改为单个 `currentStatus: StatusNode | null`，每次用户刷新时替换。

**LLM 调用方案**：
- **状态刷新**（便宜模型，如 doubao-flash）：input = 角色人设 + 5 轮对话上下文 + 时段，output = 1 个 StatusNode（~400 tokens）
- **深度追踪**（DeepSeek V3.2）：input = 角色人设 + 记忆摘要 + 上次 summary，output = 1 个 TrackingSnapshot + summary_for_next（~800 tokens）
- **单次 12h 总成本**：≈ ¥0.012（状态刷新 5 次 × ~400t + 追踪 3 次 × ~800t + 摘要 1-2 次）

**深度追踪结果页（TrackingResultView）**：
- 恢复 legacy 拍立得风格：白色边框 + 微倾斜 spring 弹入 + 内嵌心声气泡
- **顶部返回按钮** + 标题「追踪定格 #N」
- 6 字段追踪档案卡：现在在做什么 / 所处环境 / 随身物品 / 捕获时间 / 此刻心率 / **隐藏细节**（玫红高亮，短钩子 ≤20 字）
- 展开版心声卡（`inner_voice` 全文 3-5 句，紫色底 + 斜体）
- 底部：「带去聊天」+ 「收起追踪记录」
- 可从 MomentView 时间线节点点击进入，也可从**羁绊档案 Ta 的此刻 Tab** 点击进入

**退出时**：若用户查看了追踪记录但没点「带去聊天」→ `addClue(...)` 加入抽屉。

**「带去聊天」粒度**：以**每条追踪记录**为单位（每条快照独立可带去聊天一次），不是以一次 12h 购买整体为单位。羁绊档案里每条追踪记录都有独立的「带去聊天」按钮和 `clue_sent` 标记。

**数据结构**：`StatusNode` / `TrackingSnapshot` / `MomentCallResponse`（见 `types.ts`），mock 池 6 套。

---

### 3.6 共度片刻（DateSheet + DateResultView）· v1.1 乙游体重做

#### 3.6.1 DateSheet · 双向邀请结构

顶部 Tab 二选一：

| Tab | 语义 | 内容 | CTA |
|---|---|---|---|
| **由 Ta 主导** | 角色发起邀约 | 宣传标语（例："今天他想带你去一个地方"）· 不展示参数选项 | 「交给他」 → `startJob('date', { mode: 'ta_led' })` |
| **我来决定** | 用户发起邀约 | 四组参数：地点 / 天气 / 氛围 / 场景，**每组两行**：上一行预设 chip，下一行「自定义」输入框（两者互斥） | 「约他」 → `startJob('date', { mode: 'user_led', place, weather, atmosphere, scene })` |

**规则细节**：
- **不做「邀约卡」前置确认**，点 CTA 直接进入 GenerationLoadingView
- **预设与自定义严格互斥**：选预设 chip → 清空自定义输入框；在自定义输入框打字 → 清空预设选中状态。同一组参数只能有一种来源，不显示"二选一"提示文案
- **由 Ta 主导** 模式下，不显示任何参数选项，不显示"自动读取"说明文案

#### 3.6.2 DateResultView · 乙游对话体（v1.1 完全重写）

**参考稿**：`/Users/edy/Downloads/秘密空间/20260405-221909.jpg`（乙游寂夜温存风）

**布局**：

| 位置 | 元素 |
|---|---|
| 全屏 | 背景立绘（本期用现有代码中的图片占位，后期生产化由模型喂入角色形象参考图生成） |
| 左上 `<` | 返回按钮（退出） |
| 顶部中 | 场景标题「◦ {场景} ◦」+ 副标「{地点} · {氛围}」细衬线 |
| 右上 时钟 icon | **历史记录面板**（v1.1 位置调整，从底部左 `≡` 挪到右上角时钟 icon） |
| 右上 眼睛 icon | 纯净全景模式（保留老版本功能，从顶右单独位置移到时钟右侧并列） |
| 屏幕下半部 | 当前一条旁白 / 角色台词（旁白中下居中，角色气泡贴底） |
| 底部（自由交互阶段） | 输入框 + 剩余轮数 |

**删除项**（v1.1 明确）：
- ❌ 底部中间 `⏸` **暂停/播放** 概念（用户明确拒绝）
- ❌ 底部右下 **进度条** `段落 3/8`
- ❌ 自动推进 on/off 开关

**推进方式**：**必须用户点击屏幕任意位置**才进入下一段，绝不自动推进。

**首次进入引导**（v1.1 新增强约束）：
- 初始态只显示背景立绘 + 顶部标题 + 返回 + 右上时钟 + 底部收藏
- 必须有一个**一次性引导层**提示用户"轻点屏幕继续"（淡出动画 + 手指下落图标），用户首次点击后消失，整场约会不再出现

**旁白 vs 角色气泡视觉区分**：

| | 旁白 | 角色气泡 |
|---|---|---|
| 位置 | 屏幕中下（偏上） | 屏幕底部 |
| 头像 | 无 | 角色头像 |
| 边框 | 无（纯文字） | 玻璃拟态气泡 |
| 字体 | **淡金色细衬线体 + 0.4 透明阴影**（v1.1 规定） | sans-serif 正体白字 |
| 装饰 | 小羽毛 / 月亮 | 无 |
| 前缀 | 无 | 「{角色名}：」 |

**10 轮自由交互规则**（v1.1 确认）：

- **1 轮 = 一问一答**（共 10 次用户发言）
- 模型每轮**只返回一次**完整回复，前端可以把角色回复切成多段气泡依次显示（视觉节奏），但不触发多次 LLM 请求
- **旁白来源**：整场约会的预设阶段（开场氛围 + 场景内原生剧情）由后端**一次性请求模型**返回 `{scenes: [{type: 'narration'|'dialogue', text}]}` 结构；自由交互阶段只返回角色对话
- **10 轮结束**：**软引导**，底部出现一条持续提示「他似乎有点想在主聊天继续」，两个按钮：
  - 「带去聊天」→ `sendClueDirect` + 免费回主聊（v1.1 确认：**回主聊天完全免费**，不收额外代币）
  - 「结束约会」→ 回首页；用户若未点「带去聊天」则 `addClue` 进入抽屉

**历史记录（右上时钟 icon）（v1.2 修正）**：
- 点击时钟 icon **不弹独立面板**，而是将所有已产生的对话记录（旁白 + 角色 + 用户）**平铺在背景图上**
- 用户可上下滑动查看全部记录
- 再点时钟 icon 收起，回到"只显示最新一条"的逐条推进模式
- 时钟 icon 在历史展开时高亮（`bg-white/50`），收起时恢复透明

**羁绊档案回顾模式（`readOnly=true`）**：
- 从羁绊档案的「共度片刻」Tab 点击进入
- 所有预设剧情 + **用户交互对话**记录一次性平铺在背景图上（只读）
- **无时钟 icon**、**无输入框**、无自由交互、无软引导条
- 只有返回按钮 + 纯净模式眼睛
- 返回后回到羁绊档案（不回首页）

**会话保留 + 首页入口分流规则（v1.2 新增强约束）**：

**首页入口判断逻辑**：
| 状态 | 点击首页「共度片刻」卡片 | 点击首页「小游戏」卡片 |
|---|---|---|
| 有未完成的会话 | **不弹 DateSheet**，直接跳回 DateResultView 恢复进度 | **不弹 GameSheet**，直接跳回 GameView 恢复进度 |
| 没有未完成的会话 | 弹 DateSheet 购买弹窗，正常流程 | 弹 GameSheet 选择弹窗，正常流程 |

**会话生命周期**：
- **创建**：DateSheet/GameSheet 确认 → 启动新会话，重置状态
- **保留**：用户中途退出（交互未完成）→ 状态不清空，首页入口可恢复
- **结束**（以下任一条件触发清空）：
  - 共度片刻：10 轮自由交互结束后点「结束约会」或「带去聊天」
  - 小游戏：GameSettlementView 里点「带去聊天」或退出

**羁绊档案沉淀规则**：
- **只有完成了交互的约会**才会沉淀到羁绊档案（中途退出的不进档案）
- **小游戏只有完成对局并生成了结算票根**才会沉淀到档案（未打完的不进）
- 沉淀时机 = Job ready 生成 Drop 时同步写入 ArchiveEntry（现有逻辑不变，因为只有完成流程才会触发 settlement Job）

---

### 3.7 小游戏 · 真心话大冒险（GameView + GameSettlementView）· v1.2 重写

**流程**：
```
GameSheet 确认（15 造梦豆）→ startJob('game_scene') → loading → GameView
  ↓
请求 1：角色招呼语（文字 + TTS）
  ↓
用户点击「开始掷骰子」→ 5 轮循环：
  骰子动画 → 判定胜负（用户 70% 赢）
  ├── 用户赢 → 中央牌组出现 → 用户点击抽取 → 问题飞向角色 → 请求 N：角色回答
  └── 角色赢 → 牌组显示"Ta 正在抽取..." → 问题飞向用户 → 用户输入回答 → 请求 N：角色回复
  ↓
5 轮结束 → 请求 7：生成结算摘要
  ↓
startJob('game_settlement') → loading → GameSettlementView（羁绊票根）
```

**技术要点**：
- **固定题库**：15 道题前端维护（`QUESTION_POOL`），每局随机抽 5 个不重复
- **用户赢概率 70%**：先决定胜负再生成合理骰子点数
- **角色回复分段展现**：模型返回完整回复（`\n` 分段），前端每段间隔 ~1s 依次出现在气泡中，降低人机感
- **角色回复含 TTS**：文字展现的同时播放语音
- **心动值累积条**：底部进度条，每轮 +8~15 分，最终影响结算票根评分
- **角色反应 emoji**：每轮回复时角色头像旁显示随机表情（😳/🫣/😏/❤️）
- **7 次模型请求**：招呼语 × 1 + 每轮回复 × 5 + 结算摘要 × 1
- **上下文传递**：每轮请求传入前几轮的对话原文（不压缩），保证回复连贯

**GameSettlementView**：保留老原型的票根视觉 + 印章动画。

**退出 game_settlement 等待页的特例**：
- `exit_behavior = 'to_home_silent'`，静默回首页
- 票根生成完毕后沉淀进羁绊档案

---

### 3.8 Ta 的世界 · 购买流程（v1.2 重写）

**v1.2 关键变更**：Ta 的世界两个主题不再是系统自动掉落/日更，改为**用户主动购买 → 一次性生成内容**。

**购买弹窗 `TaWorldPurchaseSheet`**：

首页 Ta 的世界卡片点击 → 弹出底部 Sheet（和 PurchaseSheet / DateSheet 风格一致）

| 字段 | 浏览器 | 购物清单 |
|---|---|---|
| 主题图标 | `Globe`（橙色） | `ShoppingBag`（粉色） |
| 主标题 | 偷看{角色名}的浏览器记录 | 偷翻{角色名}的购物清单 |
| 副标题 | 他以为删了就没人知道… | 他嘴上说没买什么，购物车不这么想 |
| CTA 按钮 | 立即查看 | 立即查看 |
| 价格（CTA 下方小字） | {price} 造梦豆 | {price} 造梦豆 |
| 次级按钮 | 再想想 | 再想想 |
| 背景渐变 | `from-orange-50 to-amber-50` | `from-pink-50 to-rose-50` |

**价格字段**：由 `TA_WORLD_PURCHASE_CONFIGS[theme].price` 配置，浏览器 15 豆，购物清单 10 豆（可随时调整）。

**购买后流程**：
```
TaWorldPurchaseSheet CTA「立即查看」
  → startJob('ta_world_browser' / 'ta_world_shopping')
  → GenerationLoadingView（复用通用等待页，LOADING_CONFIGS 有对应配置）
  ├── 用户守到底 → 直接跳 TaWorldBrowserView / TaWorldShoppingView
  └── 用户点 × → Drop 落新事件，回首页
```

**重复购买规则**：每次购买都消耗造梦豆，每次生成的内容不同。无"今日已购免费重看"机制。

**弹窗中不包含**：信息面板、更新频率描述、预计条数（因为是一次性生成，不是订阅式）。

#### 3.8.1 TaWorldBrowserView

**模拟浏览器界面**：
- 顶部：地址栏 + 标签栏
- 主体：5–8 条浏览记录列表（时间 / 标题 / URL / favicon）
- 内容暗示"角色偷偷在搜跟用户相关的东西"
- 顶部返回 → home
- 底部固定「带去聊天」按钮 → `sendClueDirect(...)` + toast
- 退出时若没点 → `addClue(...)`

#### 3.8.2 TaWorldShoppingView

**模拟购物车**：
- 标题「{角色名}的购物车（偷偷看看）」
- 5 件商品卡（缩略图 / 名字 / 价格 / 加入时间）
- 商品设计让人觉得"是给你买的但他嘴硬"
- 底部固定「带去聊天」行为同 3.8.1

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

### 3.11 羁绊档案（ArchiveView）· v1.1 重做

**入口**：仅从首页右上 `BookOpen`。

**视觉边界**（v1.1 确认）：保留老原型的**背景配色 / 玻璃拟态 / 字体 / 标题栏样式**，但**在里面新增 Tab 栏 + 筛选 chips + 按 Tab 分类的列表**。

**结构**：

```
羁绊档案
├─ 顶部：返回 + 标题「羁绊档案」+ 右上角筛选漏斗 icon
├─ Tab 栏（固定 4 个，水平滚动）
│  ├─ 共度片刻
│  ├─ Ta 的此刻
│  ├─ Ta 的世界
│  └─ 小游戏
├─ 筛选面板（点右上漏斗弹起迷你面板，不常驻占空间）
│  ├─ 时间：全部 / 近 7 天 / 近 30 天
│  ├─ 排序：最新 / 最近查看
│  └─ 仅看收藏 ⭐
└─ 内容列表（按 Tab 切换，数据源 = `archiveEntries` 过滤 `tab` 字段）
```

**每个 Tab 的卡片规范**：

| Tab | 卡片结构 | 点击行为 |
|---|---|---|
| 共度片刻 | 场景图缩略 · 场景标题 · 时间 · 氛围 tag · 3 个金句预览 | 进入 `DateResultView` 只读模式 |
| Ta 的此刻 | 快照图 · 时间 · `心情/地点` 副标 · 一行状态摘要 | 进入 `MomentView` 对应时间线锚点 |
| Ta 的世界 | 主题图标 · 主题名 · 生成时间 · 内容条数 | 进入对应主题详情（结构化模板渲染） |
| 小游戏 | 票根缩略 · 对局时间 · 最终印象金句 · 星级 | 进入 `GameSettlementView` 只读模式 |

**数据源规则（v1.2 更新）**：
- 每次 Job 产生 Drop 时，**同步写入**一条 `ArchiveEntry`（`ta_moment_purchase` 特例：由 `generateSnapshot` 统一产出，不走通用 Drop 逻辑）
- 筛选使用 `archiveEntries.filter(e => e.tab === currentTab)`
- **初始化预埋 8 条 demo 数据**（4 Tab 各有 1-3 条），首次进入即有内容
- 本期只做内存持久化，页面刷新重置为 demo 数据，生产化接后端

**Ta 的此刻 Tab 分组渲染（v1.2 修正）**：
- 按 `tracking_session_id` 分组，组标题**只显示时间** + 「深度追踪」 + 快照数
- 组内条目用**虚线分隔**（`border-dashed`），新的在前
- **每条追踪记录独立操作**：独立可点击跳到对应的追踪结果页 + 独立「带去聊天」按钮（每条一次性）
- 组间用分界线 `···` 隔开

**卡片点击跳详情（v1.2 修正）**：
- **共度片刻**：点击 → 进入 `DateResultView`（`readOnly=true`，记录平铺在背景图上，无输入框）
- **Ta 的此刻**：点击 → **直接打开追踪结果页**（拍立得 + 档案卡 + 心声），**不跳 MomentView**（MomentView 是实时追踪用的，档案只是历史记录查看）
- **Ta 的世界**：点击 → 进入对应主题详情
- **小游戏**：点击 → 进入 `GameSettlementView`
- 返回后回到羁绊档案页（不回首页）

**详情页 & 一次性消费说明（v1.1 关键约束）**：
- 详情页右上统一加「带去聊天」+ 收藏按钮
- **每条线索只能带去聊天一次**（`ArchiveEntry.clue_sent=true` 之后）：
  - 按钮置灰 + 不可点击
  - 按钮下方一行灰色小字说明：**「这条线索已经带去过聊天了 · 每段羁绊只能在主聊天里展开一次」**（v1.1 新文案强约束，避免用户反复尝试）
- 首次进入档案的用户，在第一张卡片的「带去聊天」按钮旁做一个**一次性引导 tooltip**：「每条只能带去一次，挑最想和他聊的那张」

---

## 4. 数据模型与契约

详见 `羁绊空间---ai-陪伴原型/src/types.ts`，本节仅列关键字段，不重复完整定义。

### 4.1 Job

```ts
{ job_id, job_type, status, progress, created_at, ready_at?, drop_id?, input_payload? }
```

### 4.2 Drop（v1.1 新增字段）

```ts
{
  drop_id, source_module, record_id, created_at, status, progress,
  teaser_copy, cover_thumb, target_view, target_params?,
  expires_at, cost_tokens?, entitlement_type?,
  favorited?,                 // v1.1 收藏状态（羁绊档案筛选用）
  archived_at?,               // v1.1 进入档案的时间戳
  snapshot_summary?,          // v1.1 ta_moment_snapshot 专用：{ mood, location, activity } 给 HomeView 激活卡刷新
}
```

`entitlement_type` 占位字段：`one_shot` / `session` / `24h_pass`。**本期不做真实计费，仅结构就位**。

### 4.2a ArchiveEntry（v1.1 新）

```ts
{
  entry_id, source_module, record_id,
  tab: 'date' | 'ta_moment' | 'ta_world' | 'game',
  title, subtitle?, cover_thumb, created_at,
  favorited, clue_sent,
  source_drop_id?,
}
```

- 与 Drop 1:1，独立出来是为了让 Tab / 收藏 / 过滤逻辑更清晰
- `clue_sent` 是"每条线索只能带去聊天一次"的落地字段
- `ARCHIVE_TAB_OF_SOURCE: Record<DropSource, tab>` 提供 source→tab 映射

### 4.2b LoadingConfig（v1.1 新增字段）

```ts
{
  title, subtitle, texts, exit_toast, bottom_hint, theme, estimated_ms,
  exit_hint,         // v1.1 × 按钮旁小字
  stay_reward_hint,  // v1.1 守到底的奖励暗示
  exit_behavior,     // v1.1 'to_drop' | 'to_home_silent'
}
```

### 4.2c UpNewBadgeConfig（v1.1 新）

```ts
{ theme_id, until, label }
```
- 运营可配，前端读 `UP_NEW_BADGES` 数组，`until > now` 才显示
- 只对 Ta 的世界的"最近上架"主题生效；被新主题顶替后旧的 until 自然过期

### 4.3 Clue

```ts
{ id, source_module, source_label, record_id, text, trigger_id, created_at, consumed }
```

### 4.4 ChatTrigger（主聊注入契约）· v1.2 修正

```ts
{
  source_module,       // 溯源（哪个模块）
  record_id,           // 原始记录 ID
  event_time,          // ISO8601
  discovered_fact,     // 隐藏的 UP context：事件背景描述（2-3 句话）
}
```

**v1.2 修正**：删除 `user_intent` 和 `visible_seed`。不帮用户发送可见消息（降低沉浸感），只注入背景 context 让角色自行决定如何自然提起话题。

**注入流程**：
1. 用户点「带去聊天」→ 前端调用 `POST /api/chat/inject-trigger`
2. 后端幂等检查（`trigger_id = hash(source_module + record_id)`）
3. 在主线聊天中插入 1 条 **hidden system message**：`【背景事件】{discovered_fact}`
4. **不发送任何用户可见消息**
5. 自动跳转到主线聊天页
6. 用户自己决定怎么开口（或等角色基于 hidden context 主动提起）

**生产侧实现要求**：
- `trigger_id` 必须幂等，相同 record_id + source_module 不得产生两次上下文注入
- `discovered_fact` 由各功能的 LLM 调用附带生成（统一追加 prompt 指令）
- 主聊侧的角色模型在下一轮回复时会自然基于背景事件接话

---

## 5. 关键体验规则（强约束，不可偏移）

### 5.1 异步产物的分发规则（v1.1 重写）

> v1.0 曾强约束"所有异步产物必须从新事件统一出口进入"。v1.1 解除该约束——
> **用户主动守着 loading 页等** 是最强烈的"我现在就要看"意图，再塞一层 Drop Panel 是割裂的。
> 但是 **所有资产无论走哪条路径，都必须沉淀进羁绊档案**，这是 v1.1 的新强约束。

| 场景 | Drop 状态 | 是否进新事件 | 是否直接跳结果页 | 是否进档案 |
|---|---|---|---|---|
| 用户守 loading 到底（不点 ×） | 直接 `consumed` | ❌ 不冒红点 | ✅ 自动跳转 | ✅ |
| 用户点 × 最小化（`exit_behavior='to_drop'`） | `ready` | ✅ 冒气泡 | ❌ 等用户点 NewDropBar | ✅ |
| 用户点 × 最小化（`exit_behavior='to_home_silent'`，仅 `game_settlement`） | 直接 `consumed` | ❌ 静默回首页 | ❌ | ✅ |
| 系统自动掉落（`ta_moment_snapshot` / `ta_world_*`） | `ready` | ✅ 冒气泡 | ❌ 等用户点 | ✅ |

### 5.2 其它强约束

2. **等待页必须可退出**，不能是模态阻塞；退出后 Job 继续跑，toast 告知含义；× 按钮旁必须有 `exit_hint` 小字防误操作
3. **Teaser 文案不得硬编码**在业务代码里，必须走 `DROP_TEASER_POOLS` 随机池
4. **LoadingConfig 所有文案字段必须走配置**：`exit_toast` / `exit_hint` / `bottom_hint` / `stay_reward_hint` 一律不允许在组件内写死，生产化对接后台 CMS
5. **线索一次性**，带去聊天即销毁；羁绊档案里的卡片也遵循同样的一次性规则（`ArchiveEntry.clue_sent` 标记后按钮置灰且必须有明确说明文案告诉用户"每条线索只能带去聊天一次"）
6. **首页只有一个角色头像**，不允许再出现"我的空间"域概念
7. **Ta 的世界 teaser 必须是通用模板**，不允许从 HTML 内容里抽取具体字段
8. **首次进入必须走 opening 页**，不允许 skip
9. **所有功能开启按钮统一格式**：渐变色圆角按钮 + 按钮文案（上一行） + 「{price} 造梦豆」价格小字（下一行）。只改变按钮文案和价格数字，样式结构统一
10. **角色名全局变量化**：代码中所有涉及角色名的 UI 文案必须使用 `CHARACTER_NAME` 变量或传参，不允许硬编码角色名。无法确定角色名的场景统一使用「Ta」（无性别、无具体名字）
10. **每个 Job 对应唯一一个 Drop + 唯一一条 ArchiveEntry**，Drop consumed 后不可"取消消费"
11. **「上新」角标由运营配置下发**（`UP_NEW_BADGES`），只有 `until > now` 的主题才显示；过期自动消失；业务代码不得硬编码角标
12. **羁绊档案四大 Tab 固定**：`共度片刻` / `Ta 的此刻` / `Ta 的世界` / `小游戏`，不允许出现「未说出口」「留言板」等已删除分类
13. **会话保留规则**：共度片刻和小游戏的会话状态提升到 App 层持久化。首页入口根据是否有未完成会话决定行为（有 → 恢复，无 → 弹购买弹窗）。只有完成交互才沉淀档案。
14. **所有功能开启按钮统一格式**：渐变色圆角按钮 + 按钮文案（上一行） + 「{price} 造梦豆」价格小字（下一行）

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

## 7. Ta 的此刻 · 技术实现方案（v1.2 定稿）

### 7.1 整体架构（v1.3 修订）

```
用户购买 Ta 的此刻（200 造梦豆）
  ↓
后端创建 12h 追踪 Session（5 次状态刷新 + 3 次深度追踪定格）
  ↓
自动免费刷新 1 次（不计入额度）→ 用户看到初始状态
  ↓
用户主动刷新状态（每次冷却 5 分钟，上限 5 次）
  → 调用便宜模型（doubao-flash），传入 5 轮对话上下文
  → 返回 1 个 StatusNode → 替换 Hero 卡数据
  ↓
定时掉落深度追踪定格（12h 内 3 次，用户不可控）
  → 调用 DeepSeek V3.2，传入完整记忆摘要
  → 返回 1 个 TrackingSnapshot → 通知用户 → 时间线新增节点
```

### 7.2 工作流步骤

**选工作流（Workflow），不选 Agent**。理由：输出结构固定、不需要工具调用、单轮 LLM 即可完成。

#### Step 0 · 记忆摘要提取（可缓存）

**输入**：用户与角色最近 N 条对话原文（或已有摘要 + 增量对话）

**缓存策略**：3h 内有效；若 3h 内用户与角色会话轮次 > 15，则重新提取；否则复用上次结果。

**LLM 模型**：DeepSeek V3.2（`deepseek-chat`）

**System Prompt**：
```
你是一个对话分析器。请从以下角色与用户的近期对话中，提取出以下结构化信息。
输出严格 YAML，不要任何解释。
```

**输出格式（YAML）**：
```yaml
relationship_stage: 暧昧          # 当前关系阶段
user_recent_topics: 考试、生日     # 用户最近提到的关键话题（顿号分隔）
user_emotional_state: 有点焦虑     # 用户最近的情绪倾向
memorable_details: 她说喜欢哈密瓜、她提过想去海边  # 角色应该"记住"的细节（顿号分隔）
last_interaction_tone: 深夜倾诉    # 上一次对话的氛围
```

**对应 TypeScript 类型**：`MemoryContext`（5 个纯字符串字段，无嵌套）

#### Step 1 · 快照生成（每次追踪调用 1 次）

**输入**（≈ 800 tokens）：
- 角色人设（`character_profile`）— 固定
- 记忆摘要（`memory_context`）— Step 0 输出 / 缓存
- 上次状态摘要（`summary_for_next`）— 上一次 Step 1 输出的最后一个字段，首次为"无"，≤ 50 字
- 当前时段（`time_period`）— 凌晨/早晨/中午/下午/傍晚/深夜
- 是否生成场景图（`should_generate_image`）— 第 1 次 true，后续后端决定（建议 30% 概率）

**LLM 模型**：DeepSeek V3.2（`deepseek-chat`）

**System Prompt**：
```
你是「{角色名}」的内心世界模拟器。

核心规则：
1. 角色不知道用户能看到这些内容，表现自然不刻意
2. 内心独白暗示他在想用户，含蓄程度由 relationship_stage 决定：
   - 陌生/暧昧：很含蓄，只是偶尔想起
   - 热恋：更直白，想见她、想听她声音
   - 冷战：纠结、后悔、但嘴硬不说
3. hidden_detail 必须很短（1 句话），是一个钩子暗示，不展开
4. 每次场景必须和上一次不同
5. 环境描写要有氛围感（灯光、声音、温度）
6. 随身物品要有暗示性细节
7. 如果 should_generate_image 为 true，image_desc 需要描述场景画面；为 false 则省略此字段

角色人设：
{character_profile}

用户记忆摘要：
{memory_context}

上一次快照摘要：
{summary_for_next}

当前时段：{time_period}
是否生成场景图：{should_generate_image}

输出严格 YAML，不要任何解释。
```

**输出格式（YAML，≈ 500 tokens）**：
```yaml
status_nodes:
  - time: "14:00"
    location: 私人画室
    activity: 对着画布发呆，颜料干了也没注意
    mood: 走神
    mood_emoji: "😶"
    heart_rate: 72
    inner_thought: 她今天有没有好好吃饭...

  - time: "14:35"
    location: 私人画室
    activity: 拿起手机点开了你的对话框，打了几个字又删掉
    mood: 纠结
    mood_emoji: "🫠"
    heart_rate: 88
    inner_thought: 算了，怕打扰她

  - time: "15:10"
    location: 画室门口
    activity: 披了件外套准备出门
    mood: 下定决心
    mood_emoji: "😤"
    heart_rate: 78
    inner_thought: 上次她说想吃哈密瓜来着

snapshot:
  inner_voice: |
    刚才画到一半突然走神了。
    脑子里莫名其妙冒出来她上次笑的样子。
    那个笑——算了不想了，越想越画不下去。
  activity_detail: 坐在画架前，左手沾着干掉的群青色颜料
  environment: 画室很安静，只有空调的嗡嗡声，窗帘半拉着
  belongings: 一杯冷掉的美式、手机反扣在桌上、画了一半的风景
  hidden_detail: 他删掉了一条写了一半的消息草稿
  heart_rate: 72
  image_desc: 一个年轻男人坐在画架前发呆，手上沾着颜料，阳光从窗帘缝隙照进来

summary_for_next: 下午在画室画画走神想起她，犹豫要不要发消息最后没发，出门买东西
```

**对应 TypeScript 类型**：`MomentCallResponse`（`status_nodes: StatusNode[]` + `snapshot: TrackingSnapshot` + `summary_for_next: string`）

#### Step 2 · 后处理

```
LLM YAML 输出
  ↓
正则提取 YAML 内容块（去掉 ```yaml ``` 包裹）
  ↓
js-yaml / Python yaml.safe_load 解析
  ↓ 失败
json-repair 服务兜底（POST api.ideaflow.games/json-repair/repair）
  ↓ 仍然失败
用默认值填充 + 记日志告警
  ↓
如果 snapshot.image_desc 存在 → Step 2a 生图转写工作流
  ↓
存入 DB + 推送前端
```

#### Step 2a · 生图转写（已有类似工作流，复用）

```
image_desc（LLM 输出的场景描述）
  ↓
LLM 调用：转写为生图提示词（加入角色外貌关键词 + 画风约束）
  ↓
传入角色参考图 + 生图提示词 → 生图模型（Gemini / SDXL）
  ↓
图片 URL 回填到 snapshot 数据
```

### 7.3 成本估算（v1.3 修订）

| 调用 | 模型 | 次数 | tokens/次 | 费用 |
|---|---|---|---|---|
| Step 0 记忆摘要提取 | DeepSeek V3.2 | 1~2 | ~1600 | ¥0.002 |
| 状态刷新 | doubao-flash（便宜） | 5 | ~400（5 轮对话上下文） | ¥0.001 |
| 深度追踪定格 | DeepSeek V3.2 | 3 | ~800 | ¥0.005 |
| 生图转写 | DeepSeek V3.2 | 1~2 | ~300 | ¥0.001 |
| **单次 12h 追踪总计** | | **最多 12 次** | | **≈ ¥0.012** |

### 7.4 前端渲染规则（v1.3 修订）

| 项 | 原型阶段 | 生产化 |
|---|---|---|
| ~~状态节点自动流转~~ | ~~30s 切换~~ | **已删除**，改为用户主动刷新 |
| 状态刷新 | mock 池随机 + 1.5s 延迟 | 调用便宜 LLM |
| 刷新冷却 | 5 分钟 | 5 分钟 |
| 心率波动 | 代码层每 1.5s 在基准值 ±5 BPM 随机 | 同（不依赖 LLM） |
| 心跳动效速率 | `60000 / displayHR` ms/跳 | 同 |
| 追踪定格通知 | 手动刷新按钮模拟 | 后端 3h/6h 定时推送 → 新事件 |
| 图片 | picsum 占位 | LLM 生图（Step 2a）|
| 数据持久化 | 内存 state（刷新丢失） | 后端 DB |

### 7.5 数据结构汇总（v1.3 修订）

```ts
// types.ts 中已定义
interface StatusNode { time, location, activity, mood, mood_emoji, heart_rate, inner_thought }
interface TrackingSnapshot { inner_voice, activity_detail, environment, belongings, hidden_detail, heart_rate, image_desc? }
interface MomentCallResponse { status_nodes: StatusNode[], snapshot: TrackingSnapshot, summary_for_next: string }
// MomentCallResponse.status_nodes 在 v1.3 中仅用于 mock 池批量存储；
// 实际运行时状态刷新每次只返回 1 个 StatusNode，深度追踪返回 1 个 TrackingSnapshot。
```

**App 层 state（v1.3）**：
```ts
currentStatus: StatusNode | null           // 当前 Hero 卡显示的状态（每次刷新替换）
statusRefreshCount: number                 // 已用刷新次数（上限 5，购买后首次免费不计入）
lastRefreshTime: number                    // 上次刷新时间戳（冷却 5 分钟）
isRefreshing: boolean                      // 刷新 loading 状态
// 已删除：statusNodes[] / currentNodeIndex（v1.2 的自动流转逻辑）
```

Mock 数据池：`MOCK_MOMENT_RESPONSES`（6 套，覆盖画室/超市/客厅/早晨/午间/深夜场景），刷新时从所有套的 `status_nodes` 中随机取 1 个。

### 7a 共度片刻 · 技术实现方案

**流程**：DateSheet → 支付 15 造梦豆 → Step 0 记忆摘要 + Step 1 LLM 生成预设剧情 → 前端点击推进 → 10 轮自由交互（每轮 1 次 LLM） → 结束

**调用**：
- Step 1 生成预设剧情（1 次，DeepSeek V3.2）：input ~800 + output ~400 ≈ ¥0.002
- 自由交互（10 轮，可用便宜模型）：~600 tokens/轮 × 10 ≈ ¥0.006
- 角色回复含 TTS
- 总成本 ≈ ¥0.008/次约会

**会话保留**：状态提升到 App 层，中途退出不丢失，下次从首页入口恢复。完成后才沉淀档案。

**Trigger**：在 Step 1 输出中附带 `discovered_fact`（约会关键对话回顾）。

### 7b 小游戏 · 真心话大冒险 · 技术实现方案

**流程**：GameSheet → 支付 15 造梦豆 → loading → GameView → 7 次模型请求

**请求明细**：
| 请求 | 内容 | 上下文 |
|---|---|---|
| 请求 1 | 角色招呼语（文字 + TTS） | 角色人设 + 记忆摘要 |
| 请求 2-6 | 每轮角色回答/回复（文字 + TTS） | 人设 + 摘要 + 前几轮对话原文（不压缩） |
| 请求 7 | 结算摘要（金句 + 对话原文 + 内心独白 + 分数） | 人设 + 本局全部 Q&A |

**关键规则**：
- 固定题库 15 道，前端维护，每局随机抽 5 个不重复
- 用户赢概率 70%（先决定胜负再生成合理骰子点数）
- 角色回复分段展现（`\n` 拆分，气泡内逐段替换，每段 ~1.2s）
- 心动值累积条（每轮 +8~15，影响结算评分）
- 角色反应 emoji（每轮随机 😳/🫣/😏/❤️）
- 对话原文传入保证连贯性（成本可忽略，¥0.0076/局）

**总成本 ≈ ¥0.008/局**

### 7c Ta 的世界 · 技术实现方案（粗框）

> 页面待重设计，此处只定架构

**流程**：TaWorldPurchaseSheet → 支付（浏览器 15 / 购物清单 10 造梦豆）→ Step 1 LLM 生成结构化内容 → 前端模板渲染

**要点**：
- 输出格式：结构化 YAML（具体字段待页面定后确定）
- 上下文：角色人设 + 记忆摘要
- 每次生成完全独立的新内容
- 前端固定模板填充
- 成本 ≈ ¥0.002/次

### 7d 带去聊天 · 统一回流技术方案

**架构**：
```
羁绊空间点击「带去聊天」
  → POST /api/chat/inject-trigger
  → 后端幂等检查 → 插入 1 条 hidden system message：「【背景事件】{discovered_fact}」
  → 不发送任何用户可见消息
  → 自动跳转主线聊天页
  → 用户自己决定怎么开口 / 角色基于 hidden context 主动提起
```

**ChatTrigger 结构（v1.3 最终版）**：
```ts
{
  source_module,         // 溯源
  record_id,             // 原始记录 ID
  event_time,            // ISO8601
  discovered_fact,       // 事件背景（2-3 句话，注入 hidden context）
}
```

- 删除 `user_intent` 和 `visible_seed`（不帮用户发消息，降低沉浸感）
- `discovered_fact` 在各功能的 LLM 调用中附带生成（统一 prompt 指令 `include_trigger=True`）
- 线索抽屉是兜底机制（用户没点带去聊天就退出 → 自动入抽屉）

**统一后端架构 ContentGenerationService**：
- 四功能共用一套后端逻辑（LLM 调用 / YAML 解析 / 记忆摘要 / 生图 / Trigger 生成 / 存储推送）
- 差异只在：`system_template` + `user_template` + `output_schema`
- 新增功能 = 只写 prompt + schema 配置，零代码改动

**成本汇总（单次全功能体验）**：
| 功能 | 成本 |
|---|---|
| Ta 的此刻（12h） | ≈ ¥0.008 |
| 共度片刻 | ≈ ¥0.008 |
| 真心话大冒险 | ≈ ¥0.008 |
| Ta 的世界 | ≈ ¥0.002 |
| **合计** | **≈ ¥0.026** |

---

## 8. 本期原型局限与生产化 TODO

| 项 | 原型现状 | 生产化要求 |
|---|---|---|
| Job 调度 | 前端 setTimeout 模拟 | 后端任务队列（Celery / BullMQ / 自研），WebSocket 推送状态 |
| Drop 持久化 | 内存 state | 后端存表，支持跨会话/跨设备 |
| Ta 的此刻快照 | 前端 mock 池 + 手动刷新 | 后端 3h 定时 LLM 调用 → WebSocket 推送 |
| Ta 的世界内容 | mock 数据 | 用户购买 → 后端 LLM 生成结构化内容 → 前端模板渲染 |
| Teaser 池 | 硬编码在 `DROP_TEASER_POOLS` | 运营可配（后台 CMS） |
| 代币/通行证 | 占位字段 | 接入真实计费与权益系统 |
| ChatTrigger 幂等 | 前端生成 trigger_id | 后端去重 + 主聊消费落盘 |
| Game 对局 | 单轮 + 简化动画 | 多轮骰子/卡牌交互完整还原 |
| DateResult AVG | mock 预设剧情 | 后端 LLM 生成 `{scenes}` 结构 → 前端渲染 |
| 生图 | picsum 占位 | Step 2a 生图工作流（LLM 转写 + 角色参考图 + 生图模型）|
| 记忆摘要 | 不提取（mock） | Step 0 LLM 提取 + 缓存 + 15 轮阈值刷新 |

---

## 9. 变更日志

- **v1.0** · 基线原型：本期交付 Ta 的隐秘角落全量页面 + 异步事件中心骨架
- **v1.1** · 交互深化（reply-03 确认稿）：
  1. **解除"统一出口"强约束**：用户守 loading 到底 → 直接跳目标页，不经新事件；所有资产无差别沉淀档案
  2. **新增「上新」运营角标**（`UP_NEW_BADGES`），仅最近上架主题显示，摘除时机运营可配
  3. **Ta 的此刻激活卡动态文字**：数据源 = 最新 snapshot 的 `snapshot_summary`（B 版式：大字 + 副标 + 柔光脉冲切换）
  4. **共度片刻 DateSheet 双向邀请** Tab 结构（由 Ta 主导 / 我来决定），预设/自定义两行互斥
  5. **DateResultView 乙游对话体重做**：点击推进、必须用户点击无自动、右上时钟 icon 历史记录、初次进入引导、旁白细衬线金色、10 轮软引导回主聊免费
  6. **game_settlement 退出特例**：`exit_behavior: to_home_silent`，不通知直接回首页
  7. **羁绊档案 4 Tab 分类** + 右上漏斗筛选 + 收藏字段 + **每条线索一次性带去聊天**（按钮置灰 + 说明文案）
  8. **types.ts 新增**：`ArchiveEntry` / `UpNewBadgeConfig` / `ARCHIVE_TAB_OF_SOURCE` / `Drop.snapshot_summary/favorited/archived_at` / `LoadingConfig.exit_hint/stay_reward_hint/exit_behavior`
  9. **LOADING_CONFIGS 四套文案全量升级**，所有 exit/bottom/stay 文案走配置，不再硬编码
- **v1.2** · 购买流程 + 追踪分组（reply-05 确认稿）：
  1. **角色名变量化**：新增 `CHARACTER_NAME` 常量，代码和文案中不允许硬编码角色名
  2. **货币统一为「造梦豆」**，价格字段走 `TA_WORLD_PURCHASE_CONFIGS[theme].price` 可配置
  3. **Ta 的此刻 12h 追踪**（从 24h 缩短为 12h），3 次快照：购买时 + 3h + 6h
  4. **删除所有自动掉落定时器**，Ta 的世界改为购买触发，ta_moment_snapshot 改为 MomentView 手动刷新
  5. **新增 TaWorldPurchaseSheet 购买弹窗**，CTA「立即查看」+ 价格小字，无信息面板
  6. **JobType 新增** `ta_world_browser` / `ta_world_shopping`，LOADING_CONFIGS 新增 2 套
  7. **LOADING_CONFIGS 文案笼统化**，不再写太具体的等待描述（因生成内容不确定）
  8. **ArchiveEntry 新增 `tracking_session_id`**，用于 Ta 的此刻档案分组渲染
  9. **Ta 的此刻「带去聊天」粒度**：一条追踪记录级别（不是单张快照级别）
  10. **羁绊档案预埋 demo 数据**，首次进入即有内容可看
- **v1.3** · 作品绑定 + 首页重设计 + 全功能技术方案：
  1. **秘密空间绑定维度**：从角色绑定改为作品绑定，从聊天作品页自动绑定，支持切换
  2. **首页全屏氛围背景+毛玻璃层**，设计感标题（Secret Corner），删角色头像/相识天数/设置
  3. **作品切换面板**（底部半屏，列出所有作品）+ 作品绑定横条（✨ 角色名 · 作品名）
  4. **5 步新手引导遮罩**（高亮对应功能区域 + 说明卡片，localStorage 记忆）
  5. **小游戏从列表改为直接真心话大冒险**，GameSheet 改为购买确认弹窗
  6. **GameView v1.2 重写**：固定题库 15 题 + 70% 用户赢 + 招呼语阶段 + 分段展现 + 心动值 + 角色 emoji + 抽牌交互
  7. **共度片刻 readOnly 回顾模式**：档案进入时全部记录平铺背景图上，无输入框
  8. **共度片刻/小游戏会话保留**：中途退出不丢失，下次从首页恢复
  9. **带去聊天统一回流**：删 visible_seed，只注入 discovered_fact 作为 hidden context
  10. **统一后端架构 ContentGenerationService**：四功能共用，只变 prompt + schema
  11. **文案功能导向化** + 角色名全局变量化（零硬编码）
  12. **购买按钮统一格式**：文案 + 价格小字
  13. **共度片刻/小游戏/Ta 的世界/带去聊天**技术实现方案写入 PRD
  14. **Ta 的此刻状态刷新机制重写**：从"预生成自动流转"改为"用户主动刷新"（5 次额度 + 5 分钟冷却），购买赠送 1 次免费刷新
  15. **购买弹窗新增权益说明卡**：📡 实时状态刷新 ×5 + 🔍 深度追踪定格 ×3（定时掉落）
  16. **Hero 卡文案调整**：「同频中」→「同频成功」，「LIVE」→「{时间} 捕获」，「正在抓取」→「正在连接 Ta 的状态」
  17. **状态刷新用便宜模型**（doubao-flash），只传 5 轮对话上下文，成本极低
