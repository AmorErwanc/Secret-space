# Reply 15 · 全功能技术实现方案

> 状态：**方案讨论稿**，不改代码

---

## 一、共度片刻 · 技术实现方案

### 1.1 整体流程

```
用户点击「共度片刻」→ DateSheet 选参数 → 支付 15 造梦豆
  ↓
Step 0 · 记忆摘要提取（复用 Ta 的此刻的 MemoryContext，缓存共享）
  ↓
Step 1 · LLM 调用 → 生成预设剧情序列
  ↓
Step 2 · 后处理 → 推送前端 → 用户点击推进阅读
  ↓
预设剧情结束 → 进入 10 轮自由交互（每轮 1 次 LLM 请求）
  ↓
10 轮结束 / 用户主动退出 → 带去聊天 or 结束约会
```

### 1.2 调用细节

#### Step 1 · 生成预设剧情（1 次调用）

**输入**：
- 角色人设
- 记忆摘要（MemoryContext）
- 约会参数：`mode`（ta_led / user_led）、`place`、`weather`、`atmosphere`、`scene`
- ta_led 模式：不传参数，LLM 自行决定场景（基于记忆摘要中的 `memorable_details` 和 `relationship_stage`）

**输出（YAML）**：
```yaml
scenes:
  - type: narration
    text: 落日黄昏的海边，空气里有盐和橘子汽水的味道...
  - type: dialogue_ta
    text: 你来了。我刚才在想，如果你今天没来，我大概会在这坐到天黑。
  - type: narration
    text: 他说这话的时候没看你，目光一直放在海平线上。但你注意到他的手指微微动了一下。
  - type: dialogue_ta
    text: 走吧，往前面走走。那边有一个我之前发现的地方。
  # 4-6 段预设剧情
```

**模型**：DeepSeek V3.2（需要叙事质量）

**token 估算**：input ~800 + output ~400 = ~1200 tokens ≈ ¥0.002

#### 自由交互阶段（每轮 1 次调用）

**输入**：
- 角色人设
- 当前约会场景上下文（前几轮对话摘要，不传全部，控制 token）
- 用户本轮发言

**输出**：角色回复（纯文本，1 段）

**模型**：可用更便宜的模型（doubao-flash / qwen-flash），因为只是对话续写

**token 估算**：input ~500 + output ~100 = ~600 tokens/轮 × 10 轮 = ~6000 tokens ≈ ¥0.006

#### 单次约会总成本：≈ ¥0.008

### 1.3 数据结构

前端已有 `TimelineItem`（`narration` / `dialogue_ta` / `dialogue_user`），生产化时 Step 1 输出的 YAML 解析后直接填充。

### 1.4 生图

约会场景背景图：Step 1 输出中可附带 `scene_image_desc`，走 Ta 的此刻同款生图转写工作流。本期用 picsum 占位。

---

## 二、小游戏 · 真心话大冒险 · 技术实现方案

### 2.1 整体流程

```
用户点击「小游戏」→ GameSheet → 支付 15 造梦豆
  ↓
Step 1 · LLM 调用 → 生成本局题库（5 轮的问题 + 角色回答/反应）
  ↓
前端渲染对局（骰子 → 出题 → 用户/角色回答 → 反应 → 下一轮）
  ↓
5 轮结束 → startJob('game_settlement') → 生成结算票根
  ↓
Step 2 · LLM 调用 → 生成结算票根内容（金句 + 印象 + 评分）
  ↓
GameSettlementView → 带去聊天 / 退出
```

### 2.2 调用细节

#### Step 1 · 生成题库（1 次调用）

**输入**：
- 角色人设
- 记忆摘要
- 之前对局的话题（避免重复，传近 3 局的主题关键词摘要）

**输出（YAML）**：
```yaml
rounds:
  - question: 你最后一次偷偷想一个人是什么时候？
    ta_answer: 就...昨天晚上。别问是谁。
    ta_reaction_to_user: 你居然也是昨天？那我们是不是在同一个时间想着彼此？
  - question: 如果明天是世界末日你会去找谁？
    ta_answer: 不告诉你。但你现在知道答案了。
    ta_reaction_to_user: 嗯，和我想的一样。
  # 共 5 轮
```

