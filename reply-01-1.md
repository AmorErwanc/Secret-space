# Reply 01 · 统一出口解释 + 老代码情况说明 + 本轮变更计划

> 本文档对应你上一条指令的回复。按你的要求，每次回复都会在 `/Users/edy/Downloads/秘密空间/` 下留一份文档。

---

## 0. 已完成的动作

1. ✅ **git 基线已保存**：`/Users/edy/Downloads/秘密空间` 已初始化为 git 仓库，当前状态已 commit（hash `6004a41`，消息：`baseline: Ta 的隐秘角落 重写后基线（含 types.ts / App.tsx 2134 行 / PRD v1.0）`）。后续任何改动都会在这个基线之上，方便你 `git diff` 查看差异，也方便 revert。
2. ✅ **Vite dev server 已启动**：访问 **http://localhost:3000/** 可以在线查看当前基线的页面效果。进程以 `--host=0.0.0.0 --port=3000` 启动，局域网内其它设备用你的 Mac IP 也能访问。

---

## 1. 详细解释"所有异步产物必须从'新事件'统一出口进入"

这是本期交互设计的**强约束**，也是"Ta 的隐秘角落"整个产品区别于普通列表式 AI 应用的核心。展开讲：

### 1.1 什么叫"异步产物"

产品里有 7 种会随时间推移、由后端/模型**异步**产生的内容片段：

| 编号 | 来源 | 触发方 | 等待时间 |
|---|---|---|---|
| A | Ta 的此刻 购买后首张快照（`ta_moment_first`） | 用户购买 | 8 秒（模型生成） |
| B | Ta 的此刻 每 3h 自动快照（`ta_moment_snapshot`） | 系统定时 | 无用户感知 |
| C | 共度片刻 约会剧情（`date_ready`） | 用户发起 | 9 秒（模型生成） |
| D | 小游戏 对局场景搭建（`game_scene_ready`） | 用户发起 | 7 秒（模型生成） |
| E | 小游戏 结算票根（`game_settlement_ready`） | 用户玩完 | 8 秒（模型生成） |
| F | Ta 的浏览器记录 日更（`ta_world_browser`） | 系统定时 / 一次性消费后 | 无用户感知 |
| G | Ta 的购物清单 日更（`ta_world_shopping`） | 系统定时 / 一次性消费后 | 无用户感知 |

这 7 种都叫"异步产物"。它们的共同特点是：**产生的时刻和用户想看的时刻是错开的**。

### 1.2 如果不做"统一出口"会怎样

反面教材（老派 AI app 的做法）：
- 购买 Ta 的此刻 → 原地 loading 转圈 → 强制阻塞用户 → 结果页
- 发起约会 → 同上
- 自动快照直接塞进时间线 → 用户要自己去 timeline 里翻红点
- Ta 的世界日更在首页 Banner 轮播一下

问题：
1. **阻塞体验差**：每个功能都强制用户在原地等 8 秒，用户要么耐着性子等要么离开
2. **通知入口散**：系统给的每种异步结果都有不同的落位（timeline 红点 / Banner / 首页小徽章），用户认知成本高
3. **"等待期"无事可做**：用户在等 A 产物的时候不能同时发起 B，因为视图被 loading 占了
4. **没有统一的"新鲜度"概念**：用户不知道"现在有多少新东西等着我看"

### 1.3 统一出口怎么解决

**核心思路**：所有异步产物，不管是用户主动触发（购买/约会/小游戏）还是系统定时掉落（快照/日更），都不许直接"出现在它们原本该在的地方"。它们必须先变成一个叫 `Drop` 的**标准化包裹**，进入一个**全局通知抽屉** `NewDropBar`（中文名：**新事件**）。

`Drop` 的字段（见 `types.ts:63-77`）：
```
drop_id, source_module, record_id, created_at, status,
teaser_copy, cover_thumb, target_view, target_params,
expires_at, ...
```

- `source_module` 说明这是哪类产物
- `teaser_copy` 是冒泡提示语（例如"陆沉已经在约定的地点等你了…"）
- `target_view` 说明"点击这个通知应该跳去哪个页面"
- `target_params` 携带跳转参数

**状态机**：
```
pending（正在生成，最小化的加载页在跑）
   ↓
ready（生成好，NewDropBar 红点亮起）
   ↓
previewed（用户展开抽屉看到了它，还没点进去）
   ↓
consumed（用户点击了，跳到 target_view，从未读变已读）
```

