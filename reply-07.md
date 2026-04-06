# Reply 07 · 阶段 E3 + E4 交付 + StrictMode 修复

> git：`e06f478` (E4) ← `39246d4` (StrictMode fix) ← `0625aab` (E3)

---

## 1. StrictMode 双条新事件修复

**根因**：React StrictMode 在开发环境下对 `setState(fn)` 回调调用两次。`generateSnapshot` 放在 `setActiveJobId((cur) => { ... })` 内部，导致首张快照被创建两遍。

**修法**：新增 `activeJobIdRef = useRef()`，在 setTimeout 回调里直接读 `activeJobIdRef.current` 判断用户是否守到底，所有副作用移到 state updater 外面执行。

---

## 2. E3 · Ta 的此刻 12h 追踪

- `currentTrackingSessionId` + `snapshotCount` state 管理追踪 session
- `generateSnapshot(sessionId, statusOverride?)` 共用函数：mock 数据池 → 产出 Drop + ArchiveEntry（带 `tracking_session_id`），上限 3 次
- `ta_moment_purchase` 的 Job ready 时**不走通用 Drop 逻辑**，全部由 `generateSnapshot` 统一产出（避免重复）
- **MomentView**：
  - 新增 `snapshots` prop（当前 session 的 ArchiveEntry 数组）
  - 时间线节点**动态渲染**：每刷新一张，新节点 motion 动画进入
  - 「本轮快照：N/3」进度 + 刷新按钮 + 3/3 后按钮消失
- **档案 TaMomentGroupedList**：按 `tracking_session_id` 分组，组标题只有时间，虚线分隔，组级「带去聊天」

---

## 3. E4 · 档案跳详情 + demo 数据

- **卡片点击跳详情**：`onViewDetail(entry)` 回调，根据 `source_module` 映射到对应 View
  - `date_ready` → DateResultView
  - `ta_moment_*` → MomentView
  - `game_settlement_ready` → GameSettlementView
  - `ta_world_browser` → TaWorldBrowserView
  - `ta_world_shopping` → TaWorldShoppingView
- **TaMomentGroupedList** 的组标题也可点击跳 MomentView
- **预埋 8 条 demo 数据**（`useState` 初始值函数）：
  - 共度片刻 × 2（海边/咖啡店，一条已收藏）
  - Ta 的此刻 × 3（一组完整追踪，共享 `demo_session_001`）
  - Ta 的世界 × 2（浏览器/购物清单，购物清单那条 clue_sent=true 演示已带去状态）
  - 小游戏 × 1（已收藏的票根）

---

## 4. PRD v1.2 同步

- 3.11 新增 Ta 的此刻分组渲染规则 + 卡片点击跳详情 + 预埋 demo 数据说明

---

## 5. 验收（`http://localhost:5174/`）

1. 首页右上 BookOpen → 羁绊档案 → **4 个 Tab 都有预埋数据**
2. Ta 的此刻 Tab → 3 条快照归在一组，虚线分隔，组标题显示时间
3. 任意卡片**整卡点击** → 跳到对应详情页
4. 购物清单那条显示**灰色「已带去聊天」** + 说明文案
5. 购买 Ta 的此刻 → 新事件**只有一条** → MomentView → 刷新按钮 → 新节点动画出现
