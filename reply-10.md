# Reply 10 · JSON 精简 + 格式可靠性方案

> 状态：**继续讨论**，不改代码

---

## 1. 你的答案落点

| 问题 | 落点 |
|---|---|
| Q7 缓存策略 | 3h 内会话轮次 > 15 则重新提取，否则复用 |
| Q8 引导文案 | 不加，`hidden_detail` 纯展示 |
| Q9 独白关系 | B：`inner_thought` = `inner_voice_short`，同一句话 |
| Q10 mock 套数 | 6 套够 |

---

## 2. 问题分析：当前 JSON 字段太多

上一轮设计的 `SnapshotData` 一次要输出 **16 个字段**（status 8 个 + detail 8 个），其中还有嵌套数组（`recent_actions`、`belongings`）。用便宜模型（doubao-flash / qwen-flash 级别）生成这么复杂的 JSON，大概率出问题：

- 字段名拼错 / 漏字段
- 数组格式不对（括号不闭合）
- 嵌套对象的引号/逗号错误
- 值类型搞混（数字写成字符串）

---

## 3. 优化方案：拆成 2 次简单调用

**思路**：与其让模型一次吐 16 个字段的复杂 JSON，不如拆成 2 次调用，每次只输出一个**扁平、无嵌套**的简单 JSON。

### 3.1 调用 1：状态概览（给 Hero 卡 + 时间线节点用）

```json
{
  "location": "私人画室",
  "activity": "对着画布发呆",
  "mood": "有点想你",
  "mood_emoji": "🥺",
  "heart_rate": 82,
  "inner_thought": "她今天有没有好好吃饭...",
  "time_period": "午后",
  "summary_for_next": "午后在画室画画，心情有点想念，买了哈密瓜"
}
```

**8 个字段，全部扁平，无嵌套数组，无嵌套对象。** 就算是 flash 级模型也能稳定输出。

### 3.2 调用 2：追踪详情（给结果页用）

```json
{
  "inner_voice": "刚才在超市看到那个哈密瓜，她上次说想吃来着。买了两个，一个留给自己，另一个等她下次来的时候给她。也不知道她什么时候会再来。",
  "activity_detail": "刚停好车，正走向超市入口",
  "environment": "空旷的地下车库，灯光昏暗，引擎声还在回荡",
  "belongings": "一杯冷掉的冰美式、车钥匙、手机里存着她的照片",
  "hidden_detail": "他的搜索记录里有一条关于生日礼物的搜索",
  "heart_rate": 82,
  "image_desc": "一个年轻男人站在昏暗的地下车库里，手里拿着咖啡杯，旁边是一辆银色的车"
}
```

**关键优化点**：

| 优化 | 原设计 | 新设计 |
|---|---|---|
| `belongings` | `string[]` 数组 | **改为纯字符串**，用顿号分隔（`"冰美式、车钥匙、手机"`），前端用 `split('、')` 拆 |
| `recent_actions` | `[{text, mins_ago}]` 嵌套对象数组 | **删除**，从调用 1 的 `activity` 字段 + 前端自动计算展示时间即可 |
| `inner_voice_short` | 单独字段 | **删除**，= `inner_thought`（Q9 确认了 B 方案） |
| `snapshot_image_seed` | 单独字段 | **删除**，用 `record_id` 做 seed |
| `capture_time` | 单独字段 | **删除**，前端用 `created_at` 时间戳格式化 |
| `has_image` | 布尔 | **删除**，后端在调用前决定是否请求调用 2 的 `image_desc`；如果不要图就不传这个指令 |
| `image_prompt` | 单独字段 | **合并为 `image_desc`**，生产化时工作流下一步转写为生图提示词 |

### 3.3 字段总数对比

| | 原设计 | 新设计 |
|---|---|---|
| 调用次数 | 1 次（16 字段 + 嵌套） | 2 次（8 字段 + 7 字段，全扁平） |
| 嵌套结构 | 2 个数组 + 嵌套对象 | **0 个** |
| 总 token | ~400 output | ~200 + ~250 = ~450（略多但更可靠） |
| 格式出错率 | 高 | **极低**（扁平 JSON 几乎不出错） |

---

## 4. 格式兜底

即使拆成了简单 JSON，还是要做兜底：