**模型**：DeepSeek V3.2

**token 估算**：input ~600 + output ~500 = ~1100 tokens ≈ ¥0.002

#### Step 2 · 生成结算票根（1 次调用）

**输入**：
- 角色人设
- 本局对话回顾摘要（从前端传回：5 个 Q&A 的要点）
- 记忆摘要

**输出（YAML）**：
```yaml
highlight_quote: 你说"昨天晚上"的时候，他的心跳好像快了一拍。
impression: 今天你们之间好像又近了一点。
score: 4.5  # 1-5 星
dialogue_snapshot: 他问你最后一次偷偷想一个人是什么时候，你说"就在刚才"。
```

**模型**：DeepSeek V3.2

**token 估算**：input ~500 + output ~200 = ~700 tokens ≈ ¥0.001

#### 单次对局总成本：≈ ¥0.003

### 2.3 前端渲染

现有骰子/卡牌动画保留。Step 1 输出的 `rounds` 替换当前 mock 的 `questionPool`，角色的回答和反应替换 hardcoded 对话。

---

## 三、Ta 的世界 · 技术实现方案（粗框）

> 你说了页面还会改，所以这里只讨论架构不讨论具体生成指令

### 3.1 整体流程

```
用户点击 Ta 的世界卡片 → TaWorldPurchaseSheet → 支付（浏览器 15 / 购物清单 10 造梦豆）
  ↓
Step 1 · LLM 调用 → 生成结构化内容（JSON/YAML）
  ↓
Step 2 · 后处理 → 推送前端 → 前端模板渲染
```

### 3.2 架构要点

| 项 | 方案 |
|---|---|
| 输出格式 | 结构化 JSON/YAML（具体字段待你定页面后确定） |
| 模型 | DeepSeek V3.2 |
| 上下文 | 角色人设 + 记忆摘要（让内容和用户对话相关） |
| 每次生成 | 完全独立的新内容（不是更新，是重新生成） |
| 前端渲染 | 固定模板填充（浏览器记录模板 / 购物清单模板），不是自由 HTML |
| 成本 | 预估 ~¥0.002/次（取决于输出量） |

### 3.3 留给后续讨论的

- 浏览器记录页面的具体布局和字段
- 购物清单页面的具体布局和字段
- LLM 生成指令的 prompt 设计
- 两个主题之间内容是否有关联

---

## 四、带去聊天 · 统一回流技术方案

### 4.1 整体架构

```
                    羁绊空间（生产侧）                        主线聊天（消费侧）
              ┌───────────────────────┐              ┌─────────────────────┐
              │                       │              │                     │
用户体验内容 → │ 点击「带去聊天」       │ ─── API ──→ │ 注入 ChatTrigger     │
              │   ↓                   │              │   ↓                 │
              │ 生成 ChatTrigger      │              │ 插入 hidden context │
              │ 前端跳转到主线聊天    │              │ 展示 visible_seed   │
              │                       │              │ 角色自然接话         │
              └───────────────────────┘              └─────────────────────┘
```

**职责边界**（你已经定义好了，我完全沿用）：
- 羁绊空间负责：生产内容 → 生产线索 → 生产回聊入口
- 主线聊天负责：自然接话 → 情绪发酵 → 后续自由互动

### 4.2 ChatTrigger 数据结构（沿用你的方案 + 细化）

```ts
interface ChatTrigger {
  source_module: DropSource;    // 来源模块
  record_id: string;            // 原始记录 ID
  event_time: string;           // ISO8601
  discovered_fact: string;      // hidden context：告诉 LLM 用户刚看到了什么
  user_intent: string;          // hidden context：用户追问意图
  visible_seed: string;         // 用户可见的引子文案（发送到主聊天）
}
```

### 4.3 各模块的 Trigger 生成规则

