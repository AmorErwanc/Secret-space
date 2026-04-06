# Reply 09 · Ta 的此刻方案 · 第二轮细化

> 状态：**继续讨论**，不改代码

---

## 1. 你的答案落点

| 问题 | 你的回答 | 我的落点 |
|---|---|---|
| Q1 隐藏细节 | 要，但简短，引导用户去 Ta 的世界购买 | `hidden_detail` 改为 1 句话钩子 + 引导文案「想知道更多？去 Ta 的世界看看」 |
| Q2 recent_actions | 生成成本低就加 | 成本分析见下方 §2，结论：加，但限制 2 条 |
| Q3 快照连续性 | 传整个 JSON 成本太高 | 改为传**摘要句**（1 行），不传完整 JSON，见 §3 |
| Q4 内心独白尺度 | 通过上下文记忆摘要中的关系阶段 + 角色人设控制 | prompt 里加 `relationship_stage` 字段，不需要单独机制 |
| Q5 音效 | 不用 | 删掉 |
| Q6 生图 | JSON 里带生图描述 → 工作流转写提示词 → 传参考图生成；不是每次都有图（1-2 次） | 新增 `has_image` 布尔标志 + `image_prompt` 字段；前端根据 `has_image` 决定是否渲染拍立得 |
| 用户关键词 | 没有单独机制，只能从上下文记忆摘要里提取 | 删掉 `user_keywords` 独立字段，改为在**记忆摘要提取 prompt** 里一并完成 |

---

## 2. recent_actions 成本分析

LLM 已经在生成 `status` JSON 的过程中理解了角色当前场景。`recent_actions` 只是让它**多输出 2 行短文本**，不需要额外推理。

**token 增量估算**：
- 无 `recent_actions`：status JSON ≈ 200 tokens output
- 有 `recent_actions`（2 条 × 20 字）：≈ 260 tokens output
- 增量：~60 tokens ≈ 几乎可以忽略

**结论**：加，限制 2 条，每条不超过 20 字。

---

## 3. 快照连续性 · 低成本方案

你说得对，传整个 JSON 太浪费。改为：

**方案：只传 1 句摘要（≤ 50 字）**

生成每次快照时，在 LLM 输出的 JSON 里多加一个字段 `summary_for_next`：

```json
{
  "status": { ... },
  "detail": { ... },
  "summary_for_next": "3 小时前他在私人画室画画，心情专注，买了哈密瓜准备带回家"
}
```

下一次调用时，prompt 里只拼这一句：

```
上一次快照摘要：{summary_for_next}
请生成一个与上次不同的场景，保持时间上的合理延续。
```

**token 成本**：输入增加 ~30 tokens，输出增加 ~30 tokens。几乎零成本。

**连续性效果**：
- 第 1 次："他在画室画画" → 第 2 次 LLM 知道他之前在画室，会生成"出门买东西"之类的后续
- 不传的话 3 次可能都在画室，用户会觉得假

---

## 4. 上下文记忆摘要提取 · Prompt 设计

既然没有独立的"用户关键词"机制，所有信息都从**上下文记忆（最近对话历史）** 里提取。这意味着需要一个**前置摘要提取步骤**。

### 4.1 两步工作流（修订版）

```
Step 0 · 记忆摘要提取（前置，可缓存）
   ├── 输入：用户与角色最近 N 条对话原文（或已有的摘要 + 增量对话）
   ├── LLM 调用：提取结构化摘要
   └── 输出：memory_context JSON（缓存 3h，不需要每次重新生成）
   ↓
Step 1 · 快照生成
   ├── 输入：角色人设 + memory_context + 上次摘要句 + 时段
   ├── LLM 调用：生成 status + tracking_detail
   └── 输出：SnapshotData JSON
   ↓
Step 2 · 后处理
   ├── JSON 校验 / 修复
   ├── 如果 has_image=true → 提取 image_prompt → 转写 → 生图（异步）
   └── 推送前端
```

### 4.2 Step 0 的 Prompt（记忆摘要提取）

```
你是一个对话分析器。请从以下角色与用户的近期对话中，提取出以下结构化信息：

1. relationship_stage：当前关系阶段（陌生/暧昧/热恋/冷战/和好 等）
2. user_recent_topics：用户最近提到的 2-3 个关键话题（如考试、生日、心情不好、某个地方）
3. user_emotional_state：用户最近的情绪倾向（开心/焦虑/低落/兴奋 等）
4. memorable_details：角色应该"记住"的 1-2 个细节（如用户说过喜欢哈密瓜、提过某首歌、说过想去海边）
5. last_interaction_tone：上一次对话的氛围（甜蜜/争吵/日常/深夜倾诉 等）

对话原文：
{recent_conversations}

输出严格 JSON：
{
  "relationship_stage": "...",
  "user_recent_topics": ["...", "..."],
  "user_emotional_state": "...",
  "memorable_details": ["...", "..."],
  "last_interaction_tone": "..."
}
```

**这个 prompt 的好处**：
- 把"用户关键词"需求自然解决了（`user_recent_topics` + `memorable_details`）
- 把关系阶段也提取出来了（控制内心独白尺度）
- 输出很小（~100 tokens），可以缓存 3h 复用（3 次快照共用同一份摘要）