```
LLM 输出
  ↓
正则预处理：提取 ```json...``` 代码块 / 提取 {...} 
  ↓
JSON.parse()
  ↓ 失败
json-repair 服务修复（你已有：POST api.ideaflow.games/json-repair/repair）
  ↓ 仍然失败
用默认值填充 + 记日志告警
```

前端 mock 阶段不经过这个流程，直接从 mock 池里取。

---

## 5. 调用成本估算

以 doubao-seed-1.6-flash 为例（最便宜的选项）：

| | 调用 1（状态） | 调用 2（详情） | Step 0（摘要提取） |
|---|---|---|---|
| input | ~500 tokens（人设 + 摘要 + 上次摘要句） | ~600 tokens（人设 + 摘要 + 调用 1 的结果） | ~1500 tokens（最近对话原文） |
| output | ~120 tokens | ~200 tokens | ~100 tokens |
| 频率 | 每次快照 1 次 | 每次快照 1 次 | 每次追踪 1-2 次（缓存 + 15 轮阈值） |

一次完整 12h 追踪（3 次快照）：
- 调用 1 × 3 = ~1860 tokens
- 调用 2 × 3 = ~2400 tokens  
- Step 0 × 1~2 = ~1600~3200 tokens
- **总计 ≈ 5800~7500 tokens**

用 doubao-flash 大约 ¥0.002/次追踪，成本可以忽略。

---

## 6. 修订后的最终数据结构

```ts
// Step 0 输出：记忆摘要（缓存，15 轮会话后刷新）
interface MemoryContext {
  relationship_stage: string;      // 关系阶段
  user_recent_topics: string;      // 用户近期话题（纯字符串，顿号分隔）
  user_emotional_state: string;    // 用户情绪倾向
  memorable_details: string;       // 值得记住的细节（纯字符串）
  last_interaction_tone: string;   // 上次对话氛围
}

// 调用 1 输出：状态概览（Hero 卡 + 时间线节点）
interface MomentStatus {
  location: string;
  activity: string;
  mood: string;
  mood_emoji: string;
  heart_rate: number;
  inner_thought: string;
  time_period: string;
  summary_for_next: string;
}

// 调用 2 输出：追踪详情（结果页）
interface TrackingDetail {
  inner_voice: string;             // 展开版心声（3-5 句）
  activity_detail: string;
  environment: string;
  belongings: string;              // 顿号分隔，前端 split
  hidden_detail: string;           // 短钩子（≤ 20 字）
  heart_rate: number;
  image_desc?: string;             // 仅需要生图时才有
}

// 合并后的单次快照数据
interface SnapshotData {
  status: MomentStatus;
  detail: TrackingDetail;
}
```

**注意**：`MemoryContext` 也全部改成了纯字符串（不用数组），进一步降低 Step 0 的格式出错风险。

---

## 7. 调用 2 是否可以省？

还有一个更激进的方案：**调用 2 不是每次快照都请求，而是用户点击时间线节点时才按需请求**。

| 方案 | 说明 | 优点 | 缺点 |
|---|---|---|---|
| 预生成 | 快照产出时同时请求调用 1 + 调用 2 | 用户点击秒开 | 如果用户不看详情，调用 2 浪费了 |
| **按需生成** | 快照产出时只请求调用 1；用户点击节点时再请求调用 2 | 节省成本（用户可能不看每条详情） | 点击后需要 1-2s loading |

**建议**：按需生成。因为 3 次快照用户不一定每条都点开看详情。按需的话，调用 2 的成本从 3 次降到平均 1.5 次。加一个点击后的小 loading 动画（1-2s）即可。

---

## 8. 追问

**Q11**：调用 2 你选「预生成」还是「按需生成」？

**Q12**：`MemoryContext` 的 5 个字段也是纯字符串了（不用数组），你觉得 `user_recent_topics` 和 `memorable_details` 合并成一个字段 `key_context`（"用户最近关心的事和值得记住的细节"）行不行？这样 Step 0 只输出 4 个字段，更不容易出错。

**Q13**：调用 2 的 `image_desc` 你之前说要在工作流里转写为更好的生图提示词。这个"转写"是再调一次 LLM（第 3 次调用）？还是用固定模板拼接（把 `image_desc` + 角色外貌描述 + 画风关键词拼在一起）？固定模板更省但质量一般。

方案确认后我就开始改代码了。
