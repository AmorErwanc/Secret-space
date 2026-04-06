/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 羁绊空间 · 类型定义、文案池、加载配置
 *
 * 这里收纳所有跨组件共享的结构化定义。
 * - 事件（Drop）：羁绊空间所有异步产物的统一出口载荷
 * - 作业（Job）：耗时 AI 生成任务的统一状态机
 * - 线索（Clue）：用户"看过但没带去聊天"的兜底回收
 * - 文案池：teaser/loading 文案的随机来源
 */

// ========== 角色名变量（全局替换用，运营可配，不允许在组件内硬编码角色名） ==========
export const CHARACTER_NAME = '陆沉';
const C = CHARACTER_NAME; // 短别名，仅在本文件内使用

// ========== View 路由 ==========
export type View =
  | 'opening'            // P1 首次进入开场页
  | 'home'               // Ta 的隐秘角落 首页
  | 'archive'            // 羁绊档案
  | 'moment'             // Ta 的此刻
  | 'date_result'        // 共度片刻 AVG 阅读结果
  | 'game_truth_or_dare' // 真心话大冒险 对局
  | 'game_settlement'    // 真心话大冒险 结算票根
  | 'ta_world_browser'   // Ta 的世界 · 浏览器记录
  | 'ta_world_shopping'; // Ta 的世界 · 购物清单

// ========== 异步作业 Job ==========
export type JobType =
  | 'ta_moment_purchase'   // 购买 Ta 的此刻 → 抽取上下文 + 生成首节点 + 状态列表
  | 'date'                 // 共度片刻 → 生成约会剧情
  | 'game_scene'           // 小游戏 → 搭建对局场景
  | 'game_settlement'      // 小游戏 → 生成结算票根
  | 'ta_world_browser'     // Ta 的世界 · 浏览器记录 → 生成结构化内容
  | 'ta_world_shopping';   // Ta 的世界 · 购物清单 → 生成结构化内容

export type JobStatus = 'queued' | 'generating' | 'ready' | 'failed';

export interface Job {
  job_id: string;
  job_type: JobType;
  status: JobStatus;
  progress: number;         // 0~1
  created_at: number;       // epoch ms
  ready_at?: number;
  drop_id?: string;         // ready 后关联的 Drop
  input_payload?: Record<string, unknown>;
}

// ========== 新事件 Drop ==========
export type DropSource =
  | 'ta_moment_first'        // 购买后的第一张快照
  | 'ta_moment_snapshot'     // 12h 追踪期间的快照（共 3 次：购买时 + 3h + 6h）
  | 'date_ready'             // 约会剧情生成好
  | 'game_scene_ready'       // 游戏场景搭建好
  | 'game_settlement_ready'  // 游戏结算票根生成好
  | 'ta_world_browser'       // Ta 的浏览器记录（购买后一次性生成）
  | 'ta_world_shopping';     // Ta 的购物清单（购买后一次性生成）

export type DropStatus =
  | 'pending'    // 正在生成（最小化后显示进度）
  | 'ready'      // 已就绪，首页条带红点
  | 'previewed'  // 用户已打开迷你预览卡
  | 'consumed'   // 已跳转到目标页消费
  | 'expired';   // 过期

export interface Drop {
  drop_id: string;
  source_module: DropSource;
  record_id: string;
  created_at: number;
  status: DropStatus;
  progress: number;
  teaser_copy: string;
  cover_thumb: string;
  target_view: View;
  target_params?: Record<string, unknown>;
  expires_at: number;
  cost_tokens?: number;
  entitlement_type?: 'one_shot' | 'session' | '24h_pass';
  favorited?: boolean;        // 收藏状态（羁绊档案筛选用）
  archived_at?: number;       // 进入羁绊档案的时间戳
  snapshot_summary?: {        // ta_moment_snapshot 专用：给 HomeView 激活卡刷新文字
    mood: string;             // 当前心情
    location: string;         // 当前地点
    activity: string;         // 当前活动
  };
}

