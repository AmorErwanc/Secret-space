/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 羁绊空间 · Ta 的隐秘角落（重构版）
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  Heart,
  MessageCircle,
  Plus,
  Lock,
  Camera,
  Gamepad2,
  Send,
  Sparkles,
  BookOpen,
  Settings,
  History,
  Clock,
  Zap,
  Bookmark,
  ArrowLeft,
  X,
  Gift,
  Cloud,
  MapPin,
  Briefcase,
  Activity,
  Globe,
  ShoppingBag,
  Eye,
  Download,
  Volume2,
  Search,
  Star,
  Cat,
  SlidersHorizontal,
} from 'lucide-react';
import {
  View,
  Job,
  JobType,
  Drop,
  DropSource,
  Clue,
  ChatTrigger,
  ArchiveEntry,
  ARCHIVE_TAB_OF_SOURCE,
  UP_NEW_BADGES,
  LOADING_CONFIGS,
  SOURCE_LABEL,
  CHARACTER_NAME,
  TA_WORLD_PURCHASE_CONFIGS,
  StatusNode,
  TrackingSnapshot,
  MomentCallResponse,
  MOCK_MOMENT_RESPONSES,
  pickTeaser,
  genId,
} from './types';

// 共度片刻对话条目类型（提升到模块顶层，App 和 DateResultView 共用）
type TimelineItem =
  | { type: 'narration'; text: string }
  | { type: 'dialogue_ta'; text: string }
  | { type: 'dialogue_user'; text: string };