NewDropBar 贴在首页底部，永远是"**所有未读异步产物的唯一入口**"。

### 1.4 这条强约束具体意味着什么

正面解释：
1. **用户发起约会 → 弹 GenerationLoadingView → 可以点 × 退出等待页 → 回到首页 → Job 继续在后台跑 → 约会剧情生成好 → NewDropBar 冒气泡「陆沉已经在约定的地点等你了…」→ 用户点气泡 → 跳到 DateResultView**
2. **系统在凌晨 2 点自动生成了陆沉的一张新快照 → Drop(pending) → 用户第二天早上打开 app → NewDropBar 已经显示「又一次捕捉到了他的此刻」→ 点进去看 → MomentView**
3. **用户一次性消费购买了 Ta 的浏览器记录 → 模型生成结构化内容 → Drop(ta_world_browser) → NewDropBar 冒气泡「原来他最近在偷偷搜这些东西」→ 点进去看 → TaWorldBrowserView**

反面解释（**哪些是被禁止的**）：
- ❌ 不允许 `moment` 页面里直接展示一个"刚刚生成的快照"（用户必须通过 NewDropBar 进入才能看）
- ❌ 不允许 `date_result` 的 loading 结束后直接 setCurrentView('date_result')（必须先落成 Drop，用户从 NewDropBar 点进）
- ❌ 不允许在 timeline / archive 里加"新内容"红点直接打开结果
- ❌ 不允许在 home 首页顶部 Banner 轮播异步结果

### 1.5 为什么要这么严格

1. **认知统一**：用户只需要记住一件事——"新东西都在底部新事件里"。这是品牌级别的交互原语，类似微信"消息"tab、Instagram Activity Feed。
2. **可退出 = 消费自由**：用户触发异步任务后可以安心做别的，不怕错过。这是这个产品"陪伴感"的来源——"他在准备，你也可以做你的事"。
3. **异步产物有期限**：`Drop.expires_at` 让运营可以设计"错过就没了"的稀缺感（本期用 24h）。如果允许多个入口进入，过期逻辑就无处落地。
4. **运营可观测**：所有异步产物变成一条同构的数据流，埋点/推荐/过期/收藏都可以统一做。

### 1.6 你在首页能看到的效果

基线原型里（你现在打开 http://localhost:3000/ 能看到的状态）：
- 首页底部有一根胶囊条 **新事件**，上面跑着 teaser 文案
- 右边红点数字是未读 Drop 数量
- 点击胶囊 → 弹起半屏 DropsPanel，列出所有 ready 的 Drop
- 每条 Drop 有「去看看」按钮 → 点击后跳到对应目标页，这条 Drop 从未读变已读
- 旁边的书签图标是**待回聊线索抽屉**入口（一次性线索那套东西）

---

## 2. 你本轮提的 5 件事 · 状态一览

| # | 要求 | 当前状态 | 备注 |
|---|---|---|---|
| 1 | 保留多轮骰子/卡牌飞入动画，不能砍 | ❌ 未处理 | 见第 3 节 |
| 2 | DateResultView 改乙游剧情交互（背景图 + 点击推进旁白人物发言 + 左上角历史记录 + 纯净模式） | ❌ 未处理 | 见第 3 节 |
| 3 | Ta 的世界要真实结构化 HTML 渲染（模板 + 模型生成 JSON 填充） | ❌ 未处理 | 见第 3 节 + 老代码问题 |
| 4 | 详细解释"统一出口" | ✅ 已完成 | 见本文档第 1 节 |
| 5 | git 本地保存 + 在线预览 | ✅ 已完成 | 见本文档第 0 节 |

---

## 3. ⚠️ 关键问题：老代码已经被覆盖了

这是我必须先跟你对齐的事情。

你上一条说：
> Ta 的世界用 mock 数据列表，要真实结构化 HTML 渲染，**就用我之前这部分的代码即可**

和：
> 不要改动我原本的代码的页面风格（指 DateResultView）

**但在上一轮重写里，老 `App.tsx`（2766 行）已经被新文件（2134 行）完全覆盖，git 基线 commit 之前没有历史**。我搜了 `node_modules/.vite` 缓存、项目目录的 `.bak/.backup`，都没有老代码的残留。PDF 设计方案里只有设计稿而不是代码。

