# Reply 06 · 阶段 E1 + E2 交付

> 状态：**E1 + E2 已落地**，E3/E4 待你确认后继续
> git：`91651a4` (E2) ← `330b1b8` (E1)

---

## 1. E1 · types.ts 更新 + 角色名变量化 + PRD v1.2

### types.ts 变更

| 改动 | 说明 |
|---|---|
| `CHARACTER_NAME = '陆沉'` | 全局角色名变量，文件内短别名 `C`，所有文案模板串用变量，不允许硬编码 |
| `JobType` 新增 2 个 | `ta_world_browser` / `ta_world_shopping` |
| `ArchiveEntry.tracking_session_id` | 仅 ta_moment 用，同一次购买的所有快照共享此 ID |
| `TaWorldPurchaseConfig` 接口 | `theme_key` / `title` / `subtitle` / `cta_text` / `price` / `currency_name` / `cancel_text` |
| `TA_WORLD_PURCHASE_CONFIGS` | 浏览器 15 造梦豆，购物清单 10 造梦豆（价格可配置） |
| `LoadingConfig.theme` | 新增 `'ta_world'` 选项 |
| `LOADING_CONFIGS` 6 套 | 文案全部笼统化（不再写太具体），角色名用 `C` 变量 |
| `DROP_TEASER_POOLS` | 所有包含角色名的文案改用 `C` 变量 |

### PRD v1.2

```
头部  v1.1 → v1.2，加角色名变量说明 + 货币统一造梦豆
2.3   自动掉落 → 全部改为用户触发，删除定时器概念
3.5   Ta 的此刻 24h → 12h，3 次快照规则（购买时 + 3h + 6h），手动刷新方案
3.8   Ta 的世界购买流程完整重写（购买弹窗 + startJob → loading → 结果页）
8     v1.2 变更日志 10 条
```

---

## 2. E2 · 删定时器 + 购买弹窗 + 路由改动

### App.tsx 变更

| 改动 | 说明 |
|---|---|
| 删除 3 个 `setInterval` | `ta_moment_snapshot` 10s、`ta_world_browser` 20s、`ta_world_shopping` 25s 全部删除 |
| `startJob` 的 `sourceMap` / `targetMap` | 新增 `ta_world_browser` → `'ta_world_browser'` / `ta_world_shopping` → `'ta_world_shopping'` 映射 |
| 首页 Ta 的世界卡片 | `setCurrentView(...)` → `setShowTaWorldSheet('browser'/'shopping')` |
| 新增 `showTaWorldSheet` state | `'browser' \| 'shopping' \| null` |
| 新增 `TaWorldPurchaseSheet` 组件 | 底部弹起，居中图标 + 标题/副标题 + CTA「立即查看」+ `{price} 造梦豆` + 「再想想」 |
| `PurchaseSheet` 文案 | `200 心跳币` → `200 造梦豆`，`24h` → `12h` |
| `GenerationLoadingView` | `themeBg` / `themeDot` 新增 `ta_world` 的青绿色系 |

### 购买弹窗视觉

- **浏览器**：橙色系渐变 `from-orange-50 to-amber-50`，Globe 图标，「偷看陆沉的浏览器记录」，15 造梦豆
- **购物清单**：粉色系渐变 `from-pink-50 to-rose-50`，ShoppingBag 图标，「偷翻陆沉的购物清单」，10 造梦豆
- 无信息面板（你明确不要），只有标题/副标题 + CTA + 价格 + 取消

---

## 3. 验收点

`http://localhost:5174/`：

1. 首页点 Ta 的浏览器记录 → 弹购买弹窗（橙色系，15 造梦豆）
2. 点「立即查看」→ loading（青绿色系）→ 守到底跳 TaWorldBrowserView
3. 首页不再有新事件气泡自动刷新
4. Ta 的此刻购买弹窗显示「12h 深度追踪」+「200 造梦豆」

---

## 4. 待做（E3 + E4）

- **E3**：Ta 的此刻购买时推首张快照 + MomentView 手动刷新按钮 + 档案 Ta 的此刻 Tab 按 `tracking_session_id` 分组渲染
- **E4**：档案所有 Tab 卡片点击跳详情页 + 预埋 8 条 mock ArchiveEntry 初始数据