// ========== ArchiveEntry（羁绊档案统一归档条目） ==========
// 本期和 Drop 1:1，独立出来是为了让 Tab / 收藏 / 过滤逻辑更清晰
export interface ArchiveEntry {
  entry_id: string;
  source_module: DropSource;
  record_id: string;
  tab: 'date' | 'ta_moment' | 'ta_world' | 'game';  // 四个羁绊档案 Tab
  title: string;
  subtitle?: string;
  cover_thumb: string;
  created_at: number;
  favorited: boolean;
  clue_sent: boolean;         // 该条是否已经"带去聊天"过（一次性消费限制）
  source_drop_id?: string;
  tracking_session_id?: string; // 仅 ta_moment 用：同一次购买的所有快照共享此 ID，用于档案分组渲染
}

// ========== 羁绊档案 Tab 映射 ==========
export const ARCHIVE_TAB_OF_SOURCE: Record<DropSource, ArchiveEntry['tab']> = {
  ta_moment_first: 'ta_moment',
  ta_moment_snapshot: 'ta_moment',
  date_ready: 'date',
  game_scene_ready: 'game',
  game_settlement_ready: 'game',
  ta_world_browser: 'ta_world',
  ta_world_shopping: 'ta_world',
};

// ========== 线索 Clue（兜底抽屉） ==========
export interface Clue {
  id: string;
  source_module: DropSource;  // 溯源
  source_label: string;       // 显示徽章文字
  record_id: string;
  text: string;               // teaser 文案
  trigger_id: string;         // 主聊天插入 hidden context 的幂等 ID
  created_at: number;
  consumed: boolean;          // 一次性标记
}

// ========== 主聊天 Trigger 载荷（统一回聊契约） ==========
export interface ChatTrigger {
  source_module: DropSource;
  record_id: string;
  event_time: string;          // ISO8601
  discovered_fact: string;     // 隐藏的 UP context，告诉 LLM 用户刚看到了什么
  user_intent: string;         // 用户追问意图
  visible_seed: string;        // 发送到主聊天的用户可见文本
}

// ========== GenerationLoadingView 的可配置项 ==========
// 运营/产品可以通过后台修改所有文案，无需发版
export interface LoadingConfig {
  title: string;
  subtitle: string;
  texts: string[];             // 轮播文案（2.5s 一条）
  exit_toast: string;          // 点击 × 最小化后的 toast
  exit_hint: string;           // × 按钮旁边的小字提示（防误操作）
  bottom_hint: string;         // 底部小字
  stay_reward_hint: string;    // 守到底的暗示文案（鼓励用户留下等）
  theme: 'ta_moment' | 'date' | 'game_scene' | 'game_settlement' | 'ta_world';
  estimated_ms: number;        // 预计生成耗时
  exit_behavior: 'to_drop' | 'to_home_silent'; // × 点击后行为：进新事件 / 静默回首页（仅 game_settlement 用后者）
}

// ========== Ta 的世界 · 购买弹窗配置（价格可配置） ==========
export interface TaWorldPurchaseConfig {
  theme_key: 'browser' | 'shopping';
  title: string;
  subtitle: string;
  cta_text: string;              // 按钮文案
  price: number;                 // 造梦豆价格
  currency_name: string;         // 币种名称（统一：造梦豆）
  cancel_text: string;           // 次级按钮文案
}

export const TA_WORLD_PURCHASE_CONFIGS: Record<'browser' | 'shopping', TaWorldPurchaseConfig> = {
  browser: {
    theme_key: 'browser',
    title: `偷看${CHARACTER_NAME}的浏览器记录`,
    subtitle: '他以为删了就没人知道…',
    cta_text: '立即查看',
    price: 15,
    currency_name: '造梦豆',
    cancel_text: '再想想',
  },
  shopping: {
    theme_key: 'shopping',
    title: `偷翻${CHARACTER_NAME}的购物清单`,
    subtitle: '他嘴上说没买什么，购物车不这么想',
    cta_text: '立即查看',
    price: 10,
    currency_name: '造梦豆',
    cancel_text: '再想想',
  },
};