### 4.3 Step 1 的 Prompt（快照生成 · 修订版）

```
你是「{角色名}」的内心世界模拟器。

核心规则：
1. 角色**不知道**用户能看到这些，表现自然不刻意
2. 内心独白暗示他在想用户，含蓄程度由 relationship_stage 决定：
   - 陌生/暧昧：很含蓄，只是偶尔想起
   - 热恋：更直白，想见她、想听她声音
   - 冷战：纠结、后悔、但嘴硬不说
3. hidden_detail 必须很短（1 句话），是一个钩子暗示（不展开），让用户想去探索更多
4. 每次场景必须和上一次**不同**
5. 环境描写要有氛围感（灯光、声音、温度）
6. 随身物品要有暗示性细节（不要无聊的"手机钱包钥匙"）

角色人设：
{character_profile}

用户记忆摘要：
{memory_context}

上一次快照摘要：
{summary_for_next}（首次为"无"）

当前时段：{time_period}

本次是否需要生成场景图：{should_generate_image}（true/false）

输出严格 JSON：
{output_schema}
```

---

## 5. 图片生成策略（1-2 次有图）

### 5.1 哪几次有图？

| 方案 | 说明 | 建议 |
|---|---|---|
| A · 第 1 次和第 3 次 | 开头和结尾有视觉冲击，中间纯文字 | 用户"开门惊艳 + 收尾回味" |
| B · 只有第 1 次 | 购买时的首张快照有图，后续 2 张纯文字 | 简单粗暴，但后 2 张可能感觉寒酸 |
| **C · 第 1 次必有，第 2/3 次随机** | 在 prompt 里设 `should_generate_image` 参数，由后端决定 | 灵活控制成本，推荐 |

**建议选 C**。后端控制逻辑：
- 第 1 次快照：`should_generate_image = true`（必有图）
- 第 2/3 次：`should_generate_image = random() < 0.3`（30% 概率有图）

### 5.2 没图时的结果页怎么展示？

拍立得区域替换为一个**氛围色块 + 大字环境描写**：

```
┌─────────────────────────┐
│                         │
│    🌧️ 窗外下着小雨       │  ← 用 mood_emoji + environment 的前半句
│    他一个人坐在阳台上     │  ← 用 activity 的前半句
│                         │
│  ┌─────────────────┐    │
│  │ 💭 "她今天..."   │    │  ← 心声气泡照常
│  └─────────────────┘    │
│                         │
└─────────────────────────┘
```

视觉上用渐变色块（根据 time_period 切换暖色/冷色）填充拍立得的位置，不留空白。

---

## 6. 修订后的完整数据结构

```ts
// Step 0 输出：记忆摘要（缓存 3h）
interface MemoryContext {
  relationship_stage: string;
  user_recent_topics: string[];
  user_emotional_state: string;
  memorable_details: string[];
  last_interaction_tone: string;
}

// Step 1 输出：单次快照完整数据
interface SnapshotData {
  status: {
    location: string;
    activity: string;
    mood: string;
    mood_emoji: string;
    heart_rate: number;
    inner_thought: string;           // 短版独白（≤ 30 字）
    recent_actions: { text: string; mins_ago: number }[];  // ≤ 2 条
    time_period: string;
  };
  detail: {
    inner_voice_short: string;       // 拍立得气泡（1 句）
    inner_voice_full: string;        // 展开版心声（3-5 句）
    activity_detail: string;
    environment: string;
    belongings: string[];            // ≤ 4 件
    capture_time: string;
    hidden_detail: string;           // 短钩子（≤ 20 字）+ 引导 Ta 的世界
    heart_rate: number;
    has_image: boolean;
    image_prompt?: string;           // 仅 has_image=true 时
  };
  summary_for_next: string;          // ≤ 50 字，传给下一次调用
}
```

---

## 7. 追问

**Q7**：Step 0 的记忆摘要提取，你觉得**缓存多久**合适？我建议 3h（一次购买的 12h 追踪期间最多提取 2-3 次，而不是每次快照都重提取），但如果用户在追踪期间和角色聊了很多新内容，缓存太久会导致摘要过时。你觉得是 3h 还是每次都重新提取？

**Q8**：`hidden_detail` 的引导文案你想要什么口吻？当前草案是：
- hidden_detail 内容示例："他的搜索记录里有一个你意想不到的关键词"
- 引导文案示例："想知道是什么？去 Ta 的世界看看 →"

这个引导是**固定文案**还是也由 LLM 生成？固定文案更可控但可能生硬，LLM 生成则更自然但可能引导方向偏掉。

**Q9**：MomentView Hero 卡里的 `inner_thought`（短版独白）和结果页里的 `inner_voice_short` / `inner_voice_full` 是什么关系？
- A：完全不同的内容（Hero 卡是"概览"，结果页是"详情"，写的不一样）
- B：`inner_thought` = `inner_voice_short` 是同一句话，结果页只是多了展开版
- 建议选 B，减少 LLM 输出量且保持一致性

**Q10**：本期原型阶段，这些字段全部用 mock 数据池填充（不真的调 LLM）。mock 数据你要我准备多少套？目前想法是准备 **6 套**，每次 `generateSnapshot` 随机抽取，保证 3 次快照不重复。够不够？