| 来源模块 | discovered_fact 内容 | user_intent | visible_seed 示例 |
|---|---|---|---|
| **Ta 的此刻** | 用户看到的追踪快照摘要（地点+活动+内心独白要点） | 用户想自然追问角色刚才在做什么 | "你刚才是不是在画室？" |
| **共度片刻** | 约会中的关键对话回顾（3-5 句精选） | 用户想延续约会中的某个话题 | "刚才你说的那句话，我一直在想。" |
| **小游戏** | 对局中的高光 Q&A + 结算金句 | 用户想回味刚才的对局体验 | "刚才那局你是不是故意让我赢的？" |
| **Ta 的世界 · 浏览器** | 用户看到的搜索记录要点 | 用户想追问角色为什么搜这些 | "你最近在搜什么呢？" |
| **Ta 的世界 · 购物清单** | 用户看到的购物清单要点 | 用户想追问角色买了什么 | "你购物车里那个东西，是给谁买的？" |

### 4.4 Trigger 生成方式

**方案 A（推荐）：LLM 生成 Trigger**

在内容生成的同一次 LLM 调用（或紧接的第 2 次调用）中，让模型顺便输出 `discovered_fact` / `user_intent` / `visible_seed`。

优点：
- 内容和 Trigger 语义一致（因为是同一次调用上下文）
- 不需要额外的 NLP 提取步骤
- `visible_seed` 的口吻自然（模型理解了完整上下文）

**实现方式**：在各功能的 Step 1/2 输出 YAML 里多加一个 `trigger` 字段：

```yaml
# Ta 的此刻 Step 1 输出增加：
trigger:
  discovered_fact: 用户看到角色在画室发呆，内心在想她有没有好好吃饭
  user_intent: 用户想自然追问角色刚才为什么在画室发呆
  visible_seed: 你刚才是不是又在画室待了一下午？

# 共度片刻 Step 1 输出增加：
trigger:
  discovered_fact: 约会中角色说"其实我准备这次见面准备了很久"，用户回复了"你今天穿得好看"
  user_intent: 用户想延续约会中关于"准备很久"的话题
  visible_seed: 你说你准备了很久，到底准备了什么？

# 小游戏 Step 2 输出增加：
trigger:
  discovered_fact: 真心话大冒险中角色被问"最后一次偷偷想一个人"时回答了"昨天晚上"
  user_intent: 用户想追问角色昨天晚上在想谁
  visible_seed: 刚才你说昨天晚上偷偷想了一个人，是谁？
```

**方案 B（备选）：模板化 Trigger**

不用 LLM 生成，用固定模板 + 变量填充：

```ts
// 模板
const TRIGGER_TEMPLATES: Record<DropSource, {
  discovered_fact_template: string;
  user_intent_template: string;
  visible_seed_pool: string[];
}> = {
  ta_moment_snapshot: {
    discovered_fact_template: '用户在 Ta 的此刻中看到角色在{location}{activity}，内心状态：{inner_thought}',
    user_intent_template: '用户想自然追问角色刚才为什么在{location}',
    visible_seed_pool: [
      '你刚才是不是在{location}？',
      '你刚才在做什么呀？',
      '我好像看到你在{location}了',
    ],
  },
  // ...
};
```

优点：零成本、格式可控
缺点：口吻机械、和内容关联弱

**我的建议**：用 **方案 A**。在各功能的 LLM 调用中附带生成 trigger，几乎不增加成本（多 3 个字段 ≈ 50 tokens），但 `visible_seed` 的自然度远好于模板。

### 4.5 后端接口设计

```
POST /api/chat/inject-trigger
Headers: Authorization: Bearer {token}

Body:
{
  "trigger_id": "trig_xxx",          // 幂等 ID（= source_module + record_id 的 hash）
  "source_module": "ta_moment_snapshot",
  "record_id": "rec_xxx",
  "event_time": "2026-04-06T14:25:00+08:00",
  "discovered_fact": "...",
  "user_intent": "...",
  "visible_seed": "你刚才是不是又在画室待了一下午？"
}

Response:
{
  "success": true,
  "message_id": "msg_xxx",          // 主线聊天中创建的消息 ID
  "injected": true                   // 是否成功注入（false = 已被消费过，幂等拒绝）
}
```