// ========== "上新" 主题配置（运营可控） ==========
// key = Ta 的世界的主题 id；value = { untilTimestamp, reason }
// 产品/运营通过后台推这个配置，前端只负责读 → 显示/隐藏"上新"角标
export interface UpNewBadgeConfig {
  theme_id: string;            // 对应 DropSource 里的 ta_world_* 或未来新增主题
  until: number;               // 角标失效时间戳（ms）
  label: string;               // 徽章文字，默认"上新"
}

// 本期硬编码，生产化走后台配置接口
// 规则：只有"最近上架"的那一张带徽章；被新主题顶替时，旧的 until 前端自动过期移除
export const UP_NEW_BADGES: UpNewBadgeConfig[] = [
  {
    theme_id: 'ta_world_browser',
    until: Date.now() + 7 * 24 * 3600 * 1000, // 7 天
    label: '上新',
  },
];

// ========== Teaser 文案池（随机抽取） ==========
// Ta 的世界两个主题因为内容结构化（要渲染 HTML），不能从字段里 pick
// 所以只能用模板化通用文案，每次从池里随机
export const DROP_TEASER_POOLS: Record<DropSource, string[]> = {
  ta_moment_first: [
    `${C}的此刻已经连接成功，第一张私密快照已到`,
    `同频建立完成，他的第一帧已经为你保留`,
    `${C}的状态信标已上线，去看看他现在在做什么`,
  ],
  ta_moment_snapshot: [
    `系统从${C}身边拿到一张新的快照`,
    `又一次捕捉到了他的此刻`,
    `${C}不经意的一瞬，已经被悄悄留了下来`,
    `他刚才好像出现在一个你没想到的地方`,
  ],
  date_ready: [
    `${C}已经在约定的地点等你了…`,
    `场景搭建完毕，他正朝你这边望过来`,
    `今天的约会剧本已经写好，他在门口等你`,
    `路灯已经亮了，他说他已经到了`,
  ],
  game_scene_ready: [
    `${C}把骰子递了过来`,
    `游戏桌已经摆好，他在对面坐下了`,
    `他挑了挑眉，好像已经准备好和你玩一局`,
    `他把卡片洗好了，等你入座`,
  ],
  game_settlement_ready: [
    `你们赢得了一张新的羁绊票根`,
    `今天的这一局，他想把它收藏起来`,
    `一张专属你们的卡片已经生成好了`,
    `${C}把今天的故事写在了一张票根上`,
  ],
  ta_world_browser: [
    `原来他最近在偷偷搜这些东西`,
    `他的浏览器里藏了一些你没见过的关键词`,
    `你发现了他不会告诉你的一些搜索记录`,
    `深夜里他一个人点开的那些页面，被你看到了`,
    `他好像在为什么事情做功课，而你就是答案`,
  ],
  ta_world_shopping: [
    `原来他的购物车里竟然是这些东西`,
    `他悄悄加入购物车的那些东西，里面好像有你`,
    `他最近在犹豫一件礼物，你一眼就能看出是给谁的`,
    `他的购物清单更新了，每一项都耐人寻味`,
    `你发现他买的那些东西，好像都是你随口提过的`,
  ],
};

