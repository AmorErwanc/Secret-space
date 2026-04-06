# Reply 11 · 状态流式渲染 + 输出格式 + 最终调用方案

> 状态：**继续讨论**，不改代码

---

## 1. 重新理解你的意图

你要的不是"3 次静态快照"，而是更接近这样的体验：

```
用户购买 → 生成一段连续的生活流（包含多个小事件）
→ 前端每几十分钟从这段流里"刷新"出下一个状态
→ Hero 卡的状态像直播一样切换（对着画布发呆 → 拿起手机 → 又放下 → 走到窗边...）
→ 心率实时跳动（代码层 mock，不依赖 LLM）
→ 追踪详情是"定格"的快照，到时间自动生成并通知用户
```

这和之前"3 次独立快照"的设计根本不同。让我重新梳理。

---

## 2. 修订后的架构

### 2.1 LLM 只调 1 次，生成完整的 12h 生活流

不再拆成"调用 1 + 调用 2"两次，改为 **1 次调用生成全量数据**：

```
购买 Ta 的此刻
  ↓
Step 0 · 记忆摘要提取（缓存复用，不重复调）
  ↓
Step 1 · 1 次 LLM 调用 → 生成 12h 完整生活流
  输出包含：
  ├── status_timeline: 8-12 个连续状态节点（每个几十分钟到 1 小时）
  ├── tracking_snapshots: 3 个定格追踪详情（对应 T=0 / T+3h / T+6h）
  └── summary_for_next: 摘要句
  ↓
Step 2 · 后处理 + 存储
  ↓
前端：
  - status_timeline 的节点按时间依次渲染到 Hero 卡（每 N 分钟切换下一个）
  - 心率在代码层做实时波动 + 心跳动效
  - tracking_snapshots 到时间后通知用户，点击进入定格详情页
```

**为什么合成 1 次调用**：
- DeepSeek V3.2 的上下文窗口和输出能力完全够（128K 上下文，8K+ 输出）
- 1 次调用生成的内容**内在连贯**——LLM 自己决定事件之间的因果关系，比拆 2 次各自生成更自然
- 成本：1 次调用 vs 2 次调用，input tokens 不变（人设 + 摘要只传 1 次），output 总量也差不多

### 2.2 成本分析（DeepSeek V3.2）

DeepSeek V3.2 定价（官方）：
- 输入：¥1 / 1M tokens（缓存命中 ¥0.1）
- 输出：¥2 / 1M tokens

| | tokens | 费用 |
|---|---|---|
| input（人设 + 摘要 + 指令） | ~800 | ¥0.0008 |
| output（status_timeline × 10 + snapshots × 3） | ~1500 | ¥0.003 |
| **单次追踪总计** | ~2300 | **≈ ¥0.004** |

加上 Step 0 摘要提取 + 1-2 次生图转写，一次完整追踪 **≈ ¥0.01**。非常便宜。

---

## 3. 输出格式：JSON vs YAML vs Markdown

### 对比

| 格式 | 格式出错率 | LLM 生成难度 | 前端解析 | 可读性 |
|---|---|---|---|---|
| JSON | 中（括号/逗号/引号） | 中 | `JSON.parse()` 一行 | 差（嵌套深时难读） |
| YAML | **低**（无括号/逗号） | **低** | 需要 yaml 库 | **好** |
| Markdown | 极低（纯文本） | 极低 | 需要自定义解析 | 好但不结构化 |

### 我的建议：**用 YAML**

理由：
1. DeepSeek V3.2 生成 YAML 比 JSON 稳定得多——不需要配对 `{}`、不需要转义引号、不需要尾逗号
2. 嵌套用缩进表达，LLM 擅长缩进但不擅长数括号
3. 前端用 `js-yaml`（7KB gzip）一行解析：`yaml.load(text)`
4. 出错时 YAML 比 JSON 更容易人工/程序修复（缩进错误远比括号遗漏好定位）

**示例输出**：

