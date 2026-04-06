# Reply 12 · 最终方案定稿

> 状态：**最终方案**，确认后改代码

---

## 1. 你的修正

一次调用生成完整 12h 生活流 → **否决**。理由：用户在追踪期间会持续和角色聊天，如果一开始就把 12h 内容全部生成，后面的内容和用户新的对话完全脱节。

**回到 3 次调用方案**：
- T=0 购买时：提取记忆摘要 + 调用生成第 1 段状态流 + 第 1 个追踪定格
- T+3h：检查会话轮次，>15 重新提取摘要（否则复用）+ 调用生成第 2 段 + 第 2 个定格
- T+6h：同上 + 第 3 段 + 第 3 个定格

每次调用都能拿到**最新的对话记忆**，生成的内容和用户刚聊过的话题强相关。

---

## 2. 最终架构

```
T=0 购买
  ├── Step 0: 提取记忆摘要（MemoryContext）
  ├── Step 1: LLM 调用 → 状态流（3-4 个 StatusNode）+ 追踪定格 1
  ├── 前端：Hero 卡开始流式切换状态节点 + 心率实时跳动
  └── 追踪定格 1 通知用户

T+3h
  ├── 检查：会话轮次 > 15？→ 重新提取摘要 / 否则复用
  ├── Step 1: LLM 调用（传入上次 summary_for_next + 最新摘要）→ 状态流 + 追踪定格 2
  ├── 前端：Hero 卡拼接新的状态节点继续流式切换
  └── 追踪定格 2 通知用户

T+6h
  ├── 同上
  └── 追踪定格 3 通知 + 追踪结束
```

### 每次调用的输入输出

**输入**（≈ 800 tokens）：
```yaml
角色人设: {character_profile}          # 固定
记忆摘要: {memory_context}             # 缓存/重新提取
上次状态摘要: {summary_for_next}       # 首次为"无"
当前时段: {time_period}
是否生成场景图: {true/false}            # 第 1 次 true，后续后端决定
```

**输出**（YAML，≈ 500 tokens）：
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

summary_for_next: 下午在画室画画走神想起她，犹豫要不要发消息最后没发，披外套准备出门买东西
```

---

## 3. 成本（每次追踪 3 次调用）

DeepSeek V3.2 官方定价：

| 调用 | input | output | 费用 |
|---|---|---|---|
| Step 0 摘要提取 × 1~2 次 | ~1500 | ~100 | ¥0.002 |
| Step 1 状态+定格 × 3 次 | ~800 × 3 | ~500 × 3 | ¥0.005 |
| 生图转写 × 1~2 次 | ~200 × 2 | ~100 × 2 | ¥0.001 |
| **总计** | | | **≈ ¥0.008** |

---

## 4. 最终数据结构

```ts
// 记忆摘要（缓存，3h 内 >15 轮刷新）
interface MemoryContext {
  relationship_stage: string;
  user_recent_topics: string;      // 顿号分隔纯字符串
  user_emotional_state: string;
  memorable_details: string;       // 顿号分隔纯字符串
  last_interaction_tone: string;
}

// 状态节点（Hero 卡流式切换，每次调用生成 3-4 个）
interface StatusNode {
  time: string;
  location: string;
  activity: string;
  mood: string;
  mood_emoji: string;
  heart_rate: number;              // 基准值，前端 ±5 波动
  inner_thought: string;
}

// 追踪定格（结果页，每次调用生成 1 个）
interface TrackingSnapshot {
  inner_voice: string;             // 多行心声
  activity_detail: string;
  environment: string;
  belongings: string;              // 顿号分隔
  hidden_detail: string;
  heart_rate: number;
  image_desc?: string;
}

// 单次 LLM 调用的完整输出
interface MomentCallResponse {
  status_nodes: StatusNode[];       // 3-4 个
  snapshot: TrackingSnapshot;       // 1 个
  summary_for_next: string;
}
```

---

## 5. 前端渲染方案（不变）

- **Hero 卡**：`status_nodes` 按间隔流式切换（原型 30s，生产按真实时段推送），AnimatePresence 淡入淡出
- **心率**：`setInterval` 每 1.5s 在基准值 ±5 波动 + 心脏图标跳动速率 = `60000/displayHR` ms
- **追踪定格**：到时间通知 → 时间线出现新节点（红点）→ 点击进入拍立得结果页
- **没图时**：渐变色块 + 大字环境描写 + 心声气泡替代拍立得

---

## 6. 和之前方案的差异总结

| 项 | reply-11 方案 | 最终方案 |
|---|---|---|
| 调用次数 | 1 次生成全量 12h | **3 次，每次 3h 间隔** |
| 每次输出 | 8-12 状态节点 + 3 定格 | **3-4 状态节点 + 1 定格** |
| 记忆同步 | 只用购买时的摘要 | **每次调用前检查是否需要重新提取** |
| 和聊天的关系 | 割裂 | **强相关（最新对话影响下一段生成）** |
| 成本 | ≈ ¥0.004 | ≈ ¥0.008（多了但仍极低） |
| 输出格式 | YAML | **YAML（不变）** |
| 心率跳动 | 代码层 | **代码层（不变）** |

---

## 7. 确认清单

- [x] 3 次调用 × 每次 3h 间隔
- [x] 每次调用传最新记忆摘要（>15 轮刷新）+ 上次 summary
- [x] 输出 YAML，3-4 个状态节点 + 1 个追踪定格
- [x] 心率实时跳动（代码层 ±5 波动 + 动效）
- [x] 第 1 次必有图，后续后端控制
- [x] hidden_detail 短钩子，不加引导文案
- [x] inner_thought = inner_voice_short（同一句）

如果没问题，我开始改代码 + PRD。改动分两步：
1. **先做**：types.ts 新结构 + MomentView Hero 卡重写 + 心率跳动 + mock 数据 → 给你看效果
2. **再做**：追踪结果页恢复 legacy 拍立得风格 + 扩充字段 + 档案跳详情