// ========== GenerationLoadingView 的 6 套配置 ==========
// 所有文案都是运营可配置字段，不允许在组件内硬编码
// 角色名统一用 CHARACTER_NAME 变量（C 别名），不允许写死
export const LOADING_CONFIGS: Record<JobType, LoadingConfig> = {
  ta_moment_purchase: {
    title: `正在与${C}建立连接`,
    subtitle: '开启 12h 深度追踪通道',
    texts: [
      '正在同步频段…',
      '通道即将建立完成…',
      '等一下就好…',
      '马上就能看到了…',
    ],
    exit_toast: '已放进后台，准备好了会在「新事件」里通知你',
    exit_hint: '放后台',
    bottom_hint: '留在这里，第一时间看到结果',
    stay_reward_hint: '留下来可以直接看到结果',
    theme: 'ta_moment',
    estimated_ms: 8000,
    exit_behavior: 'to_drop',
  },
  date: {
    title: `${C}收到了你的邀请`,
    subtitle: '他正在准备中…',
    texts: [
      '他好像很期待…',
      '正在出发的路上…',
      '快到了…',
      '他在等你…',
    ],
    exit_toast: '已放进后台，准备好了会在「新事件」里通知你',
    exit_hint: '放后台',
    bottom_hint: '留在这里，马上就能见到他',
    stay_reward_hint: '留下来可以直接见到他',
    theme: 'date',
    estimated_ms: 9000,
    exit_behavior: 'to_drop',
  },
  game_scene: {
    title: `${C}在准备游戏`,
    subtitle: '只属于你们两个人的一局',
    texts: [
      '他在布置场景…',
      '准备得差不多了…',
      '他好像在等你…',
      '马上就好…',
    ],
    exit_toast: '已放进后台，准备好了会在「新事件」里通知你',
    exit_hint: '放后台',
    bottom_hint: '留在这里，马上就能入座',
    stay_reward_hint: '留下来可以直接入座',
    theme: 'game_scene',
    estimated_ms: 7000,
    exit_behavior: 'to_drop',
  },
  game_settlement: {
    title: `${C}在回忆刚才的那一局`,
    subtitle: '他想把今天写进你们的羁绊里',
    texts: [
      '他在整理刚才的片段…',
      '挑了一句印象最深的话…',
      '正在生成你们的票根…',
      '快好了…',
    ],
    exit_toast: '这张羁绊票根已经悄悄收进你的档案里了',
    exit_hint: '不等了',
    bottom_hint: '多等一会，就能亲手收到这张票根',
    stay_reward_hint: '留下来可以亲手收到票根',
    theme: 'game_settlement',
    estimated_ms: 8000,
    exit_behavior: 'to_home_silent',
  },
  ta_world_browser: {
    title: `正在打开${C}的浏览器`,
    subtitle: '他不知道你在看…',
    texts: [
      '正在加载内容…',
      '发现了一些有趣的东西…',
      '快好了…',
      '马上就能看到了…',
    ],
    exit_toast: '已放进后台，准备好了会在「新事件」里通知你',
    exit_hint: '先不看了',
    bottom_hint: '留在这里，马上就能看到',
    stay_reward_hint: '留下来第一时间看到',
    theme: 'ta_world',
    estimated_ms: 6000,
    exit_behavior: 'to_drop',
  },
  ta_world_shopping: {
    title: `正在翻开${C}的购物车`,
    subtitle: '好像有你猜不到的东西…',
    texts: [
      '正在加载清单…',
      '他好像藏了不少秘密…',
      '快好了…',
      '马上就能看到了…',
    ],
    exit_toast: '已放进后台，准备好了会在「新事件」里通知你',
    exit_hint: '先不看了',
    bottom_hint: '留在这里，马上就能看到',
    stay_reward_hint: '留下来第一时间看到',
    theme: 'ta_world',
    estimated_ms: 5000,
    exit_behavior: 'to_drop',
  },
};

// ========== 小工具：从池里随机 ==========
export function pickTeaser(source: DropSource): string {
  const pool = DROP_TEASER_POOLS[source];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

// ========== Drop source → Clue 显示标签映射 ==========
export const SOURCE_LABEL: Record<DropSource, string> = {
  ta_moment_first: '深度追踪',
  ta_moment_snapshot: '深度追踪',
  date_ready: '共度片刻',
  game_scene_ready: '小游戏',
  game_settlement_ready: '羁绊票根',
  ta_world_browser: 'Ta 的浏览器',
  ta_world_shopping: 'Ta 的购物清单',
};