// ============================================================
// 主组件
// ============================================================
export default function App() {
  // -------- 路由 / 状态 --------
  const [currentView, setCurrentView] = useState<View>('opening');
  const [previousView, setPreviousView] = useState<View | null>(null);
  // 返回：优先回 previousView（从档案跳来的回档案），否则回首页
  function goBack() {
    const target = previousView || 'home';
    setPreviousView(null);
    setCurrentView(target);
  }
  const [, setOpeningDone] = useState(false);

  const [taMomentState, setTaMomentState] = useState<'unpaid' | 'active' | 'ended'>('unpaid');

  // 新手引导步骤（提升到 App 层以控制 NewDropBar z-index）
  const [homeGuideStep, setHomeGuideStep] = useState<number | null>(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('secret_space_guide_done')) return null;
    return 0;
  });
  useEffect(() => {
    if (homeGuideStep === null && typeof window !== 'undefined') {
      localStorage.setItem('secret_space_guide_done', '1');
    }
  }, [homeGuideStep]);

  // 异步作业池 / 事件池 / 线索 / 羁绊档案
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [clues, setClues] = useState<Clue[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  // 保持 ref 和 state 同步
  useEffect(() => { activeJobIdRef.current = activeJobId; }, [activeJobId]);
  // 预埋 demo 数据，首次进入档案即有内容
  const [archiveEntries, setArchiveEntries] = useState<ArchiveEntry[]>(() => {
    const demoSessionId = 'demo_session_001';
    const now = Date.now();
    const h = 3600 * 1000;
    return [
      // 共度片刻 × 2
      {
        entry_id: 'demo_date_1', source_module: 'date_ready' as DropSource, record_id: 'demo_rec_d1',
        tab: 'date' as const, title: `和${CHARACTER_NAME}的海边之约 · 落日黄昏`, subtitle: '路灯已经亮了，他说他已经到了',
        cover_thumb: '', created_at: now - 2 * 24 * h, favorited: true, clue_sent: false,
      },
      {
        entry_id: 'demo_date_2', source_module: 'date_ready' as DropSource, record_id: 'demo_rec_d2',
        tab: 'date' as const, title: `和${CHARACTER_NAME}的咖啡店之约 · 微雨午后`, subtitle: '场景搭建完毕，他正朝你这边望过来',
        cover_thumb: '', created_at: now - 5 * 24 * h, favorited: false, clue_sent: false,
      },
      // Ta 的此刻 × 3（一组完整追踪）
      {
        entry_id: 'demo_tm_1', source_module: 'ta_moment_snapshot' as DropSource, record_id: 'demo_rec_tm1',
        tab: 'ta_moment' as const, title: `${CHARACTER_NAME} · 天台`, subtitle: '有点想你 · 对着天空发呆',
        cover_thumb: '', created_at: now - 3 * 24 * h + 6 * h, favorited: false, clue_sent: false,
        tracking_session_id: demoSessionId,
      },
      {
        entry_id: 'demo_tm_2', source_module: 'ta_moment_snapshot' as DropSource, record_id: 'demo_rec_tm2',
        tab: 'ta_moment' as const, title: `${CHARACTER_NAME} · 私人画室`, subtitle: '专注 · 翻着你之前发给他的链接',
        cover_thumb: '', created_at: now - 3 * 24 * h + 3 * h, favorited: false, clue_sent: false,
        tracking_session_id: demoSessionId,
      },
      {
        entry_id: 'demo_tm_3', source_module: 'ta_moment_first' as DropSource, record_id: 'demo_rec_tm3',
        tab: 'ta_moment' as const, title: `${CHARACTER_NAME} · 阳台`, subtitle: '沉默 · 在看窗外的雨',
        cover_thumb: '', created_at: now - 3 * 24 * h, favorited: false, clue_sent: false,
        tracking_session_id: demoSessionId,
      },
      // Ta 的世界 × 2
      {
        entry_id: 'demo_tw_1', source_module: 'ta_world_browser' as DropSource, record_id: 'demo_rec_tw1',
        tab: 'ta_world' as const, title: `${CHARACTER_NAME}的浏览器记录`, subtitle: '他的浏览器里藏了一些你没见过的关键词',
        cover_thumb: '', created_at: now - 1 * 24 * h, favorited: false, clue_sent: false,
      },
      {
        entry_id: 'demo_tw_2', source_module: 'ta_world_shopping' as DropSource, record_id: 'demo_rec_tw2',
        tab: 'ta_world' as const, title: `${CHARACTER_NAME}的购物清单`, subtitle: '他悄悄加入购物车的那些东西，里面好像有你',
        cover_thumb: '', created_at: now - 4 * 24 * h, favorited: false, clue_sent: true,
      },
      // 小游戏 × 1
      {
        entry_id: 'demo_game_1', source_module: 'game_settlement_ready' as DropSource, record_id: 'demo_rec_g1',
        tab: 'game' as const, title: '你们的羁绊票根', subtitle: '今天的这一局，他想把它收藏起来',
        cover_thumb: '', created_at: now - 6 * 24 * h, favorited: true, clue_sent: false,
      },
    ];
  });
  // Ta 的此刻 · v1.2 最终版：状态流 + 追踪定格
  const [currentTrackingSessionId, setCurrentTrackingSessionId] = useState<string | null>(null);
  const [snapshotCount, setSnapshotCount] = useState(0);
  // 当前状态卡（用户主动刷新，每次一个）
  const [currentStatus, setCurrentStatus] = useState<StatusNode | null>(null);
  const [statusRefreshCount, setStatusRefreshCount] = useState(0); // 已用刷新次数（上限5）
  const [lastRefreshTime, setLastRefreshTime] = useState(0); // 上次刷新时间戳（冷却5分钟）
  const [isRefreshing, setIsRefreshing] = useState(false); // 刷新中loading
  const [trackingSnapshots, setTrackingSnapshots] = useState<TrackingSnapshot[]>([]);
  // mock 数据池使用索引（避免重复）
  const mockIndexRef = useRef(0);

  // 浮层
  const [showPurchaseSheet, setShowPurchaseSheet] = useState(false);
  const [showDateSheet, setShowDateSheet] = useState(false);
  const [showGameSheet, setShowGameSheet] = useState(false);
  const [showTrackingResult, setShowTrackingResult] = useState<number | false>(false); // false = 关闭，number = 查看第几个追踪定格（当前 session）
  // 从档案查看历史追踪记录时，用独立的 snapshot 数据（不依赖当前 session 的 trackingSnapshots）
  const [archiveViewingSnapshot, setArchiveViewingSnapshot] = useState<{ snapshot: TrackingSnapshot; entry: ArchiveEntry } | null>(null);
  const [showDropsPanel, setShowDropsPanel] = useState(false);
  const [showCluesDrawer, setShowCluesDrawer] = useState(false);
  // v1.2: Ta 的世界购买弹窗
  const [showTaWorldSheet, setShowTaWorldSheet] = useState<'browser' | 'shopping' | null>(null);

  // 约会选项（v1.1 双向邀请：ta_led = 由 Ta 主导 / user_led = 我来决定）
  const [dateOption, setDateOption] = useState<'ta_led' | 'user_led'>('ta_led');
  const [selectedPlace, setSelectedPlace] = useState('海边散步');
  const [selectedWeather, setSelectedWeather] = useState('落日黄昏');
  const [selectedAtmosphere, setSelectedAtmosphere] = useState('心跳加速');
  const [selectedScene, setSelectedScene] = useState('初次约会');
  // v1.1 自定义输入：和预设互斥，非空则覆盖预设
  const [customPlace, setCustomPlace] = useState('');
  const [customWeather, setCustomWeather] = useState('');
  const [customAtmosphere, setCustomAtmosphere] = useState('');
  const [customScene, setCustomScene] = useState('');
  const [isPureMode, setIsPureMode] = useState(false);
  const [isDateReadOnly, setIsDateReadOnly] = useState(false);

  // 共度片刻会话状态（提升到 App 层，中途退出不丢失）
  const [dateTimeline, setDateTimeline] = useState<TimelineItem[]>([]);
  const [dateCursor, setDateCursor] = useState(-1);
  const [datePhase, setDatePhase] = useState<'scripted' | 'free' | 'wrap_up'>('scripted');
  const [dateFreeRoundCount, setDateFreeRoundCount] = useState(0);
  // 是否有进行中的约会会话（用于首页恢复判断）
  const hasActiveDateSession = dateTimeline.length > 0 && datePhase !== 'wrap_up';

  // 游戏
  const [gameRound, setGameRound] = useState(1);
  const [gameState, setGameState] = useState<'rolling' | 'dealing' | 'answering' | 'reacting'>('rolling');
  const [taDice, setTaDice] = useState(6);
  const [myDice, setMyDice] = useState(2);
  const [currentQuestion, setCurrentQuestion] = useState('你最近一次哭是因为什么？');
  const [activeSpeaker, setActiveSpeaker] = useState<'ta' | 'me' | null>(null);
  const [currentDialogue, setCurrentDialogue] = useState('');
  const [cardPosition, setCardPosition] = useState<'center' | 'top' | 'bottom'>('center');
  const [userAnswer, setUserAnswer] = useState('');
  const [isDiceSpinning, setIsDiceSpinning] = useState(false);
  const [gameWinner, setGameWinner] = useState<'ta' | 'me' | null>(null);
  const [showEmojiFeedback, setShowEmojiFeedback] = useState(false);
  // 是否有进行中的游戏会话
  const [gameSessionActive, setGameSessionActive] = useState(false);

  // toast
  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: '' });
  const showToast = (message: string) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 2500);
  };

  // ============================================================
  // Job 启动 / Drop 产出 / 档案沉淀
  // ------------------------------------------------------------
  // 核心规则（见 reply-03.md 第 2 节）：
  //  - 用户【守在 loading 页】 → Job ready → 直接跳目标页 + Drop 立即 consumed
  //  - 用户【点 × 最小化】 → Job 后台继续跑 → ready → 按 exit_behavior：
  //      · to_drop       → 落新事件 NewDropBar，等用户点击
  //      · to_home_silent→ 静默回首页，不通知新事件（game_settlement 专用）
  //  - 不管哪条路径，资产都会沉淀进羁绊档案
  // ============================================================
  function startJob(jobType: JobType, input?: Record<string, unknown>) {
    const jobId = genId('job');
    const job: Job = {
      job_id: jobId,
      job_type: jobType,
      status: 'generating',
      progress: 0,
      created_at: Date.now(),
      input_payload: input,
    };
    setJobs((prev) => [...prev, job]);
    setActiveJobId(jobId);

    const cfg = LOADING_CONFIGS[jobType];
    const tick = setInterval(() => {
      setJobs((prev) =>
        prev.map((j) =>
          j.job_id === jobId && j.status === 'generating'
            ? { ...j, progress: Math.min(0.95, j.progress + 0.04) }
            : j
        )
      );
    }, 300);

    setTimeout(() => {
      clearInterval(tick);
      const sourceMap: Record<JobType, DropSource> = {
        ta_moment_purchase: 'ta_moment_first',
        date: 'date_ready',
        game_scene: 'game_scene_ready',
        game_settlement: 'game_settlement_ready',
        ta_world_browser: 'ta_world_browser',
        ta_world_shopping: 'ta_world_shopping',
      };
      const targetMap: Record<JobType, View> = {
        ta_moment_purchase: 'moment',
        date: 'date_result',
        game_scene: 'game_truth_or_dare',
        game_settlement: 'game_settlement',
        ta_world_browser: 'ta_world_browser',
        ta_world_shopping: 'ta_world_shopping',
      };
      const source = sourceMap[jobType];
      const dropId = genId('drop');
      const recordId = genId('rec');
      const targetView = targetMap[jobType];

      // 通过 ref 读取当前 activeJobId，判断用户是否还守着 loading 页
      // 不在 state updater 内产生副作用（StrictMode 下 updater 会被 React 调用两次）
      const userWaited = activeJobIdRef.current === jobId;

      // ta_moment_purchase 特例：由 generateSnapshot 统一产生唯一一条 Drop + ArchiveEntry
      if (jobType === 'ta_moment_purchase') {
        setJobs((prev) =>
          prev.map((j) =>
            j.job_id === jobId
              ? { ...j, status: 'ready', progress: 1, ready_at: Date.now() }
              : j
          )
        );
        setTaMomentState('active');
        const sessionId = genId('session');
        setCurrentTrackingSessionId(sessionId);
        setSnapshotCount(0);
        generateSnapshot(sessionId, userWaited ? 'consumed' : 'ready');
        setActiveJobId(null);
        if (userWaited) setCurrentView(targetView);
      } else {
        // 其它 JobType：正常生成 Drop + Archive
        const dropStatus: Drop['status'] = userWaited
          ? 'consumed'
          : cfg.exit_behavior === 'to_home_silent'
            ? 'consumed'
            : 'ready';

        const drop: Drop = {
          drop_id: dropId,
          source_module: source,
          record_id: recordId,
          created_at: Date.now(),
          status: dropStatus,
          progress: 1,
          teaser_copy: pickTeaser(source),
          cover_thumb: '',
          target_view: targetView,
          expires_at: Date.now() + 24 * 3600 * 1000,
          archived_at: Date.now(),
          favorited: false,
        };
        setDrops((prev) => [drop, ...prev]);

        const archiveEntry: ArchiveEntry = {
          entry_id: genId('arch'),
          source_module: source,
          record_id: recordId,
          tab: ARCHIVE_TAB_OF_SOURCE[source],
          title: makeArchiveTitle(source, input),
          subtitle: drop.teaser_copy,
          cover_thumb: '',
          created_at: Date.now(),
          favorited: false,
          clue_sent: false,
          source_drop_id: dropId,
        };
        setArchiveEntries((prev) => [archiveEntry, ...prev]);

        setJobs((prev) =>
          prev.map((j) =>
            j.job_id === jobId
              ? { ...j, status: 'ready', progress: 1, ready_at: Date.now(), drop_id: dropId }
              : j
          )
        );

        setActiveJobId(userWaited ? null : (prev) => prev);
        if (userWaited) setCurrentView(targetView);
      }
    }, cfg.estimated_ms);

    return jobId;
  }

  function consumeDrop(dropId: string) {
    const d = drops.find((x) => x.drop_id === dropId);
    if (!d) return;
    setDrops((prev) => prev.map((x) => (x.drop_id === dropId ? { ...x, status: 'consumed' } : x)));
    setCurrentView(d.target_view);
    setShowDropsPanel(false);
  }

  function minimizeActiveJob() {
    if (!activeJobId) return;
    const job = jobs.find((j) => j.job_id === activeJobId);
    if (!job) return;
    const cfg = LOADING_CONFIGS[job.job_type];

    if (cfg.exit_behavior === 'to_home_silent') {
      // game_settlement 特例：静默回首页，Job 继续后台跑，结果沉淀档案
      showToast(cfg.exit_toast);
      setActiveJobId(null);
      setCurrentView('home');
    } else {
      // 其它：最小化到新事件
      showToast(cfg.exit_toast);
      setActiveJobId(null);
    }
  }

  // 档案标题生成器（本期简化版，用 CHARACTER_NAME 变量）
  function makeArchiveTitle(source: DropSource, input?: Record<string, unknown>): string {
    if (source === 'date_ready') {
      const place = (input?.place as string) || '某个地方';
      const weather = (input?.weather as string) || '';
      return `和${CHARACTER_NAME}的${place}之约${weather ? ' · ' + weather : ''}`;
    }
    if (source === 'ta_moment_first') return `${CHARACTER_NAME}的首张私密快照`;
    if (source === 'ta_moment_snapshot') return `${CHARACTER_NAME}的新快照`;
    if (source === 'game_scene_ready') return '一局真心话大冒险';
    if (source === 'game_settlement_ready') return '你们的羁绊票根';
    if (source === 'ta_world_browser') return `${CHARACTER_NAME}的浏览器记录`;
    if (source === 'ta_world_shopping') return `${CHARACTER_NAME}的购物清单`;
    return '新的羁绊片段';
  }

  // v1.2 最终版：生成一次快照调用（mock 从 MOCK_MOMENT_RESPONSES 池取）
  // 生产侧 = 后端 LLM 调用返回 MomentCallResponse
  function generateSnapshot(sessionId: string, statusOverride?: Drop['status']) {
    if (snapshotCount >= 3) return;
    const src: DropSource = snapshotCount === 0 ? 'ta_moment_first' : 'ta_moment_snapshot';
    const recId = genId('rec');
    const dropId = genId('drop');

    // 从 mock 池轮取（不重复）
    const mockData = MOCK_MOMENT_RESPONSES[mockIndexRef.current % MOCK_MOMENT_RESPONSES.length];
    mockIndexRef.current += 1;

    // 用 mock 数据的第一个状态节点更新当前状态卡
    if (mockData.status_nodes.length > 0) {
      setCurrentStatus(mockData.status_nodes[0]);
    }
    // 收集追踪定格
    setTrackingSnapshots((prev) => [...prev, mockData.snapshot]);

    // 用第一个状态节点的信息作为 Drop / Archive 的摘要
    const firstNode = mockData.status_nodes[0];

    const newDrop: Drop = {
      drop_id: dropId,
      source_module: src,
      record_id: recId,
      created_at: Date.now(),
      status: statusOverride || 'consumed',
      progress: 1,
      teaser_copy: pickTeaser(src),
      cover_thumb: '',
      target_view: 'moment',
      expires_at: Date.now() + 12 * 3600 * 1000,
      snapshot_summary: {
        mood: firstNode.mood,
        location: firstNode.location,
        activity: firstNode.activity,
      },
      archived_at: Date.now(),
      favorited: false,
    };
    setDrops((prev) => [newDrop, ...prev]);
    setArchiveEntries((prev) => [
      {
        entry_id: genId('arch'),
        source_module: src,
        record_id: recId,
        tab: 'ta_moment',
        title: `${CHARACTER_NAME} · ${firstNode.location}`,
        subtitle: `${firstNode.mood} · ${firstNode.activity}`,
        cover_thumb: '',
        created_at: Date.now(),
        favorited: false,
        clue_sent: false,
        source_drop_id: dropId,
        tracking_session_id: sessionId,
      },
      ...prev,
    ]);
    setSnapshotCount((n) => n + 1);
  }

  // 状态卡手动刷新（5次额度，5分钟冷却）
  function refreshStatus() {
    if (statusRefreshCount >= 5) return;
    const now = Date.now();
    if (now - lastRefreshTime < 5 * 60 * 1000) return; // 5分钟冷却
    setIsRefreshing(true);

    // 原型：从 mock 池随机取一个 StatusNode
    const allNodes = MOCK_MOMENT_RESPONSES.flatMap(r => r.status_nodes);
    const randomNode = allNodes[Math.floor(Math.random() * allNodes.length)];

    setTimeout(() => {
      setCurrentStatus(randomNode);
      setStatusRefreshCount(n => n + 1);
      setLastRefreshTime(Date.now());
      setIsRefreshing(false);
    }, 1500);
  }

  // ============================================================
  // 线索（一次性）
  // ============================================================
  function sendClueDirect(sourceModule: DropSource) {
    showToast(`已将「${SOURCE_LABEL[sourceModule]}」的线索带入主线聊天`);
  }

  function addClue(sourceModule: DropSource, text: string) {
    const clue: Clue = {
      id: genId('clue'),
      source_module: sourceModule,
      source_label: SOURCE_LABEL[sourceModule],
      record_id: genId('rec'),
      text,
      trigger_id: genId('trig'),
      created_at: Date.now(),
      consumed: false,
    };
    setClues((prev) => [clue, ...prev]);
  }

  function takeClueFromDrawer(clueId: string) {
    const c = clues.find((x) => x.id === clueId);
    if (!c) return;
    showToast(`已将「${c.source_label}」的线索带入主线聊天`);
    setClues((prev) => prev.filter((x) => x.id !== clueId));
  }

  // ============================================================
  // v1.2：自动掉落定时器已全部删除
  // - ta_moment_snapshot → 购买时推首张，MomentView 内手动刷新第 2/3 张（阶段 E3 实现）
  // - ta_world_* → 用户购买触发 startJob，不再自动掉落
  // ============================================================

  const readyDrops = useMemo(() => drops.filter((d) => d.status === 'ready'), [drops]);
  const latestReady = readyDrops[0];

  // ============================================================
  // 渲染
  // ============================================================
  return (
    <div className="h-screen w-full flex items-center justify-center font-sans overflow-hidden bg-gradient-to-br from-pink-100 via-rose-50 to-purple-100">
      <div
        id="app"
        className="max-w-[390px] w-full mx-auto h-[100dvh] sm:h-[844px] sm:my-8 sm:rounded-[40px] sm:border-[8px] sm:border-gray-900 shadow-2xl overflow-hidden relative flex flex-col bg-[#FFF9F9]"
      >
        <AnimatePresence mode="wait">
          {currentView === 'opening' && (
            <OpeningView
              key="opening"
              onDone={() => {
                setOpeningDone(true);
                setCurrentView('home');
              }}
            />
          )}

          {currentView === 'home' && (
            <HomeView
              key="home"
              taMomentState={taMomentState}
              latestMomentSummary={currentStatus ? { mood: currentStatus.mood, location: currentStatus.location, activity: currentStatus.activity } : { mood: '等待连接', location: '未知', activity: '尚未同频' }}
              guideStep={homeGuideStep}
              setGuideStep={setHomeGuideStep}
              onArchive={() => setCurrentView('archive')}
              onOpenMoment={() => setCurrentView('moment')}
              onPurchase={() => setShowPurchaseSheet(true)}
              onDate={() => {
                if (hasActiveDateSession) {
                  // 有未完成的约会 → 直接恢复
                  setCurrentView('date_result');
                } else {
                  setShowDateSheet(true);
                }
              }}
              onGame={() => {
                if (gameSessionActive) {
                  // 有未完成的对局 → 直接恢复
                  setCurrentView('game_truth_or_dare');
                } else {
                  setShowGameSheet(true);
                }
              }}
              onBrowser={() => setShowTaWorldSheet('browser')}
              onShopping={() => setShowTaWorldSheet('shopping')}
              showToast={showToast}
            />
          )}

          {currentView === 'archive' && (
            <ArchiveView
              key="archive"
              entries={archiveEntries}
              onBack={() => setCurrentView('home')}
              onFavorite={(entryId) => {
                setArchiveEntries((prev) =>
                  prev.map((e) => (e.entry_id === entryId ? { ...e, favorited: !e.favorited } : e))
                );
              }}
              onTakeToChat={(entry) => {
                if (entry.clue_sent) return;
                sendClueDirect(entry.source_module);
                setArchiveEntries((prev) =>
                  prev.map((e) => (e.entry_id === entry.entry_id ? { ...e, clue_sent: true } : e))
                );
              }}
              onViewDetail={(entry) => {
                // ta_moment 类型：直接打开追踪结果页（历史记录查看），不跳 MomentView
                if (entry.source_module === 'ta_moment_first' || entry.source_module === 'ta_moment_snapshot') {
                  // 尝试从当前 session 找对应的 TrackingSnapshot
                  const idx = archiveEntries
                    .filter((e) => e.tab === 'ta_moment' && e.tracking_session_id === entry.tracking_session_id)
                    .sort((a, b) => b.created_at - a.created_at)
                    .findIndex((e) => e.entry_id === entry.entry_id);
                  const realSnapshot = idx >= 0 ? trackingSnapshots[idx] : undefined;

                  // 有真实数据用真实的，没有（demo 数据）用 mock 池 fallback
                  const fallbackSnapshot: TrackingSnapshot = realSnapshot || {
                    inner_voice: `他好像在想什么事情。\n但你看不太清楚他的表情。\n只是从侧面看过去，嘴角好像微微弯了一下。`,
                    activity_detail: entry.subtitle?.split(' · ')[1] || '在做自己的事',
                    environment: `${entry.title.replace(`${CHARACTER_NAME} · `, '')}附近，光线有些昏暗`,
                    belongings: '手机、一杯饮料、一些你没见过的小东西',
                    hidden_detail: '他的手机屏幕上好像有你的名字',
                    heart_rate: 68 + Math.floor(Math.random() * 20),
                  };
                  setArchiveViewingSnapshot({ snapshot: fallbackSnapshot, entry });
                  return;
                }

                // 其它类型：正常跳到对应详情页
                const viewMap: Partial<Record<DropSource, View>> = {
                  date_ready: 'date_result',
                  game_scene_ready: 'game_truth_or_dare',
                  game_settlement_ready: 'game_settlement',
                  ta_world_browser: 'ta_world_browser',
                  ta_world_shopping: 'ta_world_shopping',
                };
                const target = viewMap[entry.source_module];
                if (target) {
                  setPreviousView('archive');
                  // 共度片刻从档案进入 = 回顾模式（只读，记录平铺）
                  if (entry.source_module === 'date_ready') {
                    setIsDateReadOnly(true);
                    // 档案回顾：用 mock 预设剧情 + 示例对话平铺（生产侧从 DB 读实际记录）
                    const mockScenes: TimelineItem[] = [
                      { type: 'narration', text: `${selectedWeather}的${selectedPlace}，空气里还残留着淡淡的雨后清香。` },
                      { type: 'dialogue_ta', text: '抱歉，让你久等了。路上看到一样你会喜欢的东西，就耽搁了一会儿。' },
                      { type: 'narration', text: '他递过来一个精致的小纸袋，里面散发着淡淡的哈密瓜清香。' },
                      { type: 'dialogue_ta', text: '走吧，晚风有些凉。前面那家店我定了靠窗的位置。' },
                      { type: 'dialogue_user', text: '你今天穿得好看。' },
                      { type: 'dialogue_ta', text: '说来有点不好意思，我刚才一直在想你会怎么回应这句话。' },
                    ];
                    setDateTimeline(() => mockScenes);
                    setDatePhase('wrap_up');
                    setDateCursor(mockScenes.length);
                  }
                  setCurrentView(target);
                }
              }}
              showToast={showToast}
            />
          )}

          {currentView === 'moment' && (
            <MomentView
              key="moment"
              snapshotCount={snapshotCount}
              currentStatus={currentStatus}
              statusRefreshCount={statusRefreshCount}
              isRefreshing={isRefreshing}
              onRefreshStatus={refreshStatus}
              lastRefreshTime={lastRefreshTime}
              trackingSnapshots={trackingSnapshots}
              archiveSnapshots={archiveEntries.filter(
                (e) => e.tab === 'ta_moment' && e.tracking_session_id === currentTrackingSessionId
              ).sort((a, b) => b.created_at - a.created_at)}
              onBack={goBack}
              onOpenTracking={(idx: number) => setShowTrackingResult(idx)}
              onRefreshSnapshot={() => {
                if (currentTrackingSessionId && snapshotCount < 3) {
                  generateSnapshot(currentTrackingSessionId);
                  showToast(`第 ${snapshotCount + 1} 次快照已刷新`);
                } else {
                  showToast('本轮追踪快照已全部生成（3/3）');
                }
              }}
            />
          )}

          {currentView === 'date_result' && (
            <DateResultView
              key="date_result"
              place={selectedPlace}
              weather={selectedWeather}
              atmosphere={selectedAtmosphere}
              scene={selectedScene}
              isPureMode={isPureMode}
              setIsPureMode={setIsPureMode}
              readOnly={isDateReadOnly}
              timeline={dateTimeline}
              setTimeline={setDateTimeline}
              cursor={dateCursor}
              setCursor={setDateCursor}
              phase={datePhase}
              setPhase={setDatePhase}
              freeRoundCount={dateFreeRoundCount}
              setFreeRoundCount={setDateFreeRoundCount}
              onBack={() => {
                if (!isDateReadOnly && datePhase === 'wrap_up') {
                  // 交互完成后退出 = 结束约会，清空会话 + 进档案
                  addClue('date_ready', `你和${CHARACTER_NAME}在${selectedPlace}度过了一个${selectedAtmosphere}的${selectedScene}`);
                  setDateTimeline(() => []);
                  setDateCursor(-1);
                  setDatePhase('scripted');
                  setDateFreeRoundCount(() => 0);
                }
                // 非 wrap_up 退出 = 中途离开，保留状态下次恢复
                setIsDateReadOnly(false);
                goBack();
              }}
              onTakeToChat={() => {
                sendClueDirect('date_ready');
                setIsDateReadOnly(false);
                // 带去聊天 = 完成，清空会话
                setDateTimeline(() => []);
                setDateCursor(-1);
                setDatePhase('scripted');
                setDateFreeRoundCount(() => 0);
                goBack();
              }}
              showToast={showToast}
            />
          )}

          {currentView === 'game_truth_or_dare' && (
            <GameView
              key="game_truth_or_dare"
              onBack={goBack}
              gameRound={gameRound}
              setGameRound={setGameRound}
              gameState={gameState}
              setGameState={setGameState}
              taDice={taDice}
              setTaDice={setTaDice}
              myDice={myDice}
              setMyDice={setMyDice}
              currentQuestion={currentQuestion}
              setCurrentQuestion={setCurrentQuestion}
              activeSpeaker={activeSpeaker}
              setActiveSpeaker={setActiveSpeaker}
              currentDialogue={currentDialogue}
              setCurrentDialogue={setCurrentDialogue}
              cardPosition={cardPosition}
              setCardPosition={setCardPosition}
              userAnswer={userAnswer}
              setUserAnswer={setUserAnswer}
              isDiceSpinning={isDiceSpinning}
              setIsDiceSpinning={setIsDiceSpinning}
              gameWinner={gameWinner}
              setGameWinner={setGameWinner}
              showEmojiFeedback={showEmojiFeedback}
              setShowEmojiFeedback={setShowEmojiFeedback}
              onFinish={() => startJob('game_settlement')}
              showToast={showToast}
            />
          )}

          {currentView === 'game_settlement' && (
            <GameSettlementView
              key="game_settlement"
              onTakeToChat={() => {
                sendClueDirect('game_settlement_ready');
                setGameSessionActive(false); // 对局完成
                goBack();
              }}
              onReplay={() => {
                setGameRound(1);
                setGameState('rolling');
                setGameSessionActive(true); // 新对局
                setPreviousView(null);
                setCurrentView('game_truth_or_dare');
              }}
              onBack={() => {
                addClue('game_settlement_ready', '你们赢得了一张新的羁绊票根');
                setGameSessionActive(false); // 对局完成
                goBack();
              }}
            />
          )}

          {currentView === 'ta_world_browser' && (
            <TaWorldBrowserView
              key="ta_world_browser"
              onBack={() => {
                addClue('ta_world_browser', `${CHARACTER_NAME}最近在偷偷搜一些和你相关的东西`);
                goBack();
              }}
              onTakeToChat={() => {
                sendClueDirect('ta_world_browser');
                goBack();
              }}
            />
          )}

          {currentView === 'ta_world_shopping' && (
            <TaWorldShoppingView
              key="ta_world_shopping"
              onBack={() => {
                addClue('ta_world_shopping', `${CHARACTER_NAME}悄悄往购物车里加了一些东西，好像都是给你的`);
                goBack();
              }}
              onTakeToChat={() => {
                sendClueDirect('ta_world_shopping');
                goBack();
              }}
            />
          )}
        </AnimatePresence>

        {/* ======== 全局浮层 ======== */}
        {activeJobId && (() => {
          const job = jobs.find((j) => j.job_id === activeJobId);
          if (!job) return null;
          return <GenerationLoadingView job={job} onExit={minimizeActiveJob} />;
        })()}

        <AnimatePresence>
          {showPurchaseSheet && (
            <PurchaseSheet
              onConfirm={() => {
                setShowPurchaseSheet(false);
                startJob('ta_moment_purchase');
              }}
              onClose={() => setShowPurchaseSheet(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showDateSheet && (
            <DateSheet
              dateOption={dateOption}
              setDateOption={setDateOption}
              selectedPlace={selectedPlace}
              setSelectedPlace={setSelectedPlace}
              selectedWeather={selectedWeather}
              setSelectedWeather={setSelectedWeather}
              selectedAtmosphere={selectedAtmosphere}
              setSelectedAtmosphere={setSelectedAtmosphere}
              selectedScene={selectedScene}
              setSelectedScene={setSelectedScene}
              customPlace={customPlace}
              setCustomPlace={setCustomPlace}
              customWeather={customWeather}
              setCustomWeather={setCustomWeather}
              customAtmosphere={customAtmosphere}
              setCustomAtmosphere={setCustomAtmosphere}
              customScene={customScene}
              setCustomScene={setCustomScene}
              onConfirm={() => {
                setShowDateSheet(false);
                // 新约会 → 重置会话状态
                setDateTimeline(() => []);
                setDateCursor(-1);
                setDatePhase('scripted');
                setDateFreeRoundCount(() => 0);
                if (dateOption === 'ta_led') {
                  startJob('date', { mode: 'ta_led' });
                } else {
                  startJob('date', {
                    mode: 'user_led',
                    place: customPlace || selectedPlace,
                    weather: customWeather || selectedWeather,
                    atmosphere: customAtmosphere || selectedAtmosphere,
                    scene: customScene || selectedScene,
                  });
                }
              }}
              onClose={() => setShowDateSheet(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showGameSheet && (
            <GameSheet
              onConfirm={() => {
                setShowGameSheet(false);
                setGameSessionActive(true);
                setGameRound(1);
                setGameState('rolling');
                setActiveSpeaker(null);
                setCurrentDialogue('');
                setGameWinner(null);
                startJob('game_scene');
              }}
              onClose={() => setShowGameSheet(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showTaWorldSheet && (
            <TaWorldPurchaseSheet
              theme={showTaWorldSheet}
              onConfirm={() => {
                const jobType: JobType = showTaWorldSheet === 'browser' ? 'ta_world_browser' : 'ta_world_shopping';
                setShowTaWorldSheet(null);
                startJob(jobType);
              }}
              onClose={() => setShowTaWorldSheet(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showTrackingResult !== false && trackingSnapshots[showTrackingResult] && (
            <TrackingResultOverlay
              snapshot={trackingSnapshots[showTrackingResult]}
              snapshotIndex={showTrackingResult}
              archiveSnap={archiveEntries.filter(
                (e) => e.tab === 'ta_moment' && e.tracking_session_id === currentTrackingSessionId
              )[showTrackingResult]}
              onClose={() => setShowTrackingResult(false)}
              onTakeToChat={() => {
                setShowTrackingResult(false);
                sendClueDirect('ta_moment_snapshot');
              }}
            />
          )}
        </AnimatePresence>

        {/* 从羁绊档案查看历史追踪记录（直接打开结果页，不跳 MomentView） */}
        <AnimatePresence>
          {archiveViewingSnapshot && (
            <TrackingResultOverlay
              snapshot={archiveViewingSnapshot.snapshot}
              snapshotIndex={0}
              archiveSnap={archiveViewingSnapshot.entry}
              onClose={() => setArchiveViewingSnapshot(null)}
              onTakeToChat={() => {
                const entry = archiveViewingSnapshot.entry;
                if (!entry.clue_sent) {
                  sendClueDirect(entry.source_module);
                  setArchiveEntries((prev) =>
                    prev.map((e) => (e.entry_id === entry.entry_id ? { ...e, clue_sent: true } : e))
                  );
                }
                setArchiveViewingSnapshot(null);
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showDropsPanel && (
            <DropsPanel
              drops={readyDrops}
              onConsume={consumeDrop}
              onClose={() => setShowDropsPanel(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCluesDrawer && (
            <CluesDrawer
              clues={clues}
              onTake={takeClueFromDrawer}
              onClose={() => setShowCluesDrawer(false)}
            />
          )}
        </AnimatePresence>

        {currentView === 'home' && (
          <NewDropBar
            latestReady={latestReady}
            readyCount={readyDrops.length}
            clueCount={clues.length}
            onExpand={() => setShowDropsPanel(true)}
            onOpenClues={() => setShowCluesDrawer(true)}
            zOverride={homeGuideStep !== null && homeGuideStep !== 4 ? 'z-[10]' : homeGuideStep === 4 ? 'z-[160]' : undefined}
          />
        )}

        <AnimatePresence>
          {toast.show && <Toast message={toast.message} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ============================================================
// OpeningView — 韩系奶油梦核 + 日式信纸翻页
// ============================================================
function OpeningView({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState<0 | 1>(0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-rose-50 via-pink-50 to-purple-50 font-serif"
    >
      {/* 背景装饰 */}
      <div className="absolute top-10 left-10 w-40 h-40 bg-pink-200/30 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-10 w-48 h-48 bg-purple-200/30 rounded-full blur-3xl" />

      <AnimatePresence mode="wait">
        {page === 0 ? (
          <motion.div
            key="p0"
            initial={{ opacity: 0, y: 20, rotate: -2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: -40, rotate: 3 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            onClick={() => setPage(1)}
            className="relative w-72 min-h-[360px] bg-[#FFFDF9] rounded-sm shadow-2xl shadow-rose-200/50 px-8 py-12 flex flex-col items-center justify-center cursor-pointer border border-rose-100/60"
          >
            <div className="absolute top-3 left-3 right-3 bottom-3 border border-rose-100/40 pointer-events-none" />
            <p className="text-2xl text-rose-900 italic text-center leading-relaxed tracking-wide">
              致，即将推门的你——
            </p>
            <div className="w-12 h-[1px] bg-rose-200 my-6" />
            <p className="text-xs text-rose-700/70 text-center leading-loose tracking-wider">
              这里是 Ta 的隐秘角落，
              <br />
              他还不知道你能看见。
            </p>
            <motion.p
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute bottom-4 text-[10px] text-rose-400 tracking-widest"
            >
              轻触继续
            </motion.p>
          </motion.div>
        ) : (
          <motion.div
            key="p1"
            initial={{ opacity: 0, y: 40, rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="relative w-72 min-h-[360px] bg-[#FFFDF9] rounded-sm shadow-2xl shadow-rose-200/50 px-8 py-12 flex flex-col items-center justify-center border border-rose-100/60"
          >
            <div className="absolute top-3 left-3 right-3 bottom-3 border border-rose-100/40 pointer-events-none" />

            {/* 信封手绘 */}
            <motion.svg
              width="100"
              height="70"
              viewBox="0 0 100 70"
              className="mb-6"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <rect x="5" y="10" width="90" height="55" rx="2" stroke="#e4a5b0" strokeWidth="1.2" fill="none" />
              <path d="M5 14 L50 42 L95 14" stroke="#e4a5b0" strokeWidth="1.2" fill="none" />
              <circle cx="50" cy="42" r="3" fill="#f3b5c0" opacity="0.4" />
            </motion.svg>

            <p className="text-sm text-rose-800/80 italic text-center leading-loose mb-8">
              门的另一边，
              <br />
              是他没对任何人讲过的日常。
            </p>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onDone}
              className="px-8 py-3 bg-gradient-to-r from-rose-300 to-pink-300 text-white text-xs font-bold rounded-full shadow-lg shadow-rose-200/60 tracking-widest"
            >
              轻触推门
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="absolute bottom-6 text-[9px] text-rose-400/60 tracking-widest">© 羁绊空间</p>
    </motion.div>
  );
}

// ============================================================
// HomeView
// ============================================================
interface HomeViewProps {
  taMomentState: 'unpaid' | 'active' | 'ended';
  latestMomentSummary: { mood: string; location: string; activity: string };
  guideStep: number | null;
  setGuideStep: (step: number | null) => void;
  onArchive: () => void;
  onOpenMoment: () => void;
  onPurchase: () => void;
  onDate: () => void;
  onGame: () => void;
  onBrowser: () => void;
  onShopping: () => void;
  showToast: (msg: string) => void;
}

// 「上新」运营配置命中判断（本期硬编码 UP_NEW_BADGES，生产走后台配置）
function getUpNewBadge(themeId: string): string | null {
  const now = Date.now();
  const hit = UP_NEW_BADGES.find((b) => b.theme_id === themeId && b.until > now);
  return hit ? hit.label : null;
}

function HomeView({
  taMomentState,
  latestMomentSummary,
  guideStep,
  setGuideStep,
  onArchive,
  onOpenMoment,
  onPurchase,
  onDate,
  onGame,
  onBrowser,
  onShopping,
  showToast,
}: HomeViewProps) {
  const browserUpNew = getUpNewBadge('ta_world_browser');
  const shoppingUpNew = getUpNewBadge('ta_world_shopping');
  const [showWorkSwitcher, setShowWorkSwitcher] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col overflow-hidden relative"
    >
      {/* 全屏氛围背景图（可爱风格，无人像） */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1487530811176-3780de880c2d?q=80&w=1200&auto=format&fit=crop"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 backdrop-blur-2xl bg-white/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-rose-100/30 via-transparent to-pink-50/50" />
      </div>

      {/* 作品切换面板 */}
      <AnimatePresence>
        {showWorkSwitcher && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[200] bg-black/40 flex items-end"
            onClick={() => setShowWorkSwitcher(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white/95 backdrop-blur-2xl rounded-t-3xl p-6 pb-8 max-h-[60%] overflow-y-auto no-scrollbar"
            >
              <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4" />
              <h3 className="text-sm font-bold text-slate-800 mb-4">切换作品</h3>
              <div className="space-y-2.5">
                {[
                  { id: 'work_1', name: '他用谎言爱了我三年', character: CHARACTER_NAME, active: true, lastAccess: '刚刚' },
                  { id: 'work_2', name: '深海水族馆的秘密', character: '季寒洲', active: false, lastAccess: '3 天前' },
                  { id: 'work_3', name: '隔壁班的转校生', character: '林也', active: false, lastAccess: '1 周前' },
                ].map((work) => (
                  <div
                    key={work.id}
                    onClick={() => {
                      setShowWorkSwitcher(false);
                      if (!work.active) showToast(`已切换到「${work.name}」`);
                    }}
                    className={`flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer active:scale-[0.98] ${
                      work.active
                        ? 'bg-rose-50 border-rose-200 shadow-sm'
                        : 'bg-white border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                      work.active ? 'bg-rose-100' : 'bg-slate-100'
                    }`}>
                      📖
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-slate-800 truncate">{work.character} · {work.name}</p>
                        {work.active && (
                          <span className="text-[8px] bg-rose-400 text-white px-1.5 py-0.5 rounded-full shrink-0">当前</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">上次访问：{work.lastAccess}</p>
                    </div>
                    <ChevronLeft size={14} className="text-slate-300 rotate-180 shrink-0" />
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 新手引导遮罩 */}
      <AnimatePresence>
        {guideStep !== null && (
          <>
            {/* 暗色背景遮罩（z-150，在高亮元素下面） */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[150] bg-black/60 pointer-events-none"
            />
            {/* 说明卡片（z-170，在最上面，可点击） */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`absolute inset-0 z-[170] flex flex-col items-center px-6 pointer-events-none ${
                guideStep !== null && guideStep <= 1 ? 'justify-end pb-16' :
                guideStep === 2 ? 'justify-start pt-40' :
                guideStep === 3 ? 'justify-center' :
                'justify-start pt-40'
              }`}
            >
              <motion.div
                key={guideStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white/95 backdrop-blur-xl rounded-2xl p-5 w-full max-w-sm shadow-2xl pointer-events-auto"
                onClick={() => setGuideStep(guideStep < 4 ? guideStep + 1 : null)}
              >
                <p className="text-[10px] text-rose-400 font-bold mb-1">
                  {guideStep + 1} / 5
                </p>
                <p className="text-sm text-slate-800 font-bold mb-2">
                  {[
                    'Ta 的此刻',
                    '共度片刻 & 真心话大冒险',
                    'Ta 的世界',
                    '羁绊档案 & 切换作品',
                    '新事件 & 待回聊线索',
                  ][guideStep]}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {[
                    '开启 12h 深度追踪，实时窥探 Ta 的状态、心情和内心独白',
                    '和 Ta 创造只属于你们的约会或对局，每一次都是独一无二的',
                    '偷看 Ta 不想让你知道的秘密——搜索记录、购物车里藏着什么',
                    '羁绊档案保存了你和 Ta 在秘密空间中的所有回忆，切换作品可以查看不同故事的秘密空间中的回忆',
                    '生成的内容会在这里通知你，没来得及带去聊天的线索也在这里等你',
                  ][guideStep]}
                </p>
                <div className="flex justify-end mt-3">
                  <button className="px-4 py-1.5 bg-gradient-to-r from-rose-400 to-pink-400 text-white text-[11px] font-bold rounded-full active:scale-95 transition-transform">
                    {guideStep < 4 ? '下一步 →' : '开始探索 →'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 顶部标题栏 */}
      <div className={`relative px-5 pt-14 pb-2 flex items-center justify-between ${guideStep === 3 ? 'z-[160]' : 'z-30'}`}>
        <ChevronLeft size={22} className="text-slate-700 cursor-pointer active:scale-90 transition-transform" />
        <div
          onClick={onArchive}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/50 backdrop-blur-md rounded-full border border-white/40 cursor-pointer active:scale-95 transition-transform"
        >
          <BookOpen size={13} className="text-slate-600" />
          <span className="text-[10px] text-slate-600 font-bold">羁绊档案</span>
        </div>
      </div>

      {/* 设计感标题区 */}
      <div className={`relative px-6 pt-2 pb-4 ${guideStep === 3 ? 'z-[160]' : 'z-30'}`}>
        <p className="text-[10px] text-rose-400/80 font-bold tracking-[0.3em] uppercase">Secret Corner</p>
        <h1 className="text-2xl font-black text-slate-800 tracking-wide mt-0.5">Ta 的隐秘角落</h1>
        {/* 作品绑定标识 */}
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={() => setShowWorkSwitcher(true)}
            className="px-3 py-1 bg-white/60 backdrop-blur-md rounded-full border border-white/50 flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <Sparkles size={11} className="text-rose-400" />
            <span className="text-[10px] text-slate-600 font-medium">{CHARACTER_NAME} · 他用谎言爱了我三年</span>
            <ChevronLeft size={10} className="text-slate-400 rotate-180" />
          </button>
        </div>
      </div>

      {/* 内容区（在毛玻璃背景上滚动） */}
      <div className="flex-1 overflow-y-auto no-scrollbar relative z-20">
        <div className="px-4 pt-2 pb-40 space-y-5">
          {/* Ta 的此刻 */}
          <div className={guideStep === 0 ? 'relative z-[160]' : ''}>
          <AnimatePresence mode="wait">
            {taMomentState === 'unpaid' ? (
              <motion.div
                key="unpaid"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={onPurchase}
                className="bg-pink-100/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-3xl p-6 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform min-h-[160px] flex flex-col justify-center"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-pink-950 flex items-center gap-2">
                      Ta 的此刻{' '}
                      <span className="text-[10px] bg-pink-400 text-white px-2 py-0.5 rounded-full">
                        12h 深度追踪
                      </span>
                    </h3>
                    <p className="text-xs text-pink-900/60 mt-2">
                      开通后可在 12 小时内查看 Ta 的状态变化...
                    </p>
                  </div>
                  <Lock size={20} className="text-pink-400" />
                </div>
              </motion.div>
            ) : taMomentState === 'active' ? (
              <motion.div
                key="active"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={onOpenMoment}
                className="bg-pink-100/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-3xl p-6 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform min-h-[160px] flex flex-col justify-between"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-xs text-pink-950 font-bold tracking-wide">
                      深度追踪中 · 同频连接
                    </span>
                  </div>
                  <Sparkles size={16} className="text-pink-400 animate-pulse" />
                </div>
                {/* 动态刷新文字：每次 ta_moment_snapshot 掉落时由父层更新 latestMomentSummary，
                    AnimatePresence 带 key 让旧文字淡出 + 新文字下滑上移，柔光脉冲放在卡片整体 box-shadow 上 */}
                <div className="space-y-1.5 relative">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${latestMomentSummary.location}-${latestMomentSummary.activity}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className="space-y-1"
                    >
                      <p className="text-base font-bold text-pink-950 leading-snug">
                        {CHARACTER_NAME} ·{' '}
                        <span className="text-pink-600 underline underline-offset-4">
                          {latestMomentSummary.location}
                        </span>
                      </p>
                      <p className="text-xs text-pink-900/70 leading-relaxed">
                        {latestMomentSummary.activity}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                  <p className="text-[10px] text-pink-900/40 pt-1">
                    心情：{latestMomentSummary.mood} · 查看当前此刻 →
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="ended"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-gray-100/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-3xl p-6 min-h-[160px] flex flex-col justify-center"
              >
                <div className="space-y-1 mb-4">
                  <h3 className="text-lg font-bold text-gray-600">Ta 的此刻 · 已结束</h3>
                  <p className="text-xs text-gray-500">本轮 12h 追踪已结束，重新链接试试？</p>
                </div>
                <button
                  onClick={onPurchase}
                  className="w-full py-3 bg-pink-400 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                >
                  <Zap size={14} />
                  重新链接
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          </div>

          {/* 共度片刻 + 小游戏 */}
          <div className={guideStep === 1 ? 'relative z-[160]' : ''}>
          <div className="flex gap-3">
            <div
              onClick={onDate}
              className="flex-1 bg-orange-50/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-2xl p-5 active:scale-95 transition-transform cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 mb-3">
                <Camera size={20} />
              </div>
              <h4 className="text-sm font-bold text-pink-950">共度片刻</h4>
              <p className="text-[10px] text-gray-500 mt-1">创造只属于你们的故事</p>
            </div>
            <div
              onClick={onGame}
              className="flex-1 bg-purple-100/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-2xl p-5 active:scale-95 transition-transform cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center text-purple-500 mb-3">
                <Gamepad2 size={20} />
              </div>
              <h4 className="text-sm font-bold text-pink-950">真心话大冒险</h4>
              <p className="text-[10px] text-gray-500 mt-1">骰子决定谁先说真话</p>
            </div>
          </div>
          </div>

          {/* Ta 的世界 */}
          <div className={guideStep === 2 ? 'relative z-[160]' : ''}>
          <div className="space-y-3">
            <div className="flex justify-between items-end px-1">
              <h3 className="text-base font-bold text-slate-800">Ta 的世界</h3>
              <span className="text-[10px] text-slate-500">Ta 不想让你看到的</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={onBrowser}
                className="bg-gradient-to-br from-[#FFF9F5]/90 to-white/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-2xl p-4 relative overflow-hidden min-h-[130px] active:scale-95 transition-transform cursor-pointer"
              >
                {browserUpNew && (
                  <div className="absolute top-0 left-0 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[9px] px-2 py-0.5 rounded-br-lg font-bold tracking-wide shadow-sm">
                    {browserUpNew}
                  </div>
                )}
                <Globe size={18} className="text-orange-400 mb-2" />
                <h4 className="text-gray-800 font-bold text-sm mb-1">Ta 的浏览器记录</h4>
                <p className="text-gray-500 text-[10px] leading-relaxed">
                  Ta 私下都在偷偷看些什么
                </p>
              </div>
              <div
                onClick={onShopping}
                className="bg-gradient-to-br from-[#FFF5F9]/90 to-white/80 backdrop-blur-2xl border border-white/50 shadow-sm rounded-2xl p-4 relative overflow-hidden min-h-[130px] active:scale-95 transition-transform cursor-pointer"
              >
                {shoppingUpNew && (
                  <div className="absolute top-0 left-0 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[9px] px-2 py-0.5 rounded-br-lg font-bold tracking-wide shadow-sm">
                    {shoppingUpNew}
                  </div>
                )}
                <ShoppingBag size={18} className="text-pink-400 mb-2" />
                <h4 className="text-gray-800 font-bold text-sm mb-1">Ta 的购物清单</h4>
                <p className="text-gray-500 text-[10px] leading-relaxed">
                  没说出口的想法都藏在购物车里
                </p>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// ArchiveView
// ============================================================
// ============================================================
// TaMomentGroupedList — Ta 的此刻档案分组渲染（v1.2）
// 按 tracking_session_id 分组，组标题只显示时间，组内倒序
// 「带去聊天」放在追踪记录（组）级别
// ============================================================
// v1.2 修正：每条追踪记录独立可点击跳结果页 + 独立带去聊天
// 保留分组视觉（虚线分隔 + 组标题），但操作粒度是每条记录
function TaMomentGroupedList({
  entries,
  onFavorite,
  onTakeToChat,
  onViewDetail,
  showToast,
}: {
  entries: ArchiveEntry[];
  onFavorite: (entryId: string) => void;
  onTakeToChat: (entry: ArchiveEntry) => void;
  onViewDetail: (entry: ArchiveEntry) => void;
  showToast: (msg: string) => void;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, ArchiveEntry[]>();
    entries.forEach((e) => {
      const key = e.tracking_session_id || e.entry_id;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    });
    const result: { sessionId: string; items: ArchiveEntry[]; sessionTime: number }[] = [];
    map.forEach((items, sessionId) => {
      items.sort((a, b) => b.created_at - a.created_at);
      result.push({ sessionId, items, sessionTime: Math.min(...items.map((i) => i.created_at)) });
    });
    result.sort((a, b) => b.sessionTime - a.sessionTime);
    return result;
  }, [entries]);

  return (
    <div className="space-y-5">
      {groups.map((group, gIdx) => (
        <div key={group.sessionId}>
          {/* 组标题 */}
          <div className="flex items-center gap-2 mb-2 px-1">
            <Activity size={12} className="text-pink-400" />
            <p className="text-[10px] text-rose-700/70 font-bold">
              {new Date(group.sessionTime).toLocaleDateString('zh-CN', {
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
              {' · '}深度追踪
            </p>
            <span className="text-[9px] text-rose-400/50">{group.items.length} 张快照</span>
          </div>

          {/* 组内每条追踪记录：独立可点击 + 独立带去聊天 */}
          <div className="bg-white/70 backdrop-blur-md border border-rose-100/50 rounded-2xl overflow-hidden shadow-sm">
            {group.items.map((entry, idx) => (
              <div key={entry.entry_id}>
                {idx > 0 && <div className="border-t border-dashed border-rose-200/60 mx-4" />}
                <div
                  onClick={() => onViewDetail(entry)}
                  className="p-3 flex gap-3 cursor-pointer active:bg-rose-50/50 transition-colors"
                >
                  <div className="w-12 h-14 rounded-lg bg-rose-50 overflow-hidden flex-shrink-0">
                    <img
                      src={`https://picsum.photos/seed/${entry.record_id}/150/180`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold text-rose-950 truncate">{entry.title}</p>
                      <button
                        onClick={(e) => { e.stopPropagation(); onFavorite(entry.entry_id); }}
                        className="w-7 h-7 flex items-center justify-center active:scale-90"
                      >
                        <Star
                          size={13}
                          className={entry.favorited ? 'text-amber-400' : 'text-rose-200'}
                          fill={entry.favorited ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                    {entry.subtitle && (
                      <p className="text-[9px] text-rose-700/60 truncate">{entry.subtitle}</p>
                    )}
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[8px] text-rose-400/50">
                        {new Date(entry.created_at).toLocaleTimeString('zh-CN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {/* 每条记录独立「带去聊天」 */}
                      {entry.clue_sent ? (
                        <span className="text-[8px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                          已带去聊天
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onTakeToChat(entry);
                            showToast('已带去聊天，回到主线对话即可展开');
                          }}
                          className="px-2 py-0.5 rounded-full text-[8px] font-bold bg-gradient-to-r from-rose-400 to-pink-400 text-white active:scale-95 transition-transform flex items-center gap-0.5"
                        >
                          <Send size={8} />
                          带去聊天
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 组间分界线 */}
          {gIdx < groups.length - 1 && (
            <div className="flex items-center gap-3 mt-4 px-4">
              <div className="flex-1 border-t border-rose-200/40" />
              <span className="text-[8px] text-rose-300/60">···</span>
              <div className="flex-1 border-t border-rose-200/40" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ArchiveView — 羁绊档案（v1.1 · 4 Tab + 筛选 + 收藏 + 一次性说明）
// ============================================================
interface ArchiveViewProps {
  entries: ArchiveEntry[];
  onBack: () => void;
  onFavorite: (entryId: string) => void;
  onTakeToChat: (entry: ArchiveEntry) => void;
  onViewDetail: (entry: ArchiveEntry) => void;
  showToast: (msg: string) => void;
}

const ARCHIVE_TABS: { key: ArchiveEntry['tab']; label: string }[] = [
  { key: 'date', label: '共度片刻' },
  { key: 'ta_moment', label: 'Ta 的此刻' },
  { key: 'ta_world', label: 'Ta 的世界' },
  { key: 'game', label: '小游戏' },
];

function ArchiveView({ entries, onBack, onFavorite, onTakeToChat, onViewDetail, showToast }: ArchiveViewProps) {
  const [activeTab, setActiveTab] = useState<ArchiveEntry['tab']>('date');
  const [showFilter, setShowFilter] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'all' | '7d' | '30d'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'recent_view'>('newest');
  const [favOnly, setFavOnly] = useState(false);
  const [hasShownGuide, setHasShownGuide] = useState(false);

  // 时间筛选阈值
  const cutoffMs =
    timeFilter === '7d' ? 7 * 24 * 3600 * 1000 : timeFilter === '30d' ? 30 * 24 * 3600 * 1000 : 0;

  const filteredEntries = entries
    .filter((e) => e.tab === activeTab)
    .filter((e) => (favOnly ? e.favorited : true))
    .filter((e) => (cutoffMs > 0 ? Date.now() - e.created_at < cutoffMs : true))
    .sort((a, b) => b.created_at - a.created_at);

  // Tab 图标
  const tabIcon = (tab: ArchiveEntry['tab']) => {
    if (tab === 'date') return <Camera size={14} />;
    if (tab === 'ta_moment') return <Activity size={14} />;
    if (tab === 'ta_world') return <Globe size={14} />;
    return <Gamepad2 size={14} />;
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="flex-1 flex flex-col bg-gradient-to-b from-rose-50 to-white"
    >
      {/* Header */}
      <header className="px-4 pt-14 pb-3 flex items-center justify-between border-b border-rose-100/50">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
          >
            <ChevronLeft size={20} className="text-rose-900" />
          </button>
          <h1 className="text-lg font-bold text-rose-900">羁绊档案</h1>
        </div>
        <button
          onClick={() => setShowFilter(!showFilter)}
          className={`w-10 h-10 flex items-center justify-center rounded-full shadow-sm active:scale-90 transition-all ${
            showFilter ? 'bg-rose-400 text-white' : 'bg-white/80 text-rose-900'
          }`}
        >
          <SlidersHorizontal size={18} />
        </button>
      </header>

      {/* Tab 栏 */}
      <div className="px-4 pt-3 flex gap-2 overflow-x-auto no-scrollbar">
        {ARCHIVE_TABS.map((tab) => {
          const count = entries.filter((e) => e.tab === tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                activeTab === tab.key
                  ? 'bg-gradient-to-r from-rose-400 to-pink-400 text-white shadow-md'
                  : 'bg-white/70 text-rose-700/70 border border-rose-100'
              }`}
            >
              {tabIcon(tab.key)}
              {tab.label}
              {count > 0 && (
                <span
                  className={`ml-0.5 text-[9px] px-1.5 py-0.5 rounded-full ${
                    activeTab === tab.key ? 'bg-white/30 text-white' : 'bg-rose-100 text-rose-600'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 筛选面板（右上漏斗点击弹出） */}
      <AnimatePresence>
        {showFilter && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mx-4 mt-2"
          >
            <div className="bg-white/80 backdrop-blur-md border border-rose-100/50 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] text-rose-900/60 font-bold w-12">时间</span>
                {(['all', '7d', '30d'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setTimeFilter(v)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                      timeFilter === v
                        ? 'bg-rose-400 text-white border-rose-400'
                        : 'bg-white text-rose-700 border-rose-100'
                    }`}
                  >
                    {v === 'all' ? '全部' : v === '7d' ? '近 7 天' : '近 30 天'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] text-rose-900/60 font-bold w-12">排序</span>
                {(['newest', 'recent_view'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setSortBy(v)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                      sortBy === v
                        ? 'bg-rose-400 text-white border-rose-400'
                        : 'bg-white text-rose-700 border-rose-100'
                    }`}
                  >
                    {v === 'newest' ? '最新' : '最近查看'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-rose-900/60 font-bold w-12">收藏</span>
                <button
                  onClick={() => setFavOnly(!favOnly)}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all flex items-center gap-1 ${
                    favOnly
                      ? 'bg-amber-400 text-white border-amber-400'
                      : 'bg-white text-rose-700 border-rose-100'
                  }`}
                >
                  <Star size={10} fill={favOnly ? 'currentColor' : 'none'} />
                  仅看收藏
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 内容列表 */}
      <div className="flex-1 overflow-y-auto p-4 pt-3 no-scrollbar">
        {filteredEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center mb-4">
              <BookOpen size={24} className="text-rose-300" />
            </div>
            <p className="text-sm text-rose-900/60 font-bold mb-1">还没有属于你们的羁绊</p>
            <p className="text-[10px] text-rose-400/60">去首页开始一次约会、小游戏或 Ta 的此刻吧</p>
          </div>
        ) : activeTab === 'ta_moment' ? (
          /* ---- Ta 的此刻：按 tracking_session_id 分组 ---- */
          <TaMomentGroupedList
            entries={filteredEntries}
            onFavorite={onFavorite}
            onTakeToChat={onTakeToChat}
            onViewDetail={onViewDetail}
            showToast={showToast}
          />
        ) : (
          <div className="space-y-3">
            {filteredEntries.map((entry, idx) => (
              <motion.div
                key={entry.entry_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => onViewDetail(entry)}
                className="bg-white/70 backdrop-blur-md border border-rose-100/50 rounded-2xl p-4 shadow-sm cursor-pointer active:scale-[0.98] transition-transform"
              >
                <div className="flex gap-3">
                  {/* 缩略图占位 */}
                  <div className="w-16 h-20 rounded-xl bg-rose-50 overflow-hidden flex-shrink-0">
                    <img
                      src={`https://picsum.photos/seed/${entry.record_id}/200/260`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-rose-950 truncate">{entry.title}</p>
                        {entry.subtitle && (
                          <p className="text-[10px] text-rose-700/60 mt-0.5 truncate">{entry.subtitle}</p>
                        )}
                      </div>
                      {/* 收藏 */}
                      <button
                        onClick={() => onFavorite(entry.entry_id)}
                        className="w-8 h-8 flex items-center justify-center rounded-full active:scale-90 transition-transform"
                      >
                        <Star
                          size={16}
                          className={entry.favorited ? 'text-amber-400' : 'text-rose-200'}
                          fill={entry.favorited ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                    <p className="text-[9px] text-rose-400/60 mt-1">
                      {new Date(entry.created_at).toLocaleDateString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    {/* 带去聊天按钮 */}
                    <div className="mt-2">
                      {entry.clue_sent ? (
                        <div>
                          <button
                            disabled
                            className="px-3 py-1.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-400 cursor-not-allowed"
                          >
                            已带去聊天
                          </button>
                          <p className="text-[8px] text-gray-400 mt-1 leading-relaxed">
                            这条线索已经带去过聊天了 · 每段羁绊只能在主聊天里展开一次
                          </p>
                        </div>
                      ) : (
                        <div className="relative">
                          <button
                            onClick={() => {
                              onTakeToChat(entry);
                              showToast('已带去聊天，回到主线对话即可展开');
                            }}
                            className="px-3 py-1.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-rose-400 to-pink-400 text-white shadow-sm active:scale-95 transition-transform flex items-center gap-1"
                          >
                            <Send size={10} />
                            带去聊天
                          </button>
                          {/* 首张卡的一次性引导 tooltip */}
                          {idx === 0 && !hasShownGuide && (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="absolute left-0 top-full mt-1 bg-slate-800 text-white text-[9px] px-3 py-1.5 rounded-lg shadow-xl whitespace-nowrap z-10"
                            >
                              每条只能带去一次，挑最想和他聊的那张
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setHasShownGuide(true);
                                }}
                                className="ml-2 underline text-white/70"
                              >
                                知道了
                              </button>
                            </motion.div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ============================================================
// MomentView
// ============================================================
// 状态刷新区（含冷却倒计时）
function RefreshSection({
  statusRefreshCount,
  lastRefreshTime,
  isRefreshing,
  onRefreshStatus,
}: {
  statusRefreshCount: number;
  lastRefreshTime: number;
  isRefreshing: boolean;
  onRefreshStatus: () => void;
}) {
  const COOLDOWN_MS = 5 * 60 * 1000;
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  useEffect(() => {
    if (lastRefreshTime <= 0) return;
    const update = () => {
      const remaining = Math.max(0, COOLDOWN_MS - (Date.now() - lastRefreshTime));
      setCooldownRemaining(remaining);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [lastRefreshTime]);

  const isCooling = cooldownRemaining > 0;
  const mins = Math.floor(cooldownRemaining / 60000);
  const secs = Math.floor((cooldownRemaining % 60000) / 1000);
  const cooldownText = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="px-6 py-3 space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] text-slate-500 font-medium">
          📡 状态刷新：<span className="text-pink-500 font-bold">{statusRefreshCount} / 5</span>
        </span>
        {isCooling && !isRefreshing && statusRefreshCount < 5 && (
          <span className="text-[9px] text-rose-400 font-bold tabular-nums">
            冷却中 {cooldownText}
          </span>
        )}
      </div>
      {statusRefreshCount < 5 ? (
        <button
          onClick={onRefreshStatus}
          disabled={isRefreshing || isCooling}
          className={`w-full py-2.5 text-xs font-bold rounded-full flex items-center justify-center gap-2 transition-all ${
            isRefreshing || isCooling
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md shadow-pink-200/60 active:scale-95'
          }`}
        >
          {isRefreshing ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                <Sparkles size={14} />
              </motion.div>
              正在连接 Ta 的状态…
            </>
          ) : isCooling ? (
            <>冷却中 · {cooldownText} 后可刷新</>
          ) : (
            <>
              <Sparkles size={14} />
              刷新 Ta 的当前状态
            </>
          )}
        </button>
      ) : (
        <div className="text-center text-[10px] text-slate-400 py-1">
          状态刷新次数已用完
        </div>
      )}
    </div>
  );
}

function MomentView({
  snapshotCount,
  currentStatus,
  statusRefreshCount,
  isRefreshing,
  onRefreshStatus,
  lastRefreshTime,
  trackingSnapshots,
  archiveSnapshots,
  onBack,
  onOpenTracking,
  onRefreshSnapshot,
}: {
  snapshotCount: number;
  currentStatus: StatusNode | null;
  statusRefreshCount: number;
  isRefreshing: boolean;
  onRefreshStatus: () => void;
  lastRefreshTime: number;
  trackingSnapshots: TrackingSnapshot[];
  archiveSnapshots: ArchiveEntry[];
  onBack: () => void;
  onOpenTracking: (snapshotIdx: number) => void;
  onRefreshSnapshot: () => void;
}) {
  const node = currentStatus;

  // 心率实时波动（代码层，±5 BPM，每 1.5s 更新）
  const baseHR = node?.heart_rate || 72;
  const [displayHR, setDisplayHR] = useState(baseHR);
  useEffect(() => {
    setDisplayHR(baseHR);
    const t = setInterval(() => {
      setDisplayHR(baseHR + Math.floor(Math.random() * 11) - 5);
    }, 1500);
    return () => clearInterval(t);
  }, [baseHR]);

  // 心跳动效速率（BPM → ms/跳）
  const heartbeatDuration = displayHR > 0 ? 60000 / displayHR / 1000 : 0.8;

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="flex-1 flex flex-col bg-white overflow-hidden"
    >
      <header className="px-4 pt-14 pb-4 flex items-center justify-between border-b border-slate-50 shrink-0">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-slate-800" />
        </button>
        <h1 className="text-lg font-bold text-slate-800">Ta 的此刻</h1>
        <div className="w-10" />
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* 1. 顶部 Hero：偷窥情报面板（保持原版粉色毛玻璃风格） */}
        <div className="relative px-6 pt-6 pb-4 bg-gradient-to-b from-pink-50 to-white overflow-hidden">
          {/* 动态微气候动效（保留原版） */}
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: 100, x: Math.random() * 300, opacity: 0 }}
                animate={{
                  y: [-20, -200],
                  opacity: [0, 0.4, 0],
                  x: (Math.random() * 300) + (Math.sin(i) * 20),
                }}
                transition={{ duration: 6 + Math.random() * 4, repeat: Infinity, delay: i * 1.2 }}
                className="absolute w-3 h-3 bg-pink-200/40 rounded-full blur-[2px]"
              />
            ))}
          </div>

          <div className="relative z-10 bg-white/80 backdrop-blur-md rounded-3xl border border-pink-100 shadow-xl shadow-pink-100/50 p-5">
            {/* 顶栏：同频状态 + LIVE */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">
                  同频成功
                </span>
              </div>
              <span className="text-[9px] text-pink-500 font-bold tracking-wider bg-pink-50 px-2 py-0.5 rounded-full">
                {node?.time || ''} 捕获
              </span>
            </div>

            <AnimatePresence mode="wait">
              {node && (
                <motion.div
                  key={`node-${node?.time || 'empty'}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.5 }}
                >
                  {/* 地点 + 活动 */}
                  <div className="mb-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <MapPin size={13} className="text-pink-400" />
                      <p className="text-base font-bold text-slate-800">{node.location}</p>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{node.activity}</p>
                  </div>

                  {/* 心情 + 心率 两个小卡并排 */}
                  <div className="flex gap-2 mb-3">
                    <div className="flex-1 bg-purple-50/80 rounded-xl p-3 flex items-center gap-2">
                      <span className="text-lg">{node.mood_emoji}</span>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold uppercase">心情</p>
                        <p className="text-xs font-bold text-purple-600">{node.mood}</p>
                      </div>
                    </div>
                    <div className="flex-1 bg-pink-50/80 rounded-xl p-3 flex items-center gap-2">
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: heartbeatDuration, repeat: Infinity }}
                      >
                        <Heart size={18} className="text-pink-500 fill-pink-500" />
                      </motion.div>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold uppercase">心率</p>
                        <p className="text-xs font-bold text-pink-500">
                          {displayHR} <span className="text-[8px] font-normal">BPM</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 内心独白 */}
                  <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100/50">
                    <p className="text-[9px] text-slate-400 font-bold mb-1">💭 此刻内心</p>
                    <p className="text-xs text-purple-900 italic leading-relaxed font-medium">
                      "{node.inner_thought}"
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!node && (
              <div className="py-8 text-center">
                <p className="text-xs text-slate-400">等待同频建立…</p>
              </div>
            )}
          </div>
        </div>

        {/* 2. 状态卡刷新（含冷却倒计时） */}
        <RefreshSection
          statusRefreshCount={statusRefreshCount}
          lastRefreshTime={lastRefreshTime}
          isRefreshing={isRefreshing}
          onRefreshStatus={onRefreshStatus}
        />

        {/* 3. 追踪进度 + 手动刷新 */}
        <div className="px-6 py-4 space-y-3">
          <div className="bg-slate-50 rounded-full py-2.5 px-4 flex items-center justify-between border border-slate-100">
            <span className="text-[11px] text-slate-500 font-medium tracking-wide">
              追踪定格：<span className="text-purple-500 font-bold">{snapshotCount} / 3</span>
            </span>
            <span className="text-[10px] text-slate-400">定时掉落</span>
          </div>
          {/* 进度指示器已删除（用户要求） */}
          {snapshotCount < 3 && (
            <button
              onClick={onRefreshSnapshot}
              className="w-full py-3 bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-bold rounded-full shadow-lg shadow-pink-200/60 active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
              <Sparkles size={14} />
              模拟定时掉落（第 {snapshotCount + 1} 次）
            </button>
          )}
          {snapshotCount >= 3 && (
            <div className="text-center text-[10px] text-slate-400 py-2">
              本轮追踪快照已全部生成
            </div>
          )}
        </div>

        {/* 3. 时间线：追踪定格节点（点击跳结果页） */}
        <div className="px-6 pb-12 relative">
          <div className="absolute left-[33px] top-0 bottom-0 w-px bg-slate-200" />
          <div className="space-y-8 relative">
            {archiveSnapshots.length === 0 ? (
              <div className="flex gap-4 items-center py-4">
                <div className="relative z-10 w-4 h-4 rounded-full border-2 border-dashed border-slate-300 bg-white ml-0.5" />
                <p className="text-xs text-slate-400 font-medium">等待第一个追踪定格…</p>
              </div>
            ) : (
              archiveSnapshots.map((snap, idx) => (
                <motion.div
                  key={snap.entry_id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex gap-4 items-start"
                >
                  <div
                    className={`relative z-10 w-4 h-4 rounded-full border-4 border-white shadow-sm mt-5 ${
                      idx === 0 ? 'bg-purple-500' : 'bg-purple-400'
                    }`}
                  />
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onOpenTracking(idx)}
                    className="flex-1 bg-white rounded-2xl p-3 flex gap-3 border border-pink-300 shadow-md shadow-pink-100 cursor-pointer relative"
                  >
                    {idx === 0 && (
                      <div className="bg-red-500 w-3 h-3 rounded-full absolute -top-1 -right-1 border-2 border-white" />
                    )}
                    <div className="w-16 h-20 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
                      <img
                        src={`https://picsum.photos/seed/${snap.record_id}/200/300`}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 py-1">
                      <p className="text-[10px] text-slate-400 font-bold">
                        {new Date(snap.created_at).toLocaleTimeString('zh-CN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        追踪定格
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {CHARACTER_NAME}正在 {snap.title.replace(`${CHARACTER_NAME} · `, '')}
                      </p>
                      {snap.subtitle && (
                        <p className="text-[10px] text-slate-400 mt-0.5">{snap.subtitle}</p>
                      )}
                    </div>
                  </motion.div>
                </motion.div>
              ))
            )}

            {snapshotCount < 3 && (
              <div className="flex gap-4 items-center">
                <div className="relative z-10 w-4 h-4 rounded-full border-2 border-dashed border-slate-300 bg-white ml-0.5" />
                <p className="text-xs text-slate-400 font-medium">
                  等待第 {snapshotCount + 1} 次追踪定格…
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// DateResultView — 约会 AVG · v1.1 乙游对话体
// ------------------------------------------------------------
// 流程（对齐 PRD 3.6.2）：
//  Step 1 · 初始态 → 全屏背景图 + 顶部控件 + 首次引导「轻点屏幕继续」
//  Step 2 · 点击推进预设剧情（由后端一次性返回 {scenes: [{type, text}]} 结构，本期 mock）
//  Step 3 · 预设放完 → 底部弹出自由交互输入框
//  Step 4 · 10 轮自由交互（1 轮 = 一问一答，模型每轮只返回一次，前端可切多段气泡）
//  Step 5 · 10 轮后底部软引导条：带去聊天（免费回主聊）/ 结束约会
//
// 视觉区分（不可偏移）：
//  - 旁白：屏幕中下偏上，淡金细衬线 + 0.4 透明阴影，无头像、无边框
//  - 角色气泡：屏幕底部，玻璃拟态 + 头像 + 「{角色名}：」前缀，白字 sans-serif
// ============================================================
interface DateResultViewProps {
  place: string;
  weather: string;
  atmosphere: string;
  scene: string;
  isPureMode: boolean;
  setIsPureMode: (v: boolean) => void;
  onBack: () => void;
  onTakeToChat: () => void;
  showToast: (msg: string) => void;
  readOnly?: boolean;
  // 会话状态（提升到 App 层，中途退出不丢失）
  timeline: TimelineItem[];
  setTimeline: (fn: (prev: TimelineItem[]) => TimelineItem[]) => void;
  cursor: number;
  setCursor: (n: number) => void;
  phase: 'scripted' | 'free' | 'wrap_up';
  setPhase: (p: 'scripted' | 'free' | 'wrap_up') => void;
  freeRoundCount: number;
  setFreeRoundCount: (fn: (n: number) => number) => void;
}

function DateResultView({
  place,
  weather,
  atmosphere,
  scene,
  isPureMode,
  setIsPureMode,
  onBack,
  onTakeToChat,
  showToast,
  readOnly = false,
  timeline,
  setTimeline,
  cursor,
  setCursor,
  phase,
  setPhase,
  freeRoundCount,
  setFreeRoundCount,
}: DateResultViewProps) {
  // ----- 本期：后端一次性返回的预设剧情（mock） -----
  // 生产侧 = 后端 LLM 调用一次，返回 {scenes: TimelineItem[]}
  const scriptedScenes = useMemo<TimelineItem[]>(
    () => [
      { type: 'narration', text: `${weather}的${place}，空气里还残留着淡淡的雨后清香。路灯在水洼里碎成一片金色。` },
      { type: 'narration', text: '你远远地看见那个熟悉的身影从阴影里走出来。他今天穿了一件深灰色的风衣，领口微微竖起。' },
      { type: 'dialogue_ta', text: '抱歉，让你久等了。路上看到一样你会喜欢的东西，就耽搁了一会儿。' },
      { type: 'narration', text: '他递过来一个精致的小纸袋，里面散发着淡淡的哈密瓜清香。你抬起头，正好撞进他那双温柔得近乎溺人的眼眸里。' },
      { type: 'dialogue_ta', text: '走吧，晚风有些凉。前面那家店我定了靠窗的位置。' },
      { type: 'narration', text: '他很自然地空出靠马路的那一侧，把你护在里面。这个细节小得像没有发生过，却又确确实实被你看见了。' },
    ],
    [place, weather]
  );

  // 角色自由回复池（原型阶段 mock，生产为 LLM 每轮返回一次）
  const taReplyPool = useMemo(
    () => [
      '嗯，我在听。你继续说。',
      '说来有点不好意思，我刚才一直在想你会怎么回应这句话。',
      '你今天的眼神和平时不太一样，是因为这里吗？',
      '那就把这一秒记下来吧，下次想不起今天的时候就翻出来。',
      '别动，让我再看你一会。',
      '你先选，我都可以。',
      '其实我准备这次见面准备了很久，比你想的久。',
      '这句话我会记住很久。',
      '不用想太多，只是我，不会走的。',
      '那我们下一次，还来这里好不好。',
    ],
    []
  );

  // readOnly 时 timeline 已在 App 层预填充所有剧情
  const [userInput, setUserInput] = useState('');
  const [showGuide, setShowGuide] = useState(!readOnly && timeline.length === 0);
  const [showHistory, setShowHistory] = useState(false);

  // 首次进入：timeline 为空，第一次点击才 push 第 0 条
  function advanceScripted() {
    if (showGuide) setShowGuide(false);
    const nextCursor = cursor + 1;
    if (nextCursor < scriptedScenes.length) {
      setTimeline((prev) => [...prev, scriptedScenes[nextCursor]]);
      setCursor(nextCursor);
    } else if (nextCursor === scriptedScenes.length) {
      // 预设放完，进入自由交互
      setPhase('free');
      setCursor(nextCursor);
    }
  }

  function sendFreeMessage() {
    const trimmed = userInput.trim();
    if (!trimmed) return;
    const nextRound = freeRoundCount + 1;
    // mock：模型只返回一次，前端可切多段显示（本期直接单条）
    const taReply = taReplyPool[nextRound % taReplyPool.length];
    setTimeline((prev) => [
      ...prev,
      { type: 'dialogue_user', text: trimmed },
      { type: 'dialogue_ta', text: taReply },
    ]);
    setUserInput('');
    setFreeRoundCount(() => nextRound);
    if (nextRound >= 10) setPhase('wrap_up');
  }

  // 当前显示项（最新一条）
  const currentItem = timeline[timeline.length - 1];

  return (
    <motion.div
      key="date_result"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full flex-1 overflow-hidden bg-black"
      onClick={() => {
        // 整屏点击推进，但不能点到输入框/按钮时也推
        if (phase === 'scripted') advanceScripted();
      }}
    >
      {/* 底层背景立绘（占位，用现有代码中的 picsum seed，后期模型生成角色形象图） */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <motion.img
          src="https://picsum.photos/seed/date_scene/1080/1920"
          animate={{ scale: isPureMode ? 1.05 : 1 }}
          transition={{ duration: 1 }}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        {/* 底部深色渐变，让对话气泡可读 */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/70 pointer-events-none" />
      </div>

      {/* 顶部控件栏 */}
      {!isPureMode && (
        <div className="absolute top-0 left-0 right-0 z-40 pointer-events-none">
          <div className="flex justify-between items-start p-4 pt-6">
            {/* 左上：返回 */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onBack();
              }}
              className="pointer-events-auto w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
            >
              <ArrowLeft size={20} className="text-white" />
            </button>

            {/* 中：场景标题 · 羽毛装饰 */}
            <div className="pointer-events-none flex-1 text-center px-4">
              <p className="text-[11px] text-white/70 tracking-[0.2em]">◦ {scene} ◦</p>
              <p className="text-xs text-white/90 font-serif italic mt-0.5">
                {place} · {atmosphere}
              </p>
            </div>

            {/* 右上控件 */}
            <div className="pointer-events-auto flex gap-2">
              {/* 时钟 icon：仅正常模式显示，toggle 平铺历史 */}
              {!readOnly && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowHistory(!showHistory);
                  }}
                  className={`w-10 h-10 rounded-full backdrop-blur-md border shadow-sm flex items-center justify-center active:scale-90 transition-all ${
                    showHistory
                      ? 'bg-white/50 border-white/60'
                      : 'bg-white/20 border-white/30'
                  }`}
                >
                  <Clock size={18} className="text-white" />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPureMode(true);
                }}
                className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
              >
                <Eye size={18} className="text-white" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 内容层：showHistory/readOnly = 平铺所有记录（可滚动）；否则 = 只显示最新一条 */}
      {!isPureMode && (showHistory || readOnly) && (
        <div className="absolute inset-0 z-10 pt-24 pb-24 overflow-y-auto no-scrollbar">
          <div className="px-6 space-y-4 min-h-full flex flex-col justify-end">
            {timeline.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: readOnly ? idx * 0.05 : 0 }}
              >
                {item.type === 'narration' && (
                  <p
                    className="text-center font-serif italic text-[14px] leading-loose tracking-wide py-2"
                    style={{ color: '#F5E6B8', textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                  >
                    ✦ {item.text} ✦
                  </p>
                )}
                {item.type === 'dialogue_ta' && (
                  <div className="bg-white/15 backdrop-blur-xl border border-white/25 rounded-2xl p-3 shadow-xl max-w-[90%]">
                    <div className="flex items-center gap-2 mb-1.5">
                      <img
                        src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop"
                        className="w-6 h-6 rounded-full object-cover border border-white/40"
                        referrerPolicy="no-referrer"
                      />
                      <span className="text-[11px] font-bold text-white">{CHARACTER_NAME}</span>
                    </div>
                    <p className="text-[13px] text-white leading-relaxed">{item.text}</p>
                  </div>
                )}
                {item.type === 'dialogue_user' && (
                  <div className="flex justify-end">
                    <div className="bg-pink-400/80 backdrop-blur-xl border border-pink-300/40 rounded-2xl p-3 shadow-xl max-w-[85%]">
                      <p className="text-[13px] text-white leading-relaxed">{item.text}</p>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* 正常模式 + 非历史 = 只显示最新一条（点击推进） */}
      {!isPureMode && !showHistory && !readOnly && currentItem && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-end pb-36 px-6">
          <AnimatePresence mode="wait">
            {currentItem.type === 'narration' && (
              <motion.p
                key={`narr-${timeline.length}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.5 }}
                className="text-center font-serif italic text-[15px] leading-loose tracking-wide mb-6"
                style={{ color: '#F5E6B8', textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
              >
                ✦ {currentItem.text} ✦
              </motion.p>
            )}
            {currentItem.type === 'dialogue_ta' && (
              <motion.div
                key={`ta-${timeline.length}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4 }}
                className="bg-white/15 backdrop-blur-xl border border-white/25 rounded-2xl p-4 shadow-2xl max-w-[92%]"
              >
                <div className="flex items-center gap-2 mb-2">
                  <img
                    src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop"
                    className="w-7 h-7 rounded-full object-cover border border-white/40"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-xs font-bold text-white">{CHARACTER_NAME}</span>
                </div>
                <p className="text-sm text-white leading-relaxed">{currentItem.text}</p>
              </motion.div>
            )}
            {currentItem.type === 'dialogue_user' && (
              <motion.div
                key={`user-${timeline.length}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4 }}
                className="self-end bg-pink-400/80 backdrop-blur-xl border border-pink-300/40 rounded-2xl p-3 shadow-xl max-w-[85%]"
              >
                <p className="text-sm text-white leading-relaxed">{currentItem.text}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 初次进入引导层（一次性，仅正常模式） */}
      {showGuide && !readOnly && phase === 'scripted' && timeline.length === 0 && !isPureMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-20 pointer-events-none flex flex-col items-center justify-center"
        >
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center mb-4 shadow-2xl"
          >
            <span className="text-2xl">👆</span>
          </motion.div>
          <p className="text-white/90 text-sm tracking-widest font-serif italic drop-shadow-lg">
            轻点屏幕 · 继续
          </p>
        </motion.div>
      )}

      {/* 底部控件（自由交互输入），仅正常模式 + 非历史查看 */}
      {!isPureMode && !readOnly && !showHistory && phase === 'free' && (
        <div
          className="absolute bottom-0 left-0 right-0 z-30 px-4 pb-6 pt-4 bg-gradient-to-t from-black/70 to-transparent"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center mb-2 px-1">
            <span className="text-[10px] text-white/60 tracking-wider">
              剩余 {10 - freeRoundCount} / 10 轮
            </span>
            <Sparkles size={12} className="text-white/60" />
          </div>
          <div className="bg-white/15 backdrop-blur-xl border border-white/25 rounded-full p-1.5 pl-4 flex items-center gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendFreeMessage()}
              placeholder="对他说点什么…"
              className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40"
            />
            <button
              onClick={sendFreeMessage}
              className="w-9 h-9 rounded-full bg-gradient-to-r from-pink-400 to-rose-400 text-white flex items-center justify-center active:scale-90 transition-transform shadow-lg"
            >
              <Send size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 10 轮结束：软引导条，仅正常模式 */}
      {!isPureMode && !readOnly && phase === 'wrap_up' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 left-0 right-0 z-30 px-4 pb-6 pt-4 bg-gradient-to-t from-black/80 to-transparent"
        >
          <p className="text-white/80 text-[12px] text-center mb-3 font-serif italic">
            他似乎有点想在主聊天继续…
          </p>
          <div className="flex gap-2">
            <button
              onClick={onBack}
              className="flex-1 py-3 bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold rounded-full active:scale-95 transition-transform"
            >
              结束约会
            </button>
            <button
              onClick={onTakeToChat}
              className="flex-1 py-3 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold rounded-full shadow-lg active:scale-95 transition-transform flex items-center justify-center gap-1"
            >
              <Send size={12} />
              带去聊天（免费）
            </button>
          </div>
        </motion.div>
      )}

      {/* 纯净全景模式（保留，点屏幕恢复） */}
      {isPureMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsPureMode(false)}
          className="absolute inset-0 z-50 flex flex-col justify-between p-8"
        >
          <div />
          <div className="flex flex-col items-center gap-12">
            <div className="w-full flex justify-end">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  showToast('图片已保存至相册');
                }}
                className="px-6 py-3 bg-white/20 backdrop-blur-xl border border-white/30 rounded-full text-white text-sm font-bold flex items-center gap-2 active:scale-95 transition-transform"
              >
                <Download size={18} />
                保存图片
              </button>
            </div>
            <p className="text-white/60 text-xs tracking-widest animate-pulse text-center">
              单击屏幕任意处恢复阅读
            </p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ============================================================
// GameView — 真心话大冒险（v1.2 重写：固定题库 + 70%用户赢 + 招呼语 + 分段展现 + 心动值）
// ============================================================
const QUESTION_POOL = [
  '你最后一次偷偷想一个人是什么时候？',
  '如果明天是世界末日你会去找谁？',
  '你手机相册里存的最多的人是谁？',
  '说一件你从来没告诉过别人的事。',
  '你有没有在深夜偷偷看过谁的朋友圈？',
  '你觉得我们之间最让你心动的一个瞬间是？',
  '你最近一次哭是因为什么？',
  '如果可以读心术一次，你想读谁的？',
  '你删过对我发的消息吗？删了什么？',
  '说一个你对我撒过的谎。',
  '你有没有为一个人改变过什么习惯？',
  '你最想和我一起做但还没做过的事是什么？',
  '你会因为什么事情吃醋？',
  '你最近的搜索记录里有没有和我相关的？',
  '如果我消失一个星期你会怎么办？',
];

// 角色回复 mock 池（分段格式，用 \n 分隔，前端依次展现）
const TA_RESPONSE_POOL = [
  '这个问题啊...\n嗯...\n其实就是昨天晚上。\n别问是谁，你心里清楚。',
  '你真的要我说吗？\n好吧...\n大概是你吧。\n别得意。',
  '我不太想回答这个。\n但是...\n如果是你问的话。\n那就是你。',
  '哈，这个问题有意思。\n让我想想...\n想好了。\n但我不说，你猜。',
  '说实话有点不好意思。\n因为答案太明显了。\n你要是还猜不到的话...\n那你也太迟钝了吧。',
  '你先回答我才回答。\n开玩笑的。\n其实...\n算了不说了。',
];

// 角色对用户回答的反应 mock 池
const TA_REACTION_POOL = [
  '你居然也是？\n那我们是不是...\n在同一个时间想着彼此？',
  '原来是这样...\n感觉又了解你一点了。\n不过我更好奇的是...\n你说这话的时候是什么表情。',
  '嗯...\n谢谢你告诉我。\n这种话...\n大概只有你会对我说吧。',
  '等一下，让我消化一下。\n你说得太真了。\n我心跳有点快。',
];

const TA_GREETING_POOL = [
  '来吧，今天我可不会让你的。\n不过...输了也没关系。\n反正你想知道什么我都会告诉你。',
  '准备好了吗？\n今天的问题可能会有点刺激。\n但我不会说谎的。',
  '又来了。\n说实话每次和你玩这个...\n心跳都会比平时快一点。',
];

interface GameViewProps {
  onBack: () => void;
  gameRound: number;
  setGameRound: (n: number) => void;
  gameState: 'rolling' | 'dealing' | 'answering' | 'reacting';
  setGameState: (s: 'rolling' | 'dealing' | 'answering' | 'reacting') => void;
  taDice: number;
  setTaDice: (n: number) => void;
  myDice: number;
  setMyDice: (n: number) => void;
  currentQuestion: string;
  setCurrentQuestion: (s: string) => void;
  activeSpeaker: 'ta' | 'me' | null;
  setActiveSpeaker: (s: 'ta' | 'me' | null) => void;
  currentDialogue: string;
  setCurrentDialogue: (s: string) => void;
  cardPosition: 'center' | 'top' | 'bottom';
  setCardPosition: (p: 'center' | 'top' | 'bottom') => void;
  userAnswer: string;
  setUserAnswer: (s: string) => void;
  isDiceSpinning: boolean;
  setIsDiceSpinning: (b: boolean) => void;
  gameWinner: 'ta' | 'me' | null;
  setGameWinner: (w: 'ta' | 'me' | null) => void;
  showEmojiFeedback: boolean;
  setShowEmojiFeedback: (b: boolean) => void;
  onFinish: () => void;
  showToast: (msg: string) => void;
}

function GameView({
  onBack,
  gameRound,
  setGameRound,
  gameState,
  setGameState,
  taDice,
  setTaDice,
  myDice,
  setMyDice,
  currentQuestion,
  setCurrentQuestion,
  activeSpeaker,
  setActiveSpeaker,
  currentDialogue,
  setCurrentDialogue,
  cardPosition,
  setCardPosition,
  userAnswer,
  setUserAnswer,
  isDiceSpinning,
  setIsDiceSpinning,
  gameWinner,
  setGameWinner,
  showEmojiFeedback,
  setShowEmojiFeedback,
  onFinish,
  showToast,
}: GameViewProps) {
  // 已使用的题目索引（避免重复抽取）
  const [usedQuestions, setUsedQuestions] = useState<Set<number>>(new Set());
  // 招呼语阶段
  const [showGreeting, setShowGreeting] = useState(true);
  // 心动值（0-100）
  const [intimacy, setIntimacy] = useState(0);
  // 分段展现：当前正在逐段显示的文本段
  const [displaySegments, setDisplaySegments] = useState<string[]>([]);
  // 角色反应 emoji
  const reactionEmojis = ['😳', '🫣', '😏', '❤️', '🥺', '😤'];
  const [taReactionEmoji, setTaReactionEmoji] = useState('');
  // 是否等待角色回复中（显示 loading）
  const [isWaitingTaReply, setIsWaitingTaReply] = useState(false);
  // 谁赢了这轮（用于决定交互流程）
  const [roundWinner, setRoundWinner] = useState<'ta' | 'me' | null>(null);
  // 是否在展示抽牌动画
  const [isDrawing, setIsDrawing] = useState(false);
  // 是否显示用户输入框
  const [showUserInput, setShowUserInput] = useState(false);

  // 从题库随机抽一个未用过的题
  function drawQuestion(): string {
    const available = QUESTION_POOL.map((q, i) => ({ q, i })).filter(({ i }) => !usedQuestions.has(i));
    if (available.length === 0) return '你心里现在在想什么？';
    const pick = available[Math.floor(Math.random() * available.length)];
    setUsedQuestions((prev) => new Set(prev).add(pick.i));
    return pick.q;
  }

  // 模拟角色回复（气泡内逐段替换展现，不堆叠）
  function showTaResponse(fullResponse: string, callback?: () => void) {
    const segs = fullResponse.split('\n').filter((s) => s.trim());
    setDisplaySegments([]);
    setIsWaitingTaReply(true);
    setTaReactionEmoji(reactionEmojis[Math.floor(Math.random() * reactionEmojis.length)]);
    // 角色回答时隐藏牌组
    setCardPosition('center');

    setTimeout(() => {
      setIsWaitingTaReply(false);
      let segIdx = 0;
      function showNext() {
        if (segIdx >= segs.length) {
          if (callback) setTimeout(callback, 1500);
          return;
        }
        // 替换当前显示段（不追加）
        setDisplaySegments([segs[segIdx]]);
        setCurrentDialogue(segs[segIdx]);
        segIdx++;
        setTimeout(showNext, 1200);
      }
      showNext();
    }, 1000);
  }

  // 骰子投掷（用户 70% 赢）
  function rollDice() {
    setIsDiceSpinning(true);
    setGameState('dealing');
    setDisplaySegments([]);
    setShowUserInput(false);

    setTimeout(() => {
      setIsDiceSpinning(false);
      // 70% 用户赢：先决定谁赢，再生成合理的骰子点数
      const userWins = Math.random() < 0.7;
      let tDice: number, mDice: number;
      if (userWins) {
        mDice = Math.floor(Math.random() * 4) + 3; // 3-6
        tDice = Math.floor(Math.random() * (mDice - 1)) + 1; // 1 ~ mDice-1
      } else {
        tDice = Math.floor(Math.random() * 4) + 3;
        mDice = Math.floor(Math.random() * (tDice - 1)) + 1;
      }
      setTaDice(tDice);
      setMyDice(mDice);
      const winner = userWins ? 'me' : 'ta';
      setGameWinner(winner);
      setRoundWinner(winner);
      setShowEmojiFeedback(true);
      setIntimacy((prev) => Math.min(100, prev + 8 + Math.floor(Math.random() * 8)));

      setTimeout(() => {
        setShowEmojiFeedback(false);
        const question = drawQuestion();
        setCurrentQuestion(question);

        if (winner === 'me') {
          // 用户赢 → 展示牌组让用户抽取
          setActiveSpeaker(null);
          setCardPosition('center');
          setIsDrawing(false);
          setGameState('answering'); // 等待用户点击抽牌
        } else {
          // 角色赢 → 角色抽取动画
          setActiveSpeaker('ta');
          setCurrentDialogue('让我来抽一个...');
          setCardPosition('center');
          setIsDrawing(true);
          setTimeout(() => {
            setIsDrawing(false);
            setCardPosition('bottom'); // 问题飞向用户
            setGameState('answering');
            setActiveSpeaker('ta');
            setCurrentDialogue('回答这个吧。');
            // 显示用户输入框
            setTimeout(() => setShowUserInput(true), 800);
          }, 1500);
        }
      }, 1500);
    }, 1200);
  }

  // 用户点击抽牌（用户赢的情况）
  function userDrawCard() {
    setIsDrawing(true);
    setTimeout(() => {
      setIsDrawing(false);
      setCardPosition('top'); // 问题飞向角色
      setActiveSpeaker('ta');
      // 模拟角色回答（mock）
      const response = TA_RESPONSE_POOL[gameRound % TA_RESPONSE_POOL.length];
      showTaResponse(response, () => advanceRound());
    }, 1000);
  }

  // 用户提交回答（角色赢的情况）
  function submitUserAnswer() {
    if (!userAnswer.trim()) return;
    setActiveSpeaker('me');
    setCurrentDialogue(userAnswer);
    setShowUserInput(false);
    setUserAnswer('');

    // 模拟角色对用户回答的反应
    setTimeout(() => {
      setActiveSpeaker('ta');
      const reaction = TA_REACTION_POOL[gameRound % TA_REACTION_POOL.length];
      showTaResponse(reaction, () => advanceRound());
    }, 1200);
  }

  // 推进到下一轮
  function advanceRound() {
    if (gameRound >= 5) {
      onFinish();
    } else {
      setGameRound(gameRound + 1);
      setGameState('rolling');
      setActiveSpeaker('ta');
      setCurrentDialogue('下一轮！');
      setCardPosition('center');
      setGameWinner(null);
      setRoundWinner(null);
      setDisplaySegments([]);
    }
  }

  return (
    <motion.div
      key="game_truth_or_dare"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full flex-1 overflow-hidden flex flex-col"
    >
      {/* 梦幻背景（保留原版） */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-50/50 via-rose-50/50 to-purple-100/50 -z-10" />
      <div className="absolute top-1/4 -left-20 w-64 h-64 bg-pink-200/30 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-20 w-64 h-64 bg-purple-200/30 rounded-full blur-3xl" />

      {/* 爱心粒子（保留原版） */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute text-pink-300/20 animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${100 + Math.random() * 20}%`,
              animationDelay: `${Math.random() * 10}s`,
              fontSize: `${12 + Math.random() * 15}px`,
            }}
          >
            ❤️
          </div>
        ))}
      </div>

      {/* 顶部操作区 */}
      <header className="absolute top-0 left-0 right-0 z-50 px-6 pt-14 pb-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/40 backdrop-blur-xl border border-white/40 shadow-sm active:scale-90 transition-transform"
        >
          <ArrowLeft size={20} className="text-slate-800" />
        </button>

        <div className="px-4 py-1 bg-white/40 backdrop-blur-xl rounded-full border border-white/40 shadow-sm">
          <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase">
            Round {gameRound} / 5
          </span>
        </div>

        <div className="w-10" />
      </header>

      {/* 心动值累积条 */}
      <div className="absolute top-28 left-6 right-6 z-40">
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-rose-400 font-bold">❤️</span>
          <div className="flex-1 h-1.5 bg-white/40 rounded-full overflow-hidden backdrop-blur-sm">
            <motion.div
              animate={{ width: `${intimacy}%` }}
              transition={{ duration: 0.5 }}
              className="h-full bg-gradient-to-r from-rose-400 to-pink-400 rounded-full"
            />
          </div>
          <span className="text-[9px] text-rose-400/70 font-bold">{intimacy}%</span>
        </div>
      </div>

      {/* 游戏主舞台 */}
      <div className="flex-1 relative flex flex-col pt-32 pb-32">
        {/* 上半区 (Ta) */}
        <div className="flex-1 flex flex-col items-center justify-start pt-6 relative">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-white/60 shadow-xl overflow-hidden backdrop-blur-md">
              <img
                src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Ta 情绪反馈 */}
            <AnimatePresence>
              {showEmojiFeedback && (
                <div className={`absolute -top-12 left-1/2 -translate-x-1/2 text-4xl ${gameWinner === 'ta' ? 'animate-scale-up-bounce' : 'animate-shake-fade'}`}>
                  {gameWinner === 'ta' ? '✨' : '💦'}
                </div>
              )}
            </AnimatePresence>

            {/* Ta 反应 emoji（回复时显示） */}
            {taReactionEmoji && displaySegments.length > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-8 -right-4 text-2xl"
              >
                {taReactionEmoji}
              </motion.div>
            )}

            {/* Ta 骰子：投掷中显示旋转🎲，投掷完成显示定格点数，其它时候不渲染 */}
            <AnimatePresence>
              {(isDiceSpinning || gameWinner !== null) && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: isDiceSpinning ? [0, 360] : 0 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={isDiceSpinning ? { rotate: { duration: 0.4, repeat: Infinity, ease: 'linear' }, scale: { duration: 0.2 } } : { duration: 0.3 }}
                  className="absolute -bottom-2 -right-2 w-10 h-10 bg-white/80 backdrop-blur-xl rounded-xl shadow-lg border border-white/60 flex items-center justify-center text-2xl"
                >
                  {isDiceSpinning ? '🎲' : ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][taDice] || '⚅'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Ta 气泡（分段展现） */}
          <AnimatePresence>
            {activeSpeaker === 'ta' && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                className="absolute top-28 z-20 bg-white/50 backdrop-blur-xl shadow-xl shadow-rose-100/30 rounded-2xl p-4 max-w-[80%] border border-white/60"
              >
                {isWaitingTaReply ? (
                  <div className="flex gap-0.5 items-center px-2 py-1">
                    {[1, 2, 3].map((i) => (
                      <motion.div key={i} animate={{ height: [4, 12, 4] }} transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }} className="w-0.5 bg-rose-400 rounded-full" />
                    ))}
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={displaySegments[0] || currentDialogue}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.3 }}
                          className="text-sm text-slate-700 leading-relaxed font-medium"
                        >
                          {displaySegments[0] || currentDialogue}
                        </motion.p>
                      </AnimatePresence>
                    </div>
                    {/* 语音图标（TTS 占位） */}
                    <button className="shrink-0 w-7 h-7 rounded-full bg-rose-100 flex items-center justify-center mt-0.5">
                      <Volume2 size={12} className="text-rose-400" />
                    </button>
                  </div>
                )}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white/50 backdrop-blur-xl rotate-45 border-l border-t border-white/60" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 中轴线 (牌组/抽牌区) */}
        <div className="h-40 relative flex items-center justify-center z-30">
          <AnimatePresence>
            {gameState !== 'rolling' && !showGreeting && !(activeSpeaker === 'ta' && (isWaitingTaReply || displaySegments.length > 0)) && (
              <motion.div
                initial={{ scale: 0, opacity: 0, y: 0 }}
                animate={{
                  scale: 1, opacity: 1,
                  y: cardPosition === 'top' ? -150 : cardPosition === 'bottom' ? 150 : 0,
                  rotate: cardPosition === 'center' ? 0 : cardPosition === 'top' ? -5 : 5,
                }}
                transition={{ type: 'spring', damping: 20, stiffness: 100 }}
                onClick={() => {
                  // 用户赢且牌在中央 → 点击抽取
                  if (roundWinner === 'me' && cardPosition === 'center' && !isDrawing) {
                    userDrawCard();
                  }
                }}
                className={`w-56 h-36 bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden ${
                  roundWinner === 'me' && cardPosition === 'center' && !isDrawing ? 'cursor-pointer active:scale-95 transition-transform' : ''
                }`}
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-300 to-purple-300" />
                {isDrawing ? (
                  <div className="flex flex-col items-center gap-2">
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                      <Sparkles size={24} className="text-rose-400" />
                    </motion.div>
                    <p className="text-slate-500 text-xs">{roundWinner === 'ta' ? 'Ta 正在抽取...' : '抽取中...'}</p>
                  </div>
                ) : cardPosition === 'center' && roundWinner === 'me' ? (
                  <div className="flex flex-col items-center gap-2">
                    <Sparkles size={20} className="text-rose-300" />
                    <p className="text-slate-500 text-xs font-bold">点击抽取问题</p>
                  </div>
                ) : (
                  <>
                    <Sparkles size={16} className="text-rose-300 mb-3" />
                    <p className="text-slate-700 font-bold text-sm leading-relaxed">{currentQuestion}</p>
                  </>
                )}
                <div className="absolute bottom-3 right-4 opacity-10"><Gamepad2 size={40} /></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 下半区 (我) */}
        <div className="flex-1 flex flex-col items-center justify-end pb-10 relative">
          <AnimatePresence>
            {activeSpeaker === 'me' && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.9 }}
                className="absolute bottom-32 z-20 bg-white/50 backdrop-blur-xl shadow-xl shadow-rose-100/30 rounded-2xl p-4 max-w-[80%] border border-white/60"
              >
                <p className="text-sm text-slate-700 leading-relaxed font-medium">{currentDialogue}</p>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white/50 backdrop-blur-xl rotate-45 border-r border-b border-white/60" />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-white/60 shadow-xl overflow-hidden backdrop-blur-md">
              <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <AnimatePresence>
              {showEmojiFeedback && (
                <div className={`absolute -top-12 left-1/2 -translate-x-1/2 text-4xl ${gameWinner === 'me' ? 'animate-scale-up-bounce' : 'animate-shake-fade'}`}>
                  {gameWinner === 'me' ? '✨' : '💦'}
                </div>
              )}
            </AnimatePresence>
            {/* 用户骰子：同上逻辑 */}
            <AnimatePresence>
              {(isDiceSpinning || gameWinner !== null) && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: isDiceSpinning ? [0, -360] : 0 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={isDiceSpinning ? { rotate: { duration: 0.4, repeat: Infinity, ease: 'linear' }, scale: { duration: 0.2 } } : { duration: 0.3 }}
                  className="absolute -top-2 -left-2 w-10 h-10 bg-white/80 backdrop-blur-xl rounded-xl shadow-lg border border-white/60 flex items-center justify-center text-2xl"
                >
                  {isDiceSpinning ? '🎲' : ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][myDice] || '⚁'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 操作控制台 */}
        <div className="absolute bottom-0 left-0 w-full z-[60] p-6 bg-gradient-to-t from-white/80 via-white/40 to-transparent backdrop-blur-sm">
          <AnimatePresence mode="wait">
            {showGreeting ? (
              <motion.button
                key="start"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  // 显示招呼语 → 然后进入掷骰子
                  const greeting = TA_GREETING_POOL[Math.floor(Math.random() * TA_GREETING_POOL.length)];
                  setActiveSpeaker('ta');
                  showTaResponse(greeting, () => {
                    setShowGreeting(false);
                    setDisplaySegments([]);
                    setTaReactionEmoji('');
                  });
                }}
                className="w-full h-14 bg-[#FF69B4] text-white font-black text-lg rounded-full shadow-xl shadow-rose-200 active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                <Gamepad2 size={24} />
                开始游戏
              </motion.button>
            ) : gameState === 'rolling' ? (
              <motion.button
                key="roll"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                whileTap={{ scale: 0.95 }}
                onClick={rollDice}
                className="w-full h-14 bg-[#FF69B4] text-white font-black text-lg rounded-full shadow-xl shadow-rose-200 active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                <Zap size={24} className="fill-white" />
                摇骰子！
              </motion.button>
            ) : showUserInput ? (
              <motion.div
                key="input"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                className="flex gap-3 items-center"
              >
                <div className="flex-1 bg-white/40 backdrop-blur-xl rounded-full p-3 border border-white/60 flex items-center gap-3 shadow-sm">
                  <input
                    type="text"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && submitUserAnswer()}
                    placeholder="输入你的真心话回答..."
                    className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 px-2"
                  />
                </div>
                <button
                  onClick={submitUserAnswer}
                  className="w-12 h-12 rounded-full bg-[#FF69B4] text-white flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                >
                  <Send size={20} />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="waiting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-[10px] text-slate-400 py-4"
              >
                {roundWinner === 'me' && cardPosition === 'center' ? '点击上方牌组抽取问题' : ''}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// GameSettlementView — 羁绊票根
// ============================================================
interface GameSettlementViewProps {
  onTakeToChat: () => void;
  onReplay: () => void;
  onBack: () => void;
}

function GameSettlementView({ onTakeToChat, onReplay, onBack }: GameSettlementViewProps) {
  return (
    <motion.div
      key="game_settlement"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full flex-1 overflow-hidden flex flex-col items-center justify-center"
    >
      {/* 梦幻背景 */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-50/50 via-rose-50/50 to-purple-100/50 -z-10" />
      <div className="absolute top-1/4 -left-20 w-64 h-64 bg-pink-200/30 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-20 w-64 h-64 bg-purple-200/30 rounded-full blur-3xl" />

      {/* 左上返回 */}
      <button
        onClick={onBack}
        className="absolute top-4 left-4 z-50 w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-md border border-white/40 shadow-sm active:scale-90 transition-transform"
      >
        <ArrowLeft size={20} className="text-slate-800" />
      </button>

      {/* 实体票根卡片 */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', damping: 15 }}
        className="relative z-10"
      >
        {/* 底层叠放效果 */}
        <div className="absolute inset-0 bg-white/40 rounded-3xl rotate-3 -z-10 translate-x-2 translate-y-2 blur-[2px]" />

        {/* 主卡片 */}
        <div className="w-[320px] bg-[#FFFDF9] rounded-2xl shadow-2xl flex flex-col relative overflow-hidden paper-edge">
          {/* 侧边羁绊信息 */}
          <div className="absolute left-3 top-12 [writing-mode:vertical-lr] flex items-center gap-2">
            <span className="text-[9px] font-bold text-slate-400 tracking-[0.2em] uppercase">
              Bond Collection
            </span>
            <div className="w-[1px] h-8 bg-slate-200" />
            <span className="text-[10px] font-mono text-slate-500">04 / 03</span>
          </div>

          {/* 顶部插画区 */}
          <div className="p-4 pl-12">
            <div className="aspect-[4/3] rounded-xl overflow-hidden relative group">
              <img
                src="https://picsum.photos/seed/romantic/600/450"
                className="w-full h-full object-cover grayscale-[0.2] sepia-[0.1]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              {/* 装饰邮戳 */}
              <div className="absolute -bottom-4 -left-4 w-16 h-16 border-2 border-rose-200/40 rounded-full flex items-center justify-center rotate-12">
                <div className="w-12 h-12 border border-rose-200/30 rounded-full flex items-center justify-center">
                  <span className="text-[8px] text-rose-300 font-bold">NICE DAY</span>
                </div>
              </div>
            </div>
          </div>

          {/* 撕裂边缘模拟 */}
          <div className="px-6 flex items-center gap-1">
            <div className="flex-1 h-[1px] border-b border-dashed border-slate-200" />
            <div className="w-2 h-2 rounded-full bg-rose-50 -ml-1" />
            <div className="w-2 h-2 rounded-full bg-rose-50 -mr-1" />
            <div className="flex-1 h-[1px] border-b border-dashed border-slate-200" />
          </div>

          {/* 心动语录 */}
          <div className="px-8 py-6 text-center">
            <div className="relative inline-block">
              <span className="absolute -top-4 -left-4 text-3xl text-rose-100 font-serif">"</span>
              <p className="text-slate-700 font-serif italic text-base leading-relaxed px-2">
                原来他也会因为我没回消息而胡思乱想...
              </p>
              <span className="absolute -bottom-4 -right-4 text-3xl text-rose-100 font-serif">"</span>
            </div>
          </div>

          {/* 对话快照 */}
          <div className="mx-6 mb-6 p-4 bg-slate-50/50 rounded-xl border border-slate-100/50">
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2">
                <div className="w-4 h-4 rounded-full bg-rose-200 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-[10px] text-slate-400 mb-0.5 uppercase tracking-tighter">
                    Question
                  </p>
                  <p className="text-[11px] text-slate-600 font-medium">
                    你最近一次感到心动是什么时候？
                  </p>
                </div>
              </div>
              <div className="w-full h-[1px] bg-slate-100" />
              <div className="flex items-start gap-2">
                <div className="w-4 h-4 rounded-full bg-purple-200 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-[10px] text-slate-400 mb-0.5 uppercase tracking-tighter">
                    Answer
                  </p>
                  <p className="text-[11px] text-slate-600 font-medium italic">
                    "就在刚才，看你认真摇骰子的时候。"
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 底部条形码与邮戳 */}
          <div className="px-6 pb-8 flex items-end justify-between relative">
            <div className="flex flex-col gap-1">
              <div className="flex gap-0.5 h-6 items-end">
                {[2, 1, 3, 1, 4, 2, 1, 3, 2, 1, 4].map((h, i) => (
                  <div key={i} className="w-[1px] bg-slate-300" style={{ height: `${h * 4}px` }} />
                ))}
              </div>
              <span className="text-[8px] font-mono text-slate-400 tracking-widest">
                .1263 056 86 [0171]
              </span>
            </div>

            <div className="text-right">
              <p className="text-[14px] font-serif text-slate-300 italic">1.0 - 1.6</p>
            </div>

            {/* 情感邮戳 */}
            <motion.div
              initial={{ scale: 3, opacity: 0, rotate: -45 }}
              animate={{ scale: 1, opacity: 0.6, rotate: -20 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="absolute right-4 bottom-4 w-20 h-20 border-4 border-rose-400/40 rounded-full flex items-center justify-center pointer-events-none animate-stamp-pop"
            >
              <div className="w-16 h-16 border border-rose-400/30 rounded-full flex items-center justify-center flex-col">
                <span className="text-[10px] text-rose-500 font-black tracking-widest uppercase">
                  Collected
                </span>
                <span className="text-[8px] text-rose-400 font-bold">珍藏</span>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* 外部操作按钮 */}
      <div className="mt-12 flex flex-col gap-4 w-full px-12 z-20">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onTakeToChat}
          className="w-full h-14 bg-[#FF69B4] text-white font-bold rounded-full shadow-xl shadow-rose-200 flex items-center justify-center gap-2"
        >
          <MessageCircle size={20} />
          带去聊天
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onReplay}
          className="w-full h-14 bg-white/60 backdrop-blur-xl text-slate-600 font-bold rounded-full border border-white/60 shadow-lg flex items-center justify-center gap-2"
        >
          <Plus size={20} />
          再玩一次
        </motion.button>
      </div>
    </motion.div>
  );
}

// ============================================================
// TaWorldBrowserView — Ta 的浏览器记录
// ============================================================
interface TaWorldBrowserViewProps {
  onBack: () => void;
  onTakeToChat: () => void;
}

function TaWorldBrowserView({ onBack, onTakeToChat }: TaWorldBrowserViewProps) {
  const history = [
    { time: '02:14', title: '女生送什么礼物最走心 知乎', url: 'zhihu.com/question/...', fav: '🔍' },
    { time: '01:58', title: '市一中校门口那家奶茶店 大众点评', url: 'dianping.com/shop/...', fav: '🧋' },
    { time: '01:47', title: '第一次约会去哪里比较浪漫 小红书', url: 'xiaohongshu.com/...', fav: '💗' },
    { time: '00:32', title: '女生生日送什么花合适', url: 'baidu.com/s?wd=...', fav: '🌸' },
    { time: '23:40', title: '怎么装作不经意地关心一个人', url: 'zhihu.com/question/...', fav: '💭' },
    { time: '22:11', title: '附近哪家电影院比较安静', url: 'maoyan.com/cinemas/...', fav: '🎬' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col bg-slate-50"
    >
      <header className="px-4 pt-14 pb-3 flex items-center justify-between bg-white border-b border-slate-200">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 active:scale-90 transition-transform"
        >
          <ArrowLeft size={18} className="text-slate-700" />
        </button>
        <div className="flex-1 mx-3 bg-slate-100 rounded-full px-3 py-1.5 flex items-center gap-2">
          <Search size={12} className="text-slate-400" />
          <span className="text-[11px] text-slate-500 truncate">{CHARACTER_NAME} · Chrome · 最近浏览</span>
        </div>
        <Globe size={18} className="text-slate-500" />
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 pb-32 space-y-2">
        <p className="text-[10px] font-bold text-slate-400 tracking-widest px-1 mb-1">浏览历史</p>
        {history.map((h, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm flex items-start gap-3"
          >
            <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-lg shrink-0">
              {h.fav}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate">{h.title}</p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">{h.url}</p>
              <p className="text-[9px] text-slate-400 mt-1">
                <Clock size={9} className="inline mr-1 -mt-0.5" />
                {h.time}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="absolute bottom-0 left-0 right-0 px-4 pb-5 pt-3 bg-gradient-to-t from-white via-white/95 to-transparent">
        <button
          onClick={onTakeToChat}
          className="w-full py-3.5 bg-gradient-to-r from-orange-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-orange-200/60 active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Send size={14} />
          带去聊天
        </button>
      </div>
    </motion.div>
  );
}

// ============================================================
// TaWorldShoppingView — Ta 的购物清单
// ============================================================
interface TaWorldShoppingViewProps {
  onBack: () => void;
  onTakeToChat: () => void;
}

function TaWorldShoppingView({ onBack, onTakeToChat }: TaWorldShoppingViewProps) {
  const items = [
    { name: '梨花香味的护手霜', price: '¥128', time: '3 小时前', img: 'https://picsum.photos/seed/cart1/200' },
    { name: '奶油色绒面发圈 · 一对', price: '¥49', time: '5 小时前', img: 'https://picsum.photos/seed/cart2/200' },
    { name: '手工草莓巧克力礼盒', price: '¥238', time: '昨天', img: 'https://picsum.photos/seed/cart3/200' },
    { name: '银色锁骨链 · 刻字款', price: '¥699', time: '昨天', img: 'https://picsum.photos/seed/cart4/200' },
    { name: '粉色毛绒小熊玩偶', price: '¥159', time: '前天', img: 'https://picsum.photos/seed/cart5/200' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col bg-gradient-to-b from-pink-50 to-rose-50"
    >
      <header className="px-4 pt-14 pb-3 flex items-center justify-between">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-pink-900" />
        </button>
        <p className="text-xs font-bold text-pink-900 tracking-widest">{CHARACTER_NAME}的购物车（偷偷看看）</p>
        <ShoppingBag size={18} className="text-pink-500" />
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3 pb-32 space-y-3">
        {items.map((it, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="bg-white/80 backdrop-blur-xl rounded-2xl p-3 border border-pink-100 shadow-sm flex gap-3"
          >
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-pink-50 shrink-0">
              <img src={it.img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold text-pink-950">{it.name}</p>
                <p className="text-[10px] text-pink-400 mt-0.5">加入时间 · {it.time}</p>
              </div>
              <p className="text-sm font-bold text-rose-500">{it.price}</p>
            </div>
          </motion.div>
        ))}
        <p className="text-[10px] text-pink-400/70 text-center italic pt-2">
          "他嘴上不说，购物车却诚实得要命。"
        </p>
      </div>

      <div className="absolute bottom-0 left-0 right-0 px-4 pb-5 pt-3 bg-gradient-to-t from-white via-white/95 to-transparent">
        <button
          onClick={onTakeToChat}
          className="w-full py-3.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-pink-200/60 active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Send size={14} />
          带去聊天
        </button>
      </div>
    </motion.div>
  );
}

// ============================================================
// GenerationLoadingView — 全屏加载浮层
// ============================================================
function GenerationLoadingView({ job, onExit }: { job: Job; onExit: () => void }) {
  const cfg = LOADING_CONFIGS[job.job_type];
  const [textIdx, setTextIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setTextIdx((i) => (i + 1) % cfg.texts.length);
    }, 2500);
    return () => clearInterval(t);
  }, [cfg.texts.length]);

  const themeBg: Record<string, string> = {
    ta_moment: 'from-pink-200/95 via-purple-200/95 to-rose-200/95',
    date: 'from-orange-200/95 via-amber-100/95 to-rose-200/95',
    game_scene: 'from-indigo-200/95 via-purple-200/95 to-blue-200/95',
    game_settlement: 'from-amber-200/95 via-orange-100/95 to-yellow-100/95',
    ta_world: 'from-cyan-200/95 via-teal-100/95 to-blue-200/95',
  };

  const themeDot: Record<string, string> = {
    ta_moment: 'bg-pink-400',
    date: 'bg-orange-400',
    game_scene: 'bg-indigo-400',
    game_settlement: 'bg-amber-400',
    ta_world: 'bg-teal-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`absolute inset-0 z-[300] flex flex-col items-center justify-center bg-gradient-to-br ${themeBg[cfg.theme]} backdrop-blur-xl`}
    >
      {/* × 按钮 + 旁边小字（exit_hint）防止用户误以为点 × 就是取消 */}
      <div className="absolute top-14 right-4 flex items-center gap-2">
        <span className="text-[10px] text-slate-700/70 tracking-wide bg-white/50 backdrop-blur-sm px-2 py-1 rounded-full">
          {cfg.exit_hint}
        </span>
        <button
          onClick={onExit}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-sm active:scale-90 transition-transform"
        >
          <X size={18} className="text-slate-700" />
        </button>
      </div>

      {/* 脉冲光点 */}
      <motion.div
        animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2, repeat: Infinity }}
        className={`w-24 h-24 rounded-full ${themeDot[cfg.theme]} shadow-2xl mb-8 flex items-center justify-center`}
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        >
          <Sparkles size={36} className="text-white" />
        </motion.div>
      </motion.div>

      <h2 className="text-base font-bold text-slate-900 text-center px-8 mb-2">{cfg.title}</h2>
      <p className="text-xs text-slate-700/80 mb-10">{cfg.subtitle}</p>

      <AnimatePresence mode="wait">
        <motion.p
          key={textIdx}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="text-[13px] text-slate-800 italic px-8 text-center min-h-[20px]"
        >
          {cfg.texts[textIdx]}
        </motion.p>
      </AnimatePresence>

      {/* 进度条 */}
      <div className="w-56 h-1 bg-white/50 rounded-full overflow-hidden mt-10">
        <motion.div
          animate={{ width: `${job.progress * 100}%` }}
          className={`h-full ${themeDot[cfg.theme]}`}
        />
      </div>

      {/* 守到底奖励暗示：比 bottom_hint 更显眼的一行浮动小贴士 */}
      <motion.div
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2.4, repeat: Infinity }}
        className="mt-6 px-4 py-1.5 rounded-full bg-white/40 backdrop-blur-sm"
      >
        <p className="text-[11px] text-slate-800 font-medium tracking-wide">
          ✨ {cfg.stay_reward_hint}
        </p>
      </motion.div>

      <p className="absolute bottom-10 text-[10px] text-slate-600/70 tracking-wider px-8 text-center">
        {cfg.bottom_hint}
      </p>
    </motion.div>
  );
}

// ============================================================
// PurchaseSheet
// ============================================================
function PurchaseSheet({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[250] bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white rounded-t-3xl p-6 pb-8 shadow-2xl"
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4" />
        <div className="flex items-center gap-2 mb-2">
          <Zap size={16} className="text-pink-500" />
          <h3 className="text-base font-bold text-pink-950">开启 12h 深度追踪</h3>
        </div>
        <p className="text-xs text-pink-900/60 leading-relaxed mb-5">
          连接 Ta 的此刻频段，在接下来 12 小时内，你可以持续看到 Ta 的实时状态。
        </p>

        <div className="bg-pink-50/80 rounded-2xl p-4 mb-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center shrink-0">
              <Sparkles size={14} className="text-pink-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-pink-950">实时状态刷新 × 5 次</p>
              <p className="text-[10px] text-pink-700/60">主动刷新获取 Ta 此刻最新状态</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
              <Search size={14} className="text-purple-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-pink-950">深度追踪定格 × 3 次</p>
              <p className="text-[10px] text-pink-700/60">12h 内定时掉落，捕获 Ta 的行踪和内心独白</p>
            </div>
          </div>
        </div>

        <button
          onClick={onConfirm}
          className="w-full py-3.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-pink-200/60 active:scale-95 transition-transform flex flex-col items-center"
        >
          <span>开启深度追踪</span>
          <span className="text-[10px] text-white/80 font-normal mt-0.5">200 造梦豆</span>
        </button>
        <button
          onClick={onClose}
          className="w-full py-3 text-xs text-slate-400 mt-1"
        >
          再想想
        </button>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// DateSheet
// ============================================================
interface DateSheetProps {
  dateOption: 'ta_led' | 'user_led';
  setDateOption: (o: 'ta_led' | 'user_led') => void;
  selectedPlace: string;
  setSelectedPlace: (s: string) => void;
  selectedWeather: string;
  setSelectedWeather: (s: string) => void;
  selectedAtmosphere: string;
  setSelectedAtmosphere: (s: string) => void;
  selectedScene: string;
  setSelectedScene: (s: string) => void;
  customPlace: string;
  setCustomPlace: (s: string) => void;
  customWeather: string;
  setCustomWeather: (s: string) => void;
  customAtmosphere: string;
  setCustomAtmosphere: (s: string) => void;
  customScene: string;
  setCustomScene: (s: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

// v1.1 DateSheet · 双向邀请
// 顶部 Tab：由 Ta 主导 / 我来决定
// - 由 Ta 主导：宣传语 + CTA "交给他"，不展示参数（后端读上下文记忆生成）
// - 我来决定：4 组参数，每组「预设一行 + 自定义一行」互斥（填了自定义则预设反选）
function DateSheet({
  dateOption,
  setDateOption,
  selectedPlace,
  setSelectedPlace,
  selectedWeather,
  setSelectedWeather,
  selectedAtmosphere,
  setSelectedAtmosphere,
  selectedScene,
  setSelectedScene,
  customPlace,
  setCustomPlace,
  customWeather,
  setCustomWeather,
  customAtmosphere,
  setCustomAtmosphere,
  customScene,
  setCustomScene,
  onConfirm,
  onClose,
}: DateSheetProps) {
  const places = ['海边散步', '咖啡店', '夜市逛街', '电影院'];
  const weathers = ['落日黄昏', '微雨午后', '星空夜晚', '清晨初雪'];
  const atmospheres = ['心跳加速', '轻松惬意', '暗流涌动', '温柔缱绻'];
  const scenes = ['初次约会', '纪念日', '重逢', '秘密约会'];

  // 参数组：预设一行 + 自定义一行，互斥
  const OptionGroup = ({
    label,
    items,
    preset,
    setPreset,
    custom,
    setCustom,
    placeholder,
  }: {
    label: string;
    items: string[];
    preset: string;
    setPreset: (s: string) => void;
    custom: string;
    setCustom: (s: string) => void;
    placeholder: string;
  }) => {
    const hasCustom = custom.trim().length > 0;
    return (
      <div>
        <p className="text-[10px] font-bold text-orange-900/60 tracking-widest mb-2">{label}</p>
        {/* 第一行：预设 chips */}
        <div className="flex flex-wrap gap-2 mb-2">
          {items.map((it) => (
            <button
              key={it}
              onClick={() => {
                setPreset(it);
                setCustom(''); // 互斥：选预设 → 清空自定义
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                !hasCustom && preset === it
                  ? 'bg-orange-400 text-white border-orange-400 shadow-sm'
                  : 'bg-white text-orange-900/70 border-orange-100'
              }`}
            >
              {it}
            </button>
          ))}
        </div>
        {/* 第二行：自定义输入（互斥：输入自定义 → 清空预设选中） */}
        <input
          type="text"
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value);
            if (e.target.value.trim()) setPreset(''); // 互斥：有自定义内容 → 清空预设
          }}
          placeholder={placeholder}
          className={`w-full px-3 py-2 rounded-full text-[11px] border transition-all ${
            hasCustom
              ? 'bg-orange-50 border-orange-300 text-orange-950 font-bold placeholder:text-orange-300'
              : 'bg-white/60 border-dashed border-orange-200 text-orange-900/70 placeholder:text-orange-300'
          }`}
        />
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[250] bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-gradient-to-b from-orange-50 to-rose-50 rounded-t-3xl p-6 pb-8 max-h-[85%] overflow-y-auto no-scrollbar"
      >
        <div className="w-10 h-1 bg-orange-200 rounded-full mx-auto mb-4" />

        {/* 双向邀请 Tab */}
        <div className="flex gap-2 mb-5 bg-white/50 p-1 rounded-full">
          <button
            onClick={() => setDateOption('ta_led')}
            className={`flex-1 py-2 rounded-full text-[11px] font-bold transition-all ${
              dateOption === 'ta_led' ? 'bg-gradient-to-r from-rose-400 to-orange-400 text-white shadow-sm' : 'text-orange-700'
            }`}
          >
            由 Ta 主导
          </button>
          <button
            onClick={() => setDateOption('user_led')}
            className={`flex-1 py-2 rounded-full text-[11px] font-bold transition-all ${
              dateOption === 'user_led' ? 'bg-gradient-to-r from-orange-400 to-rose-400 text-white shadow-sm' : 'text-orange-700'
            }`}
          >
            我来决定
          </button>
        </div>

        <AnimatePresence mode="wait">
          {dateOption === 'ta_led' ? (
            <motion.div
              key="ta_led"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              className="mb-5"
            >
              <div className="bg-gradient-to-br from-rose-100 to-orange-100 rounded-3xl p-6 text-center relative overflow-hidden mb-3">
                <Heart size={24} className="text-rose-400 mx-auto mb-3 drop-shadow" fill="currentColor" />
                <h3 className="text-base font-bold text-rose-900 mb-2">今天他想带你去一个地方</h3>
                <p className="text-[11px] text-rose-800/70 leading-relaxed">
                  他会根据最近在想的事、你们之间的默契，挑一个合适的场景。
                  <br />
                  交给他就好。
                </p>
              </div>
              {/* 删除：他会自动读取... */}
            </motion.div>
          ) : (
            <motion.div
              key="user_led"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-4 mb-5"
            >
              <div className="text-center mb-1">
                <h3 className="text-sm font-bold text-orange-900 mb-1">你说去哪他都会跟着你</h3>
              </div>
              <OptionGroup
                label="地点"
                items={places}
                preset={selectedPlace}
                setPreset={setSelectedPlace}
                custom={customPlace}
                setCustom={setCustomPlace}
                placeholder="或写一个只属于你们的地点…"
              />
              <OptionGroup
                label="天气"
                items={weathers}
                preset={selectedWeather}
                setPreset={setSelectedWeather}
                custom={customWeather}
                setCustom={setCustomWeather}
                placeholder="或写一个你想要的天气…"
              />
              <OptionGroup
                label="氛围"
                items={atmospheres}
                preset={selectedAtmosphere}
                setPreset={setSelectedAtmosphere}
                custom={customAtmosphere}
                setCustom={setCustomAtmosphere}
                placeholder="或写一个你想要的氛围…"
              />
              <OptionGroup
                label="场景"
                items={scenes}
                preset={selectedScene}
                setPreset={setSelectedScene}
                custom={customScene}
                setCustom={setCustomScene}
                placeholder="或写一个只属于你们的场景…"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={onConfirm}
          className="w-full py-3.5 bg-gradient-to-r from-orange-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-orange-200/60 active:scale-95 transition-transform flex flex-col items-center"
        >
          <span className="flex items-center gap-1.5">
            <Heart size={14} />
            {dateOption === 'ta_led' ? '交给 Ta' : '约 Ta'}
          </span>
          <span className="text-[10px] text-white/80 font-normal mt-0.5">15 造梦豆</span>
        </button>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// GameSheet
// ============================================================
function GameSheet({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[250] bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-gradient-to-b from-purple-50 to-indigo-50 rounded-t-3xl p-6 pb-8"
      >
        <div className="w-10 h-1 bg-purple-200 rounded-full mx-auto mb-4" />

        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mb-4 shadow-sm">
            <Gamepad2 size={28} className="text-purple-500" />
          </div>
          <h3 className="text-base font-bold text-purple-950 mb-1">真心话大冒险</h3>
          <p className="text-[12px] text-purple-700/60">骰子决定谁先说真话，5 轮定胜负</p>
        </div>

        <button
          onClick={onConfirm}
          className="w-full py-3.5 bg-gradient-to-r from-purple-400 to-indigo-400 text-white text-sm font-bold rounded-full shadow-lg shadow-purple-200/60 active:scale-95 transition-transform flex flex-col items-center"
        >
          <span className="flex items-center gap-1.5">
            <Gamepad2 size={14} />
            开始一局
          </span>
          <span className="text-[10px] text-white/80 font-normal mt-0.5">15 造梦豆</span>
        </button>
        <button onClick={onClose} className="w-full py-3 text-xs text-slate-400 mt-1">
          再想想
        </button>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// TaWorldPurchaseSheet — Ta 的世界购买弹窗（v1.2 新增）
// ============================================================
function TaWorldPurchaseSheet({
  theme,
  onConfirm,
  onClose,
}: {
  theme: 'browser' | 'shopping';
  onConfirm: () => void;
  onClose: () => void;
}) {
  const cfg = TA_WORLD_PURCHASE_CONFIGS[theme];
  const isBrowser = theme === 'browser';
  const bgGradient = isBrowser ? 'from-orange-50 to-amber-50' : 'from-pink-50 to-rose-50';
  const iconColor = isBrowser ? 'text-orange-500' : 'text-pink-500';
  const iconBg = isBrowser ? 'bg-orange-100' : 'bg-pink-100';
  const ctaGradient = isBrowser
    ? 'from-orange-400 to-amber-400 shadow-orange-200/60'
    : 'from-pink-400 to-rose-400 shadow-pink-200/60';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[250] bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full bg-gradient-to-b ${bgGradient} rounded-t-3xl p-6 pb-8`}
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5" />

        {/* 主题图标 + 标题 */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className={`w-16 h-16 rounded-full ${iconBg} flex items-center justify-center mb-4 shadow-sm`}>
            {isBrowser ? (
              <Globe size={28} className={iconColor} />
            ) : (
              <ShoppingBag size={28} className={iconColor} />
            )}
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">{cfg.title}</h3>
          <p className="text-[12px] text-slate-600/80">{cfg.subtitle}</p>
        </div>

        {/* CTA 按钮 */}
        <button
          onClick={onConfirm}
          className={`w-full py-3.5 bg-gradient-to-r ${ctaGradient} text-white text-sm font-bold rounded-full shadow-lg active:scale-95 transition-transform flex flex-col items-center`}
        >
          <span>{cfg.cta_text}</span>
          <span className="text-[10px] text-white/80 font-normal mt-0.5">
            {cfg.price} {cfg.currency_name}
          </span>
        </button>
        <button onClick={onClose} className="w-full py-3 text-xs text-slate-400 mt-1">
          {cfg.cancel_text}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// TrackingResultOverlay — 深度追踪结果浮层
// ============================================================
// ============================================================
// TrackingResultOverlay — 深度追踪结果页（v1.2 恢复 legacy 拍立得风格 + 扩充）
// ============================================================
function TrackingResultOverlay({
  snapshot,
  snapshotIndex,
  archiveSnap,
  onClose,
  onTakeToChat,
}: {
  snapshot: TrackingSnapshot;
  snapshotIndex: number;
  archiveSnap?: ArchiveEntry;
  onClose: () => void;
  onTakeToChat: () => void;
}) {
  const captureTime = archiveSnap
    ? new Date(archiveSnap.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    : snapshot.belongings.split('、')[0] ? '14:25' : '14:25';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[250] flex flex-col backdrop-blur-2xl bg-white/50"
    >
      {/* 顶部返回按钮 */}
      <div className="px-4 pt-14 pb-3 flex items-center gap-3 shrink-0">
        <button
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-slate-800" />
        </button>
        <h1 className="text-base font-bold text-slate-800">追踪定格 #{snapshotIndex + 1}</h1>
      </div>

      {/* 可滚动内容区 */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pb-8">
        <div className="w-full max-w-sm mx-auto flex flex-col items-center space-y-5">
          {/* 1. 拍立得私密快照 */}
          <motion.div
            initial={{ y: 40, opacity: 0, rotate: 0 }}
            animate={{ y: 0, opacity: 1, rotate: -2 }}
            transition={{ type: 'spring', damping: 15 }}
            className="bg-white shadow-2xl rounded-sm p-2.5 pb-10 relative w-full max-w-[260px]"
          >
            <div className="w-full bg-slate-100 rounded-sm overflow-hidden relative">
              <img
                src={`https://picsum.photos/seed/tracking${snapshotIndex + 1}/500/650`}
                className="w-full object-cover"
                style={{ aspectRatio: '4/5' }}
                referrerPolicy="no-referrer"
              />
              {/* 内嵌心声气泡 */}
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="absolute bottom-3 left-3 right-3 bg-white/90 backdrop-blur-sm border border-pink-50 rounded-lg p-2 shadow-sm"
              >
                <p className="text-[10px] text-purple-900 leading-relaxed font-medium italic">
                  "{snapshot.inner_voice.split('\n')[0]}"
                </p>
              </motion.div>
            </div>
          </motion.div>

          {/* 2. 追踪档案信息卡 */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-100 w-full space-y-2.5"
          >
            {[
              { icon: <Activity size={13} />, color: 'bg-purple-50 text-purple-400', label: '现在在做什么', value: snapshot.activity_detail },
              { icon: <MapPin size={13} />, color: 'bg-purple-50 text-purple-400', label: '所处环境', value: snapshot.environment },
              { icon: <Briefcase size={13} />, color: 'bg-purple-50 text-purple-400', label: '随身物品', value: snapshot.belongings },
              { icon: <Clock size={13} />, color: 'bg-purple-50 text-purple-400', label: '捕获时间', value: captureTime },
              { icon: <Heart size={13} />, color: 'bg-pink-50 text-pink-400', label: '此刻心率', value: `${snapshot.heart_rate} BPM` },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${item.color}`}>
                  {item.icon}
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  <span className="font-bold">{item.label}：</span>{item.value}
                </p>
              </div>
            ))}
            {/* 隐藏细节单独高亮 */}
            <div className="flex items-start gap-2.5 pt-1 border-t border-dashed border-rose-200/60">
              <div className="w-5 h-5 rounded-full bg-rose-50 flex items-center justify-center shrink-0 mt-0.5 text-rose-400">
                <Search size={13} />
              </div>
              <p className="text-[11px] text-rose-700 font-medium leading-relaxed">
                <span className="font-bold">隐藏细节：</span>{snapshot.hidden_detail}
              </p>
            </div>
          </motion.div>

          {/* 3. 此刻心声 */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-purple-50/80 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-purple-100/50 w-full"
          >
            <p className="text-[9px] text-purple-400 font-bold mb-1.5">📝 此刻他的心声</p>
            <p className="text-[11px] text-purple-900 leading-loose italic whitespace-pre-line">
              {snapshot.inner_voice}
            </p>
          </motion.div>

          {/* 4. 底部操作 */}
          <div className="w-full space-y-2.5 pt-1 pb-4">
            <button
              onClick={onTakeToChat}
              className="w-full py-3.5 bg-gradient-to-r from-purple-400 to-pink-400 text-white font-bold rounded-2xl shadow-lg shadow-pink-200/50 active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
              <MessageCircle size={16} />
              带去聊天
            </button>
            <button
              onClick={onClose}
              className="w-full py-2 text-slate-400 text-xs font-medium active:opacity-60 transition-opacity"
            >
              收起追踪记录
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// DropsPanel — 新事件半屏面板
// ============================================================
function DropsPanel({
  drops,
  onConsume,
  onClose,
}: {
  drops: Drop[];
  onConsume: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[240] bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-[#FFF9F9] rounded-t-3xl p-5 pb-6 max-h-[75%] flex flex-col"
      >
        <div className="w-10 h-1 bg-pink-200 rounded-full mx-auto mb-3" />
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-pink-950">新事件</h3>
          <button onClick={onClose}>
            <X size={18} className="text-pink-300" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
          {drops.length === 0 && (
            <p className="text-center text-xs text-pink-400/60 py-10">暂无新事件</p>
          )}
          {drops.map((d) => (
            <motion.div
              key={d.drop_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-3 border border-pink-100 shadow-sm flex gap-3"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-pink-200 to-rose-200 shrink-0 flex items-center justify-center">
                <Sparkles size={18} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="inline-block text-[9px] font-bold bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full mb-1">
                  {SOURCE_LABEL[d.source_module]}
                </span>
                <p className="text-[11px] text-pink-950 leading-snug line-clamp-2">{d.teaser_copy}</p>
              </div>
              <button
                onClick={() => onConsume(d.drop_id)}
                className="self-center px-3 py-1.5 bg-pink-400 text-white text-[10px] font-bold rounded-full shrink-0 active:scale-95 transition-transform"
              >
                去看看
              </button>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// CluesDrawer — 待回聊线索抽屉
// ============================================================
function CluesDrawer({
  clues,
  onTake,
  onClose,
}: {
  clues: Clue[];
  onTake: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[240] bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-[#FFF9F9] rounded-t-3xl p-5 pb-6 max-h-[75%] flex flex-col"
      >
        <div className="w-10 h-1 bg-purple-200 rounded-full mx-auto mb-3" />
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-base font-bold text-purple-950 flex items-center gap-2">
            <Bookmark size={16} className="text-purple-500" />
            待回聊 · 一次性线索
          </h3>
          <button onClick={onClose}>
            <X size={18} className="text-purple-300" />
          </button>
        </div>
        <p className="text-[10px] text-purple-500/60 mb-3">带去聊天后该线索将被消耗。</p>
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
          {clues.length === 0 && (
            <p className="text-center text-xs text-purple-400/60 py-10">暂时没有积累的线索</p>
          )}
          {clues.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-3 border border-purple-100 shadow-sm"
            >
              <span className="inline-block text-[9px] font-bold bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full mb-2">
                {c.source_label}
              </span>
              <p className="text-[11px] text-purple-950 leading-snug mb-3">{c.text}</p>
              <button
                onClick={() => onTake(c.id)}
                className="w-full py-2 bg-gradient-to-r from-purple-400 to-indigo-400 text-white text-[11px] font-bold rounded-full active:scale-95 transition-transform flex items-center justify-center gap-2"
              >
                <Send size={11} />
                带去聊天
              </button>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// NewDropBar — 底部新事件胶囊条
// ============================================================
interface NewDropBarProps {
  latestReady: Drop | undefined;
  readyCount: number;
  clueCount: number;
  onExpand: () => void;
  onOpenClues: () => void;
  zOverride?: string;
}

function NewDropBar({ latestReady, readyCount, clueCount, onExpand, onOpenClues, zOverride }: NewDropBarProps) {
  const empty = readyCount === 0 && clueCount === 0;

  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`absolute bottom-5 left-4 right-4 ${zOverride || 'z-[180]'} flex gap-2`}
    >
      <button
        onClick={onExpand}
        disabled={readyCount === 0}
        className={`flex-1 h-14 rounded-full backdrop-blur-xl shadow-lg shadow-pink-200/60 border border-white/60 px-4 flex items-center gap-3 active:scale-[0.98] transition-transform ${
          empty ? 'bg-white/70' : 'bg-gradient-to-r from-pink-100/95 to-rose-100/95'
        }`}
      >
        <div className="relative shrink-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-400 to-rose-400 flex items-center justify-center shadow-sm">
            <Sparkles size={16} className="text-white" />
          </div>
          {readyCount > 0 && (
            <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
              {readyCount}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0 text-left">
          {latestReady ? (
            <>
              <p className="text-[9px] font-bold text-pink-500 tracking-widest">新事件</p>
              <p className="text-[11px] text-pink-950 truncate font-medium">
                {latestReady.teaser_copy}
              </p>
            </>
          ) : (
            <p className="text-[11px] text-pink-400/60">暂无新事件</p>
          )}
        </div>
      </button>

      <button
        onClick={onOpenClues}
        className="relative w-14 h-14 rounded-full bg-white/90 backdrop-blur-xl shadow-lg shadow-purple-200/40 border border-white/60 flex items-center justify-center active:scale-95 transition-transform shrink-0"
      >
        <Bookmark size={18} className="text-purple-500" />
        {clueCount > 0 && (
          <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-purple-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
            {clueCount}
          </div>
        )}
      </button>
    </motion.div>
  );
}

// ============================================================
// Toast
// ============================================================
function Toast({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      className="absolute bottom-28 left-1/2 -translate-x-1/2 z-[400] px-4 py-2.5 bg-slate-900/90 backdrop-blur-md rounded-full shadow-xl max-w-[320px]"
    >
      <p className="text-[11px] text-white text-center leading-relaxed">{message}</p>
    </motion.div>
  );
}