```yaml
status_timeline:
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
    activity: 披了件外套准备出门，好像想去买点什么
    mood: 下定决心
    mood_emoji: "😤"
    heart_rate: 78
    inner_thought: 上次她说想吃哈密瓜来着

  - time: "15:40"
    location: 超市
    activity: 在水果区挑了很久，最后拿了两个哈密瓜
    mood: 有点开心
    mood_emoji: "😊"
    heart_rate: 80
    inner_thought: 一个给自己，一个等她来的时候给她

tracking_snapshots:
  - trigger_time: "14:00"
    inner_voice: |
      刚才画到一半突然走神了。
      脑子里莫名其妙冒出来她上次笑的样子。
      那个笑——算了不想了，越想越画不下去。
    activity_detail: 坐在画架前，左手沾着干掉的群青色颜料
    environment: 画室很安静，只有空调的嗡嗡声，窗帘半拉着，阳光从缝隙里漏进来
    belongings: 一杯冷掉的美式、手机反扣在桌上、画了一半的风景
    hidden_detail: 他删掉了一条写了一半的消息草稿
    heart_rate: 72
    image_desc: 一个年轻男人坐在画架前发呆，手上沾着颜料，阳光从窗帘缝隙照进来

  - trigger_time: "17:00"
    inner_voice: |
      超市的哈密瓜不太好挑。
      她上次说喜欢吃那种闻起来很香的。
      我闻了好几个，有个阿姨看我的眼神很奇怪。
      管她呢。
    activity_detail: 从超市出来，提着两袋东西走向停车场
    environment: 傍晚的超市门口，霓虹灯刚亮，空气里有烤红薯的味道
    belongings: 两个哈密瓜、一袋零食、车钥匙
    hidden_detail: 购物小票上还买了一盒她爱吃的草莓味糖
    heart_rate: 76
    image_desc: 傍晚超市门口，一个年轻男人提着购物袋，霓虹灯映在他脸上

  - trigger_time: "20:00"
    inner_voice: |
      把哈密瓜放冰箱了。
      坐在沙发上刷手机，翻到了她三天前发的一条动态。
      那张照片她笑得很好看。
      我存了。
    activity_detail: 窝在沙发上刷手机，电视开着但没在看
    environment: 客厅灯光很暗，只有电视的蓝光和手机屏幕的白光
    belongings: 手机、沙发上的毯子、茶几上放着没喝完的水
    hidden_detail: 他偷偷保存了你三天前的一张照片
    heart_rate: 68
    image_desc: 昏暗客厅里一个年轻男人窝在沙发上看手机，电视蓝光映在脸上

summary_for_next: 今天下午在画室画画走神想起她，出门去超市买了哈密瓜，晚上在家刷手机偷存了她的照片
```

---

## 4. 前端渲染方案

### 4.1 Hero 卡状态流式切换

```
status_timeline 有 8-12 个节点
  ↓
前端按「真实时间间距 ÷ 压缩比」的间隔依次切换
  ↓
原型阶段：每 30-60s 切换一个节点（12h 的内容压缩到 ~10 分钟体验完）
生产阶段：按真实时间间距推送（几十分钟一次）
```

切换时做 AnimatePresence 淡入淡出（和现在的 `latestMomentSummary` 切换动画一致）。

### 4.2 心率实时跳动

心率值来自 LLM 生成的 `heart_rate` 基准值，**代码层在基准值附近做 ±5 BPM 的随机波动**（每 1.5s 更新一次），配合心跳动效：

```ts
// 代码层心率波动（不依赖 LLM）
const [displayHR, setDisplayHR] = useState(baseHR);
useEffect(() => {
  const t = setInterval(() => {
    setDisplayHR(baseHR + Math.floor(Math.random() * 11) - 5); // ±5 BPM
  }, 1500);
  return () => clearInterval(t);
}, [baseHR]);
```

心脏图标的跳动频率也随 `displayHR` 变化——心率高跳得快，心率低跳得慢：

```ts
// 心跳动效速度 = 60000 / displayHR（ms 每跳）
const heartbeatDuration = 60000 / displayHR; // 例：75 BPM → 800ms/跳
```

### 4.3 追踪详情定格

3 个 `tracking_snapshots` 对应 3 个定格时间点。到时间后：
- 后端推送（生产）/ 前端定时器触发（原型）
- 通知用户"新的追踪快照已生成"
- 时间线上出现新节点（带红点）
- 点击进入结果页（拍立得 + 信息卡 + 心声展开）

---

## 5. 修订后的最终数据结构

```ts
// 一个状态节点（Hero 卡渲染用，8-12 个组成 timeline）
interface StatusNode {
  time: string;              // "14:00"
  location: string;
  activity: string;
  mood: string;
  mood_emoji: string;
  heart_rate: number;        // 基准值，前端在此基础上 ±5 波动
  inner_thought: string;     // ≤ 30 字
}

// 一个追踪详情定格（结果页用，共 3 个）
interface TrackingSnapshot {
  trigger_time: string;      // "14:00" / "17:00" / "20:00"
  inner_voice: string;       // 展开版心声（3-5 句，YAML 用 | 多行）
  activity_detail: string;
  environment: string;
  belongings: string;        // 顿号分隔
  hidden_detail: string;     // ≤ 20 字
  heart_rate: number;
  image_desc?: string;       // 生图描述（第 1 个必有，后续由后端决定）
}

// 1 次 LLM 调用的完整输出
interface MomentFullResponse {
  status_timeline: StatusNode[];        // 8-12 个
  tracking_snapshots: TrackingSnapshot[]; // 3 个
  summary_for_next: string;             // ≤ 50 字
}
```

---

## 6. 追问

**Q14**：原型阶段 `status_timeline` 的节点数你觉得 mock 几个合适？我计划 mock **4-5 个**（控制 demo 体验时长在 2-3 分钟，每 30s 切换一个），生产再增加到 8-12 个。

**Q15**：YAML 作为 LLM 输出格式你接受吗？需要前端加一个 `js-yaml` 依赖（~7KB）。如果你不想加依赖，我也可以用 JSON 但在 prompt 里加更严格的格式约束 + json-repair 兜底。

**Q16**：心率实时跳动 + 心跳动效这个你确认要做吗？前端成本不高（一个 `setInterval` + CSS animation 变速），但如果你觉得原型阶段没必要可以先跳过。

确认后我开始改代码。
