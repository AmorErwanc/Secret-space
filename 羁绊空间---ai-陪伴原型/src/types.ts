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
  | 'game_settlement';     // 小游戏 → 生成结算票根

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
  | 'ta_moment_snapshot'     // 每 3h 自动掉落快照
  | 'date_ready'             // 约会剧情生成好
  | 'game_scene_ready'       // 游戏场景搭建好
  | 'game_settlement_ready'  // 游戏结算票根生成好
  | 'ta_world_browser'       // Ta 的浏览器记录 日更
  | 'ta_world_shopping';     // Ta 的购物清单 日更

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
}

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
export interface LoadingConfig {
  title: string;
  subtitle: string;
  texts: string[];            // 轮播文案（2.5s 一条）
  exit_toast: string;         // 点击 × 后的 toast 文案（可配置）
  bottom_hint: string;        // 底部小字（可配置）
  theme: 'ta_moment' | 'date' | 'game_scene' | 'game_settlement';
  estimated_ms: number;       // 预计生成耗时（prototype 用 setTimeout 模拟）
}

// ========== Teaser 文案池（随机抽取） ==========
// Ta 的世界两个主题因为内容结构化（要渲染 HTML），不能从字段里 pick
// 所以只能用模板化通用文案，每次从池里随机
export const DROP_TEASER_POOLS: Record<DropSource, string[]> = {
  ta_moment_first: [
    '陆沉的此刻已经连接成功，第一张私密快照已到',
    '同频建立完成，他的第一帧已经为你保留',
    '陆沉的状态信标已上线，去看看他现在在做什么',
  ],
  ta_moment_snapshot: [
    '系统从陆沉身边拿到一张新的快照',
    '又一次捕捉到了他的此刻',
    '陆沉不经意的一瞬，已经被悄悄留了下来',
    '他刚才好像出现在一个你没想到的地方',
  ],
  date_ready: [
    '陆沉已经在约定的地点等你了…',
    '场景搭建完毕，他正朝你这边望过来',
    '今天的约会剧本已经写好，他在门口等你',
    '路灯已经亮了，他说他已经到了',
  ],
  game_scene_ready: [
    '陆沉把骰子递了过来',
    '游戏桌已经摆好，他在对面坐下了',
    '他挑了挑眉，好像已经准备好和你玩一局',
    '他把卡片洗好了，等你入座',
  ],
  game_settlement_ready: [
    '你们赢得了一张新的羁绊票根',
    '今天的这一局，他想把它收藏起来',
    '一张专属你们的卡片已经生成好了',
    '陆沉把今天的故事写在了一张票根上',
  ],
  ta_world_browser: [
    '原来他最近在偷偷搜这些东西',
    '他的浏览器里藏了一些你没见过的关键词',
    '你发现了他不会告诉你的一些搜索记录',
    '深夜里他一个人点开的那些页面，被你看到了',
    '他好像在为什么事情做功课，而你就是答案',
  ],
  ta_world_shopping: [
    '原来他的购物车里竟然是这些东西',
    '他悄悄加入购物车的那些东西，里面好像有你',
    '他最近在犹豫一件礼物，你一眼就能看出是给谁的',
    '他的购物清单更新了，每一项都耐人寻味',
    '你发现他买的那些东西，好像都是你随口提过的',
  ],
};

// ========== GenerationLoadingView 的 4 套配置 ==========
export const LOADING_CONFIGS: Record<JobType, LoadingConfig> = {
  ta_moment_purchase: {
    title: '正在与陆沉的当前频段同步',
    subtitle: '建立 24h 深度共鸣通道中',
    texts: [
      '读取陆沉最近的动作轨迹…',
      '捕捉他此刻的心率和情绪…',
      '正在生成第一张私密快照…',
      '同频即将建立完成…',
    ],
    exit_toast: '等陆沉的状态同步好了，我会在「新事件」里叫你',
    bottom_hint: '可以先去做别的，好了会叫你',
    theme: 'ta_moment',
    estimated_ms: 8000,
  },
  date: {
    title: '陆沉收到了你的邀请',
    subtitle: '他正在认真准备今天的约会',
    texts: [
      '陆沉收到了你的邀请…',
      '他似乎很开心，正在挑选出门的衣服…',
      '正在驱车前往约定的地点…',
      '他已经到了，正在路灯下等你…',
    ],
    exit_toast: '等他到了约定的地点，我会在「新事件」里叫你',
    bottom_hint: '可以先回去做别的，他会等你',
    theme: 'date',
    estimated_ms: 9000,
  },
  game_scene: {
    title: '陆沉在布置游戏桌',
    subtitle: '只属于你们两个人的一局',
    texts: [
      '陆沉拿出了那个熟悉的骰子盒…',
      '他挑了一张舒服的椅子坐下…',
      '他把卡片洗了洗，放在桌子中央…',
      '他抬起头，好像在等你入座…',
    ],
    exit_toast: '场景布置好了，我会在「新事件」里叫你',
    bottom_hint: '先去别处走走，坐下之前他会让你期待一会',
    theme: 'game_scene',
    estimated_ms: 7000,
  },
  game_settlement: {
    title: '陆沉在回忆你们刚才的那一局',
    subtitle: '他想把今天写进你们的羁绊里',
    texts: [
      '他在翻看你们今天抽到的那些卡片…',
      '他挑了一句最上头的话，想刻在票根上…',
      '他在选一张最像今天氛围的照片…',
      '他盖上了那枚只有你们知道的印章…',
    ],
    exit_toast: '羁绊票根写好了，我会在「新事件」里叫你',
    bottom_hint: '先歇一会，他想认真一点',
    theme: 'game_settlement',
    estimated_ms: 8000,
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
