# Reply 13 · F1 + F2 交付

> git：`704e47e`

---

## 改动清单

### types.ts
- 新增 `StatusNode`（7 字段）、`TrackingSnapshot`（7 字段）、`MomentCallResponse` 接口
- 新增 `MOCK_MOMENT_RESPONSES`：6 套完整 mock 数据，每套 3-4 个状态节点 + 1 个追踪定格
  - 套 1：画室画画 → 拿手机犹豫 → 出门 → 超市买哈密瓜
  - 套 2：超市停车场 → 车里犹豫 → 回家
  - 套 3：沙发刷手机 → 偷存照片 → 阳台吹风
  - 套 4：早上起床 → 梦到她 → 书房工作
  - 套 5：中午便利店 → 天台吃饭团 → 拍天空
  - 套 6：深夜失眠 → 翻聊天记录 → 反复看在线状态

### App.tsx
- state 改用 `statusNodes` + `currentNodeIndex` + `trackingSnapshots` 替代老的 `latestMomentSummary`
- `generateSnapshot` 从 mock 池轮取整套 `MomentCallResponse`，拼接状态节点 + 收集追踪定格
- HomeView 的 `latestMomentSummary` 从 `currentStatus` 派生

### MomentView 重写
保持原版粉色/毛玻璃/微气候粒子风格，Hero 卡改为：
- **顶栏**：`● 同频中 · {时间}` + `● LIVE` 绿色标签
- **地点 + 活动**：MapPin 图标 + 大字地点 + 副标活动描述
- **心情 + 心率 双小卡并排**：
  - 心情卡：emoji + 文字
  - 心率卡：心脏图标**实时跳动**（速率 = `60000/displayHR` ms），数字每 1.5s ±5 波动
- **内心独白**：`💭 此刻内心` + 斜体紫字引号包裹
- **状态流式切换**：每 30s 自动切到下一个 StatusNode（AnimatePresence 淡入淡出）
- **进度指示器**：节点总数的小条形进度

---

## 验收（`http://localhost:5174/`）

1. 购买 Ta 的此刻 → 进入 MomentView
2. Hero 卡应显示：地点 + 活动 + 心情 emoji + 心率跳动 + 内心独白
3. 等 30s → Hero 卡自动切换到下一个状态节点（文字淡出淡入）
4. 心脏图标在跳动，心率数字每 1.5s 微变
5. 点「刷新快照」→ 新的追踪定格节点出现在时间线 + Hero 卡拼接新的状态节点序列
