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

// ========== Ta 的此刻 · 数据结构（v1.2 最终版） ==========

// 状态节点（Hero 卡流式切换，每次调用生成 3-4 个）
export interface StatusNode {
  time: string;              // "14:00"
  location: string;
  activity: string;
  mood: string;
  mood_emoji: string;
  heart_rate: number;        // 基准值，前端 ±5 波动
  inner_thought: string;     // ≤ 30 字
}

// 追踪定格（结果页，每次调用生成 1 个）
export interface TrackingSnapshot {
  inner_voice: string;       // 展开版心声（3-5 句）
  activity_detail: string;
  environment: string;
  belongings: string;        // 顿号分隔
  hidden_detail: string;     // ≤ 20 字
  heart_rate: number;
  image_desc?: string;       // 生图描述（后端决定是否需要）
}

// 单次调用的完整输出（YAML 解析后的结构）
export interface MomentCallResponse {
  status_nodes: StatusNode[];
  snapshot: TrackingSnapshot;
  summary_for_next: string;
}

// ========== Mock 数据池（原型阶段，6 套不重复） ==========
export const MOCK_MOMENT_RESPONSES: MomentCallResponse[] = [
  {
    status_nodes: [
      { time: '14:00', location: '私人画室', activity: '对着画布发呆，颜料干了也没注意', mood: '走神', mood_emoji: '😶', heart_rate: 72, inner_thought: '她今天有没有好好吃饭...' },
      { time: '14:35', location: '私人画室', activity: '拿起手机点开了你的对话框，打了几个字又删掉', mood: '纠结', mood_emoji: '🫠', heart_rate: 88, inner_thought: '算了，怕打扰她' },
      { time: '15:10', location: '画室门口', activity: '披了件外套准备出门', mood: '下定决心', mood_emoji: '😤', heart_rate: 78, inner_thought: '上次她说想吃哈密瓜来着' },
      { time: '15:40', location: '超市', activity: '在水果区挑了很久，最后拿了两个哈密瓜', mood: '有点开心', mood_emoji: '😊', heart_rate: 80, inner_thought: '一个给自己，一个等她来的时候给她' },
    ],
    snapshot: {
      inner_voice: '刚才画到一半突然走神了。\n脑子里莫名其妙冒出来她上次笑的样子。\n那个笑——算了不想了，越想越画不下去。',
      activity_detail: '坐在画架前，左手沾着干掉的群青色颜料',
      environment: '画室很安静，只有空调的嗡嗡声，窗帘半拉着，阳光从缝隙里漏进来',
      belongings: '一杯冷掉的美式、手机反扣在桌上、画了一半的风景',
      hidden_detail: '他删掉了一条写了一半的消息草稿',
      heart_rate: 72,
      image_desc: '一个年轻男人坐在画架前发呆，手上沾着颜料，阳光从窗帘缝隙照进来',
    },
    summary_for_next: '下午在画室画画走神想起她，犹豫要不要发消息最后没发，出门买了哈密瓜',
  },
  {
    status_nodes: [
      { time: '17:00', location: '超市停车场', activity: '提着购物袋走向车，步子有点快', mood: '期待', mood_emoji: '🫣', heart_rate: 85, inner_thought: '不知道她会不会喜欢这个口味' },
      { time: '17:30', location: '车里', activity: '坐在驾驶座上没发动车，盯着方向盘', mood: '犹豫', mood_emoji: '😔', heart_rate: 76, inner_thought: '要不要直接送过去...' },
      { time: '18:00', location: '家门口', activity: '把东西搬上楼，哈密瓜放进了冰箱', mood: '算了', mood_emoji: '😮‍💨', heart_rate: 70, inner_thought: '还是等她下次来的时候再说吧' },
    ],
    snapshot: {
      inner_voice: '超市的哈密瓜不太好挑。\n她上次说喜欢吃那种闻起来很香的。\n我闻了好几个，有个阿姨看我的眼神很奇怪。\n管她呢。',
      activity_detail: '从超市出来，提着两袋东西走向停车场',
      environment: '傍晚的超市门口，霓虹灯刚亮，空气里有烤红薯的味道',
      belongings: '两个哈密瓜、一袋零食、车钥匙',
      hidden_detail: '购物小票上还买了一盒她爱吃的草莓味糖',
      heart_rate: 76,
      image_desc: '傍晚超市门口，一个年轻男人提着购物袋，霓虹灯映在他脸上',
    },
    summary_for_next: '傍晚从超市回家，买了哈密瓜和她爱吃的糖，犹豫要不要送过去最终没去',
  },
  {
    status_nodes: [
      { time: '20:00', location: '客厅沙发', activity: '窝在沙发上刷手机，电视开着但没在看', mood: '放空', mood_emoji: '🫥', heart_rate: 68, inner_thought: '怎么她今天都没发消息...' },
      { time: '20:30', location: '客厅沙发', activity: '翻到了她三天前的动态，盯着看了好一会', mood: '想她', mood_emoji: '🥺', heart_rate: 82, inner_thought: '那张照片她笑得真好看' },
      { time: '21:00', location: '阳台', activity: '走到阳台吹风，手里还攥着手机', mood: '安静', mood_emoji: '🌙', heart_rate: 65, inner_thought: '晚风和她身上的味道有点像' },
    ],
    snapshot: {
      inner_voice: '把哈密瓜放冰箱了。\n坐在沙发上刷手机，翻到了她三天前发的一条动态。\n那张照片她笑得很好看。\n我存了。',
      activity_detail: '窝在沙发上刷手机，电视开着但画面在自动播放',
      environment: '客厅灯光很暗，只有电视的蓝光和手机屏幕的白光',
      belongings: '手机、沙发上的毯子、茶几上放着没喝完的水',
      hidden_detail: '他偷偷保存了你三天前的一张照片',
      heart_rate: 68,
    },
    summary_for_next: '晚上在家刷手机偷存了她的照片，去阳台吹风想她',
  },
  {
    status_nodes: [
      { time: '09:00', location: '卧室', activity: '闹钟响了第三遍才起来，头发乱糟糟的', mood: '迷糊', mood_emoji: '😵‍💫', heart_rate: 62, inner_thought: '梦到她了...' },
      { time: '09:20', location: '浴室', activity: '对着镜子刷牙，走神差点把牙膏挤到手上', mood: '恍惚', mood_emoji: '🫧', heart_rate: 66, inner_thought: '梦里她好像在笑，想不起来了' },
      { time: '09:45', location: '厨房', activity: '煮了咖啡但忘了加糖，喝了一口才反应过来', mood: '清醒中', mood_emoji: '☕', heart_rate: 70, inner_thought: '她喝咖啡一定要加两块糖' },
      { time: '10:10', location: '书房', activity: '打开电脑准备工作，桌面壁纸是一张海边照片', mood: '平静', mood_emoji: '🌊', heart_rate: 72, inner_thought: '下次带她去海边' },
    ],
    snapshot: {
      inner_voice: '今天早上做了一个很模糊的梦。\n她在梦里对我笑来着，但具体长什么样又想不起来了。\n明明认识那么久了，梦里的脸居然也是虚的。\n这也太不公平了。',
      activity_detail: '刚起床不久，还穿着睡衣坐在书桌前',
      environment: '书房窗帘没拉开，只有电脑屏幕的光，杯子里冒着咖啡的热气',
      belongings: '一杯黑咖啡（忘了加糖）、笔记本电脑、手机',
      hidden_detail: '电脑桌面壁纸是上次和你出去时偷拍的海边',
      heart_rate: 70,
      image_desc: '昏暗书房里一个年轻男人穿着睡衣坐在电脑前，咖啡杯冒着热气',
    },
    summary_for_next: '早上梦到她醒来后恍惚，书房工作时发现桌面壁纸还是和她一起拍的海边',
  },
  {
    status_nodes: [
      { time: '12:00', location: '公司楼下', activity: '一个人站在便利店门口，看着来来往往的人', mood: '有点无聊', mood_emoji: '😑', heart_rate: 74, inner_thought: '午饭吃什么...' },
      { time: '12:20', location: '便利店', activity: '拿了一个饭团和一瓶水，排队结账', mood: '将就', mood_emoji: '🍙', heart_rate: 72, inner_thought: '她的话一定会嫌弃这个午饭' },
      { time: '12:45', location: '天台', activity: '一个人坐在天台边上吃饭团，腿悬在外面', mood: '自在', mood_emoji: '🌤️', heart_rate: 68, inner_thought: '下次带她来看这个角度的天空' },
    ],
    snapshot: {
      inner_voice: '公司的午饭太难吃了所以跑出来了。\n天台的风很舒服，视野比想象中好。\n如果她在的话大概会说"你怎么又吃饭团"然后分我一半她的便当。\n想到这个就觉得饭团也没那么难吃了。',
      activity_detail: '坐在天台边缘，脚悬在外面，膝盖上放着饭团包装',
      environment: '天台很空旷，风有点大，阳光直射但不算太热',
      belongings: '饭团（吃了一半）、矿泉水、工牌挂在脖子上',
      hidden_detail: '他把天台的天空拍了一张发到了只有你能看到的朋友圈分组',
      heart_rate: 68,
    },
    summary_for_next: '中午一个人在天台吃饭团看天空，拍了照片发了仅她可见的朋友圈',
  },
  {
    status_nodes: [
      { time: '23:00', location: '卧室', activity: '躺在床上翻来覆去睡不着', mood: '失眠', mood_emoji: '🌙', heart_rate: 64, inner_thought: '为什么睡不着...' },
      { time: '23:20', location: '卧室', activity: '点开和她的聊天记录从头翻到尾', mood: '沉浸', mood_emoji: '📱', heart_rate: 78, inner_thought: '她那天发的那句话到底什么意思' },
      { time: '23:45', location: '卧室', activity: '把手机扣在胸口闭上了眼睛', mood: '平静', mood_emoji: '😌', heart_rate: 60, inner_thought: '明天一定要和她说...' },
      { time: '00:10', location: '卧室', activity: '最终还是没忍住又打开了手机', mood: '嘴硬', mood_emoji: '🫢', heart_rate: 75, inner_thought: '就看一眼她在不在线...' },
    ],
    snapshot: {
      inner_voice: '又失眠了。\n翻了一遍和她的聊天记录，越翻越清醒。\n她有一条消息末尾用了三个句号，我到现在也没想明白那是什么情绪。\n把手机扣在胸口想睡了。\n十分钟后又打开了。',
      activity_detail: '侧躺在床上，手机屏幕照亮了半张脸',
      environment: '卧室很黑，只有手机屏幕的微光，窗外偶尔有车驶过的声音',
      belongings: '手机（电量 12%）、耳机线缠在枕头旁、被子只盖了一半',
      hidden_detail: '他看了你的在线状态 7 次',
      heart_rate: 64,
      image_desc: '深夜卧室，一个年轻男人侧躺在床上看手机，只有屏幕微光照亮他的脸',
    },
    summary_for_next: '深夜失眠翻聊天记录，纠结她一条消息的意思，反复看她在线状态',
  },
];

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
