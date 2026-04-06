# Reply 14 · F3 追踪结果页 + 状态流转逻辑修正

> git：`e4bc30c`

---

## 改动清单

### 追踪结果页（TrackingResultOverlay）
- 恢复 legacy 拍立得风格：白色边框 + `rotate: -2` 微倾斜 + spring 弹入动画
- 拍立得内嵌心声气泡（`inner_voice` 第一句，斜体紫字）
- 追踪档案 6 字段：现在在做什么 / 所处环境 / 随身物品 / 捕获时间 / 此刻心率 / **隐藏细节**（玫红色高亮）
- 展开版心声卡（`inner_voice` 全文，3-5 句，紫色背景 + 斜体）
- 底部：「带去聊天」渐变按钮 + 「收起追踪记录」
- 背景：`backdrop-blur-2xl bg-white/50`（保持 legacy 毛玻璃风格）

### 状态节点流转逻辑修正
- `generateSnapshot` 拼接新节点时，把 `currentNodeIndex` 跳到新批次的起始位置
- Hero 卡只在新追踪结果产出后才开始流转那套新节点，到该批次末尾后停止
- 时间线每个追踪定格节点可点击，传入对应 `snapshotIndex` → 打开正确的结果页

### 其它修复
- 删除粉色进度条
- MomentView 加 `overflow-hidden` + header `shrink-0` 修复下滑问题

---

## 验收

1. 购买 Ta 的此刻 → MomentView → 点时间线节点 → **拍立得结果页**弹出（白框微倾斜 + 心声气泡 + 6 字段 + 隐藏细节 + 展开心声）
2. 刷新快照 → 新节点出现 → Hero 卡**跳到新批次**开始流转新的状态
3. 每个时间线节点都可以点击查看对应的追踪结果