**后端处理流程**：
```
收到 inject-trigger 请求
  ↓
幂等检查：trigger_id 是否已消费？→ 是 → 返回 { injected: false }
  ↓
在主线聊天的消息流中插入两条消息：
  1. hidden system/user message（不展示给用户）：
     "【隐藏上下文】{discovered_fact}。{user_intent}"
  2. visible user message：
     "{visible_seed}"
  ↓
标记 trigger_id 已消费
  ↓
返回 { injected: true }
  ↓
主线聊天的下一轮 LLM 调用自然包含了 hidden context
→ 角色回复自然接上
```

### 4.6 前端流程

```
用户在羁绊空间点击「带去聊天」
  ↓
前端调用 POST /api/chat/inject-trigger
  ↓
成功后：
  - toast: "已带去聊天，回到主线对话即可展开"
  - 标记 ArchiveEntry.clue_sent = true（一次性）
  - 跳转到主线聊天页（或提示用户手动切换）
  ↓
用户打开主线聊天 → 看到 visible_seed 作为自己发的消息
  → 角色已经基于 hidden context 自然回复了
```

### 4.7 幂等与防重复

| 规则 | 实现 |
|---|---|
| 同一条内容只能带去聊天一次 | `trigger_id = hash(source_module + record_id)`，后端去重 |
| 前端也做标记 | `ArchiveEntry.clue_sent = true`，UI 置灰 |
| 线索抽屉的 Clue 也是一次性 | `consumed = true` 后从抽屉移除 |
| 主线聊天收到重复 trigger | 返回 `{ injected: false }`，前端 toast "这条线索已经带去过了" |

### 4.8 线索抽屉的定位

线索抽屉（CluesDrawer）是**兜底机制**：

```
用户看了内容但没点「带去聊天」就退出
  ↓
自动 addClue() 加入抽屉
  ↓
用户后续可以在首页 NewDropBar 旁的书签 icon 打开抽屉
  ↓
点击「带去聊天」→ 同样调用 inject-trigger → 从抽屉移除
```

**线索的 ChatTrigger 内容**和直接点「带去聊天」时完全一致（因为 Trigger 在内容生成时就已经产出了，只是延迟使用）。

---

## 五、成本汇总

| 功能 | 调用次数 | 模型 | 单次成本 |
|---|---|---|---|
| Ta 的此刻（12h） | Step 0 × 1-2 + Step 1 × 3 + 生图转写 × 1-2 | DeepSeek V3.2 | ≈ ¥0.008 |
| 共度片刻 | Step 1 × 1 + 自由交互 × 10 | V3.2 + flash | ≈ ¥0.008 |
| 小游戏 | Step 1 × 1 + Step 2 × 1 | DeepSeek V3.2 | ≈ ¥0.003 |
| Ta 的世界 | Step 1 × 1 | DeepSeek V3.2 | ≈ ¥0.002 |
| Trigger 生成 | 附带在各功能调用中 | 无额外成本 | ¥0 |

**用户单次全功能体验**（买一次 Ta 的此刻 + 一次约会 + 一局游戏 + 看一次浏览器记录）：
≈ ¥0.021 ← **收入：200 + 15 + 15 + 15 = 245 造梦豆**

---

## 六、追问

**Q1**：Trigger 生成你选方案 A（LLM 附带生成）还是方案 B（模板化）？我推荐 A。

**Q2**：`visible_seed` 是固定一条，还是让 LLM 生成 2-3 条候选让用户选？固定一条最简单，但给用户选会增加参与感（"挑一句你最想对 Ta 说的"）。

**Q3**：inject-trigger 后用户需要**自动跳转到主线聊天**，还是只 toast 提示让用户手动切过去？自动跳转体验更流畅但需要跨模块路由支持。

**Q4**：Ta 的世界的 Trigger 内容——因为你说页面还会改，这部分 Trigger 的 `discovered_fact` 和 `visible_seed` 是等你定了页面后再设计，还是先用通用模板占位？