也就是说：
- GameView 老版的**骰子旋转 + 卡片飞入 + 印章盖下**的完整动画代码，**我手头没有**
- DateResultView 老版的**分镜切换视觉**，**我手头没有**
- TaWorldBrowserView / TaWorldShoppingView 的**结构化 HTML 模板**，**从来就没有**（老原型里这俩页根本没实现过，是我这次新建的）

好消息是：
1. `src/index.css` 里老动画关键帧都还在（`spin-fast`、`card-fly-ta`、`card-fly-me`、`stamp-pop`、`shake-fade`、`scale-up-bounce`、`paper-edge`），说明原动画行为是可以从 CSS 反推的
2. 我可以基于你的描述 + CSS 关键帧 + PDF 设计方案**重建**一个接近原版风格的版本
3. 这次重建的结果会通过 git commit 保存，以后不会再丢

### 3.1 两个选项，请你选一个

**选项 A（推荐）**：我基于 CSS 关键帧 + 你当时的描述 + PDF 方案**重建**三处功能：
- `GameView`：恢复多轮骰子 `animate-spin-fast` + 卡牌 `animate-card-fly-ta`/`animate-card-fly-me` + 印章 `animate-stamp-pop` + 失败 `animate-shake-fade` + 胜利 `animate-scale-up-bounce` 的完整视觉，多轮对局 (round 1/2/3)，每轮 rolling → dealing → answering → reacting 四阶段。
- `DateResultView`：改成乙游点击推进剧情（背景图 + 旁白 + 角色立绘发言气泡 + 左上角历史记录按钮 + 纯净模式切换按钮）。
- `TaWorldBrowserView` / `TaWorldShoppingView`：定义两套 TypeScript 结构化 JSON schema（浏览器用 `BrowserPayload`，购物清单用 `ShoppingPayload`），写一份 mock JSON 数据，写固定的 HTML 模板组件渲染，用户点"购买一次"触发一次生成（本期仍用 setTimeout 模拟），生成完通过 NewDropBar 通知。

**选项 B**：如果你还有老代码（比如本地其它位置的副本、云盘、Figma 代码导出、之前给我看过的 chat 记录截图等），贴给我或者放到 `/Users/edy/Downloads/秘密空间/legacy/` 下面，我严格照搬。

### 3.2 我的建议

我建议走 **选项 A**，理由：
- 你现在需要的是快速看到页面跑起来
- 老代码即便找回来也要做一定改造才能接到新的 Job/Drop 状态机上
- 重建版本会更贴合你最终的产品规格，而不是老原型的过渡态
- 所有改动都会 git commit，不会再丢

### 3.3 如果你选 A，我会立刻启动 Agent 做以下事情

1. 读当前 `App.tsx`，定位 `GameView` / `DateResultView` / `TaWorldBrowserView` / `TaWorldShoppingView`
2. 分别重写这 4 个组件
3. 对 Ta 的世界：补充 `types.ts` 新增 `BrowserPayload` / `ShoppingPayload` 接口 + mock 数据常量
4. 验证编译通过（`npx tsc --noEmit`）
5. git commit `refactor: 恢复乙游风/对局动画/Ta 的世界模板化`
6. Vite 已经在跑，支持 HMR，你刷新 http://localhost:3000/ 就能看到

---

## 4. 等你回复一句话即可

**你只要回复 "A" 或 "B"，我就继续动手。**

如果同时还想告诉我：
- Ta 的世界"一次性消费购买后生成"的具体触发位置（是在首页卡上加一个"一次性唤醒"按钮，还是首页卡本身点击就算触发？）
- 每个主题的 mock 数据你有没有更具体的脑图（比如商品种类、浏览记录条数、时间跨度等）

都可以一并说。没有补充的话我就按"首页卡本身点击即触发生成"来做。

---

## 附录 · 预览地址

- **Vite dev server**：http://localhost:3000/
- **当前 git 分支**：`main`（默认）
- **当前 HEAD**：`6004a41`
- **源文件**：`/Users/edy/Downloads/秘密空间/羁绊空间---ai-陪伴原型/src/App.tsx`
- **类型定义**：`/Users/edy/Downloads/秘密空间/羁绊空间---ai-陪伴原型/src/types.ts`
- **PRD v1.0**：`/Users/edy/Downloads/秘密空间/PRD.md`
