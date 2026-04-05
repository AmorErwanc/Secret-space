/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 羁绊空间 · Ta 的隐秘角落（重构版）
 */

import { useState, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import {
  View,
  Job,
  JobType,
  Drop,
  DropSource,
  Clue,
  ChatTrigger,
  DROP_TEASER_POOLS,
  LOADING_CONFIGS,
  SOURCE_LABEL,
  pickTeaser,
  genId,
} from './types';

// ============================================================
// 主组件
// ============================================================
export default function App() {
  // -------- 路由 / 状态 --------
  const [currentView, setCurrentView] = useState<View>('opening');
  const [, setOpeningDone] = useState(false);

  const [taMomentState, setTaMomentState] = useState<'unpaid' | 'active' | 'ended'>('unpaid');

  // 异步作业池 / 事件池 / 线索
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [clues, setClues] = useState<Clue[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  // 浮层
  const [showPurchaseSheet, setShowPurchaseSheet] = useState(false);
  const [showDateSheet, setShowDateSheet] = useState(false);
  const [showGameSheet, setShowGameSheet] = useState(false);
  const [showTrackingResult, setShowTrackingResult] = useState(false);
  const [showDropsPanel, setShowDropsPanel] = useState(false);
  const [showCluesDrawer, setShowCluesDrawer] = useState(false);

  // 约会选项
  const [dateOption, setDateOption] = useState<'blind' | 'custom'>('blind');
  const [selectedPlace, setSelectedPlace] = useState('海边散步');
  const [selectedWeather, setSelectedWeather] = useState('落日黄昏');
  const [selectedAtmosphere, setSelectedAtmosphere] = useState('心跳加速');
  const [selectedScene, setSelectedScene] = useState('初次约会');
  const [isPureMode, setIsPureMode] = useState(false);

  // 游戏
  const [gameRound, setGameRound] = useState(1);
  const [gameState, setGameState] = useState<'rolling' | 'dealing' | 'answering' | 'reacting'>('rolling');
  const [taDice, setTaDice] = useState(6);
  const [myDice, setMyDice] = useState(2);
  const [currentQuestion, setCurrentQuestion] = useState('你最近一次哭是因为什么？');
  const [activeSpeaker, setActiveSpeaker] = useState<'ta' | 'me' | null>('ta');
  const [currentDialogue, setCurrentDialogue] = useState('既然我赢了，那就选真心话吧。');
  const [cardPosition, setCardPosition] = useState<'center' | 'top' | 'bottom'>('center');
  const [userAnswer, setUserAnswer] = useState('');
  const [isDiceSpinning, setIsDiceSpinning] = useState(false);
  const [gameWinner, setGameWinner] = useState<'ta' | 'me' | null>(null);
  const [showEmojiFeedback, setShowEmojiFeedback] = useState(false);

  // toast
  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: '' });
  const showToast = (message: string) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 2500);
  };

  // ============================================================
  // Job 启动 / 掉落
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
      };
      const targetMap: Record<JobType, View> = {
        ta_moment_purchase: 'moment',
        date: 'date_result',
        game_scene: 'game_truth_or_dare',
        game_settlement: 'game_settlement',
      };
      const source = sourceMap[jobType];
      const dropId = genId('drop');
      const drop: Drop = {
        drop_id: dropId,
        source_module: source,
        record_id: genId('rec'),
        created_at: Date.now(),
        status: 'ready',
        progress: 1,
        teaser_copy: pickTeaser(source),
        cover_thumb: '',
        target_view: targetMap[jobType],
        expires_at: Date.now() + 24 * 3600 * 1000,
      };
      setDrops((prev) => [drop, ...prev]);
      setJobs((prev) =>
        prev.map((j) =>
          j.job_id === jobId
            ? { ...j, status: 'ready', progress: 1, ready_at: Date.now(), drop_id: dropId }
            : j
        )
      );
      setActiveJobId((cur) => (cur === jobId ? null : cur));
      if (jobType === 'ta_moment_purchase') setTaMomentState('active');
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
    showToast(cfg.exit_toast);
    setActiveJobId(null);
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
  // 自动掉落模拟
  // ============================================================
  useEffect(() => {
    if (currentView === 'opening') return;
    const timers: ReturnType<typeof setInterval>[] = [];

    if (taMomentState === 'active') {
      const t1 = setInterval(() => {
        const src: DropSource = 'ta_moment_snapshot';
        setDrops((prev) => [
          {
            drop_id: genId('drop'),
            source_module: src,
            record_id: genId('rec'),
            created_at: Date.now(),
            status: 'ready',
            progress: 1,
            teaser_copy: pickTeaser(src),
            cover_thumb: '',
            target_view: 'moment',
            expires_at: Date.now() + 24 * 3600 * 1000,
          },
          ...prev,
        ]);
      }, 10000);
      timers.push(t1);
    }

    const t2 = setInterval(() => {
      const src: DropSource = 'ta_world_browser';
      setDrops((prev) => [
        {
          drop_id: genId('drop'),
          source_module: src,
          record_id: genId('rec'),
          created_at: Date.now(),
          status: 'ready',
          progress: 1,
          teaser_copy: pickTeaser(src),
          cover_thumb: '',
          target_view: 'ta_world_browser',
          expires_at: Date.now() + 24 * 3600 * 1000,
        },
        ...prev,
      ]);
    }, 20000);
    timers.push(t2);

    const t3 = setInterval(() => {
      const src: DropSource = 'ta_world_shopping';
      setDrops((prev) => [
        {
          drop_id: genId('drop'),
          source_module: src,
          record_id: genId('rec'),
          created_at: Date.now(),
          status: 'ready',
          progress: 1,
          teaser_copy: pickTeaser(src),
          cover_thumb: '',
          target_view: 'ta_world_shopping',
          expires_at: Date.now() + 24 * 3600 * 1000,
        },
        ...prev,
      ]);
    }, 25000);
    timers.push(t3);

    return () => timers.forEach((t) => clearInterval(t));
  }, [currentView, taMomentState]);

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
              onArchive={() => setCurrentView('archive')}
              onOpenMoment={() => setCurrentView('moment')}
              onPurchase={() => setShowPurchaseSheet(true)}
              onDate={() => setShowDateSheet(true)}
              onGame={() => setShowGameSheet(true)}
              onBrowser={() => setCurrentView('ta_world_browser')}
              onShopping={() => setCurrentView('ta_world_shopping')}
            />
          )}

          {currentView === 'archive' && (
            <ArchiveView key="archive" onBack={() => setCurrentView('home')} />
          )}

          {currentView === 'moment' && (
            <MomentView
              key="moment"
              onBack={() => setCurrentView('home')}
              onOpenTracking={() => setShowTrackingResult(true)}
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
              onBack={() => {
                addClue('date_ready', `你和陆沉在${selectedPlace}度过了一个${selectedAtmosphere}的${selectedScene}`);
                setCurrentView('home');
              }}
              onTakeToChat={() => {
                sendClueDirect('date_ready');
                setCurrentView('home');
              }}
              showToast={showToast}
            />
          )}

          {currentView === 'game_truth_or_dare' && (
            <GameView
              key="game_truth_or_dare"
              onBack={() => setCurrentView('home')}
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
                setCurrentView('home');
              }}
              onReplay={() => {
                setGameRound(1);
                setGameState('rolling');
                setCurrentView('game_truth_or_dare');
              }}
              onBack={() => {
                addClue('game_settlement_ready', '你们赢得了一张新的羁绊票根');
                setCurrentView('home');
              }}
            />
          )}

          {currentView === 'ta_world_browser' && (
            <TaWorldBrowserView
              key="ta_world_browser"
              onBack={() => {
                addClue('ta_world_browser', '陆沉最近在偷偷搜一些和你相关的东西');
                setCurrentView('home');
              }}
              onTakeToChat={() => {
                sendClueDirect('ta_world_browser');
                setCurrentView('home');
              }}
            />
          )}

          {currentView === 'ta_world_shopping' && (
            <TaWorldShoppingView
              key="ta_world_shopping"
              onBack={() => {
                addClue('ta_world_shopping', '陆沉悄悄往购物车里加了一些东西，好像都是给你的');
                setCurrentView('home');
              }}
              onTakeToChat={() => {
                sendClueDirect('ta_world_shopping');
                setCurrentView('home');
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
              onConfirm={() => {
                setShowDateSheet(false);
                startJob('date', { place: selectedPlace, weather: selectedWeather });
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
                startJob('game_scene');
              }}
              onClose={() => setShowGameSheet(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showTrackingResult && (
            <TrackingResultOverlay
              onClose={() => setShowTrackingResult(false)}
              onTakeToChat={() => {
                setShowTrackingResult(false);
                sendClueDirect('ta_moment_snapshot');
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
              这里是陆沉的隐秘角落，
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
  onArchive: () => void;
  onOpenMoment: () => void;
  onPurchase: () => void;
  onDate: () => void;
  onGame: () => void;
  onBrowser: () => void;
  onShopping: () => void;
}

function HomeView({
  taMomentState,
  onArchive,
  onOpenMoment,
  onPurchase,
  onDate,
  onGame,
  onBrowser,
  onShopping,
}: HomeViewProps) {
  const banner =
    'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?q=80&w=1000&auto=format&fit=crop';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div
        className="relative h-64 bg-cover bg-center shrink-0"
        style={{ backgroundImage: `url(${banner})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#FFF9F9]/30" />
        <div className="absolute top-0 w-full flex justify-between p-4 z-50 text-white pt-14">
          <ChevronLeft className="cursor-pointer active:scale-90 transition-transform drop-shadow" />
          <span className="font-bold tracking-widest drop-shadow-md">Ta 的隐秘角落</span>
          <div className="flex gap-4">
            <BookOpen
              className="cursor-pointer active:scale-90 transition-transform drop-shadow"
              onClick={onArchive}
            />
            <Settings className="cursor-pointer active:scale-90 transition-transform drop-shadow" />
          </div>
        </div>

        <div className="absolute bottom-8 left-0 w-full px-4 flex justify-between items-end z-30">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-full border-[3px] border-white shadow-xl overflow-hidden ring-4 ring-pink-200/50">
              <img
                src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="drop-shadow-md">
              <p className="text-sm font-bold text-white">陆沉</p>
              <p className="text-pink-100/90 text-[11px] mt-0.5">相识 128 天</p>
            </div>
          </div>
        </div>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto no-scrollbar relative z-20 -mt-12">
        <div className="rounded-t-3xl min-h-full bg-[#FFF9F9] px-4 pt-5 pb-40 shadow-lg space-y-5">
          {/* Ta 的此刻 */}
          <AnimatePresence mode="wait">
            {taMomentState === 'unpaid' ? (
              <motion.div
                key="unpaid"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={onPurchase}
                className="bg-pink-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-3xl p-6 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform min-h-[160px] flex flex-col justify-center"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-pink-950 flex items-center gap-2">
                      Ta 的此刻{' '}
                      <span className="text-[10px] bg-pink-400 text-white px-2 py-0.5 rounded-full">
                        24h 深度追踪
                      </span>
                    </h3>
                    <p className="text-xs text-pink-900/60 mt-2">
                      开通后可在 24 小时内查看 Ta 的状态变化...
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
                className="bg-pink-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-3xl p-6 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform min-h-[160px] flex flex-col justify-between"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-xs text-pink-950 font-bold tracking-wide">
                      实时追踪中 · 陆沉
                    </span>
                  </div>
                  <Sparkles size={16} className="text-pink-400 animate-pulse" />
                </div>
                <div className="space-y-3">
                  <p className="text-sm text-pink-950/90 leading-relaxed">
                    陆沉正在{' '}
                    <span className="text-pink-600 font-bold underline underline-offset-4">
                      私人画室
                    </span>{' '}
                    停留，似乎在构思新的作品...
                  </p>
                  <p className="text-[10px] text-pink-900/40">查看当前此刻 →</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="ended"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-gray-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-3xl p-6 min-h-[160px] flex flex-col justify-center"
              >
                <div className="space-y-1 mb-4">
                  <h3 className="text-lg font-bold text-gray-600">Ta 的此刻 · 已结束</h3>
                  <p className="text-xs text-gray-500">本轮 24h 追踪已结束，重新链接试试？</p>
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

          {/* 共度片刻 + 小游戏 */}
          <div className="flex gap-3">
            <div
              onClick={onDate}
              className="flex-1 bg-orange-50/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-2xl p-5 active:scale-95 transition-transform cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 mb-3">
                <Camera size={20} />
              </div>
              <h4 className="text-sm font-bold text-pink-950">共度片刻</h4>
              <p className="text-[10px] text-gray-500 mt-1">创造独家甜蜜回忆</p>
            </div>
            <div
              onClick={onGame}
              className="flex-1 bg-purple-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-2xl p-5 active:scale-95 transition-transform cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center text-purple-500 mb-3">
                <Gamepad2 size={20} />
              </div>
              <h4 className="text-sm font-bold text-pink-950">小游戏</h4>
              <p className="text-[10px] text-gray-500 mt-1">轻松互动，升温感情</p>
            </div>
          </div>

          {/* Ta 的世界 */}
          <div className="space-y-3">
            <div className="flex justify-between items-end px-1">
              <h3 className="text-base font-bold text-pink-950">Ta 的世界</h3>
              <span className="text-[10px] text-pink-900/50">探索 Ta 留下的隐秘痕迹</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={onBrowser}
                className="bg-gradient-to-br from-[#FFF9F5] to-white border border-orange-50/50 shadow-sm rounded-2xl p-4 relative overflow-hidden min-h-[130px] active:scale-95 transition-transform cursor-pointer"
              >
                <div className="absolute top-0 right-0 bg-red-400 text-white text-[9px] px-2 py-0.5 rounded-bl-lg">
                  日更
                </div>
                <Globe size={18} className="text-orange-400 mb-2" />
                <h4 className="text-gray-800 font-bold text-sm mb-1">Ta 的浏览器记录</h4>
                <p className="text-gray-500 text-[10px] leading-relaxed">
                  Ta 私下都在偷偷看些什么
                </p>
              </div>
              <div
                onClick={onShopping}
                className="bg-gradient-to-br from-[#FFF5F9] to-white border border-pink-50/50 shadow-sm rounded-2xl p-4 relative overflow-hidden min-h-[130px] active:scale-95 transition-transform cursor-pointer"
              >
                <div className="absolute top-0 right-0 bg-red-400 text-white text-[9px] px-2 py-0.5 rounded-bl-lg">
                  日更
                </div>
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
    </motion.div>
  );
}

// ============================================================
// ArchiveView
// ============================================================
function ArchiveView({ onBack }: { onBack: () => void }) {
  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="flex-1 flex flex-col bg-gradient-to-b from-rose-50 to-white"
    >
      <header className="px-4 pt-14 pb-4 flex items-center gap-4 border-b border-rose-100/50">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-rose-900" />
        </button>
        <h1 className="text-lg font-bold text-rose-900">羁绊档案</h1>
      </header>
      <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar">
        <div className="flex gap-4 border-b border-rose-100 pb-2">
          <span className="text-sm font-bold border-b-2 border-rose-400 pb-2 text-rose-900">
            全部资产
          </span>
          <span className="text-sm text-rose-400/50">语音</span>
          <span className="text-sm text-rose-400/50">影像</span>
          <span className="text-sm text-rose-400/50">票根</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="aspect-[3/4] rounded-2xl bg-white/60 border border-rose-100/50 flex flex-col p-3 gap-2 shadow-sm"
            >
              <div className="flex-1 rounded-xl bg-rose-50 overflow-hidden">
                <img
                  src={`https://picsum.photos/seed/${i + 20}/300/400`}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className="text-[10px] font-bold text-rose-900">回忆片段 #{i}</p>
              <p className="text-[8px] text-rose-400/60">2026.03.2{i}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// MomentView
// ============================================================
function MomentView({ onBack, onOpenTracking }: { onBack: () => void; onOpenTracking: () => void }) {
  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="flex-1 flex flex-col bg-white"
    >
      <header className="px-4 pt-14 pb-4 flex items-center justify-between border-b border-slate-50">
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
        <div className="relative px-6 pt-6 pb-4 bg-gradient-to-b from-pink-50 to-white overflow-hidden">
          <div className="relative z-10 bg-white/80 backdrop-blur-md rounded-3xl border border-pink-100 shadow-xl shadow-pink-100/50 p-5">
            <div className="flex items-start gap-4">
              <div className="bg-slate-100 rounded-lg p-2.5 flex items-center justify-center">
                <Heart size={24} className="text-pink-500 animate-pulse fill-pink-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-y-4">
                <div className="space-y-0.5">
                  <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">
                    实时状态
                  </p>
                  <p className="text-base font-bold text-purple-600">甜蜜愉悦</p>
                </div>
                <div className="space-y-0.5 text-right">
                  <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">
                    心率 / HR
                  </p>
                  <p className="text-base font-bold text-pink-500">
                    75 <span className="text-[10px]">BPM</span>
                  </p>
                </div>
                <div className="space-y-1.5 pr-2">
                  <div className="flex justify-between items-center">
                    <p className="text-[9px] text-slate-500 font-bold uppercase">能量储备</p>
                    <span className="text-[9px] font-bold text-slate-600">85%</span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-pink-300 to-pink-400 rounded-full"
                      style={{ width: '85%' }}
                    />
                  </div>
                </div>
                <div className="space-y-1.5 pl-2">
                  <div className="flex justify-between items-center">
                    <p className="text-[9px] text-slate-500 font-bold uppercase">心理压力</p>
                    <span className="text-[9px] font-bold text-slate-600">12%</span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-300 to-purple-400 rounded-full"
                      style={{ width: '12%' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4">
          <div className="bg-slate-50 rounded-full py-2.5 px-4 flex items-center justify-center border border-slate-100">
            <span className="text-[11px] text-slate-500 font-medium">
              距离下一次深度追踪掉落还有：
              <span className="text-purple-500 font-bold tabular-nums">02:15:30</span>
            </span>
          </div>
        </div>

        <div className="px-6 pb-12 relative">
          <div className="absolute left-[33px] top-0 bottom-0 w-px bg-slate-200" />
          <div className="space-y-8 relative">
            <div className="flex gap-4 items-start">
              <div className="relative z-10 w-4 h-4 rounded-full bg-purple-500 border-4 border-white shadow-sm mt-5" />
              <motion.div
                whileTap={{ scale: 0.98 }}
                onClick={onOpenTracking}
                className="flex-1 bg-white rounded-2xl p-3 flex gap-3 border border-pink-300 shadow-md shadow-pink-100 relative cursor-pointer"
              >
                <div className="bg-red-500 w-3 h-3 rounded-full absolute -top-1 -right-1 border-2 border-white" />
                <div className="w-16 h-20 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
                  <img
                    src="https://picsum.photos/seed/moment1/200/300"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex-1 py-1">
                  <p className="text-[10px] text-slate-400 font-bold">12:30 捕获到一段行程</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    陆沉正在 <span className="font-bold text-slate-800">私人画室</span>{' '}
                    停留，似乎在构思新的作品...
                  </p>
                </div>
              </motion.div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="relative z-10 w-4 h-4 rounded-full bg-purple-400 border-4 border-white shadow-sm mt-5" />
              <div className="flex-1 bg-white rounded-2xl p-3 flex gap-3 border border-slate-100">
                <div className="w-16 h-20 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border-2 border-white shadow-sm opacity-80">
                  <img
                    src="https://picsum.photos/seed/moment2/200/300"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex-1 py-1">
                  <p className="text-[10px] text-slate-400">09:15 捕获到一段行程</p>
                  <p className="text-xs text-slate-500 mt-1">陆沉结束了晨跑，正在寓所露台小憩。</p>
                </div>
              </div>
            </div>

            <div className="flex gap-4 items-center">
              <div className="relative z-10 w-4 h-4 rounded-full border-2 border-dashed border-slate-300 bg-white ml-0.5" />
              <p className="text-xs text-slate-400 font-medium">预计 19:30 开启下一次同步</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// DateResultView — 约会 AVG 阅读结果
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
}: DateResultViewProps) {
  const [paragraph, setParagraph] = useState(0);
  const paragraphs = [
    `${weather}下的${place}，空气里像撒了一层金粉。陆沉靠在石栏上，远远看到你的时候，他笑了一下，像是等了很久。`,
    `"你来了。"他把手里拎着的纸袋递过来，轻描淡写的一句，却藏不住声音里的温度。`,
    `你们并肩慢慢走着，他偶尔偏过头看你，目光在你脸上多停了几秒，才又装作看向远处。${atmosphere}的气氛在两个人之间一点点发酵。`,
    `"今天就这样吧。"临别时他说，顿了一下又补了半句，"……下次还想来。"`,
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col bg-gradient-to-b from-orange-50 via-rose-50 to-pink-50"
    >
      <header className="px-4 pt-14 pb-3 flex items-center justify-between">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-orange-900" />
        </button>
        <p className="text-xs font-bold text-orange-900 tracking-widest">{scene}</p>
        <button
          onClick={() => setIsPureMode(!isPureMode)}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <Eye size={16} className="text-orange-900" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-32">
        {!isPureMode && (
          <div className="relative w-full h-52 rounded-3xl overflow-hidden shadow-xl shadow-orange-200/40 mb-5">
            <img
              src="https://images.unsplash.com/photo-1502691876148-a84978e59af8?w=800"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
            <div className="absolute bottom-3 left-4 text-white drop-shadow-md">
              <p className="text-[10px] tracking-widest opacity-80">{weather}</p>
              <p className="text-sm font-bold">{place}</p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {paragraphs.slice(0, paragraph + 1).map((p, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-[13px] leading-loose text-orange-950/90 font-serif"
            >
              {p}
            </motion.p>
          ))}
        </div>

        {paragraph < paragraphs.length - 1 && (
          <button
            onClick={() => setParagraph((p) => p + 1)}
            className="mt-8 w-full py-3 bg-white/80 border border-orange-200 rounded-full text-xs text-orange-700 font-bold active:scale-95 transition-transform"
          >
            继续 →
          </button>
        )}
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
// GameView — 真心话大冒险
// ============================================================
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
  currentQuestion,
  userAnswer,
  setUserAnswer,
  onFinish,
}: GameViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col bg-gradient-to-b from-purple-100 via-indigo-50 to-blue-50"
    >
      <header className="px-4 pt-14 pb-3 flex items-center justify-between">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-purple-900" />
        </button>
        <p className="text-xs font-bold text-purple-900 tracking-widest">
          真心话大冒险 · 第 {gameRound} 回合
        </p>
        <div className="w-10" />
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {/* Ta 头像 */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full border-4 border-white shadow-xl overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <p className="text-xs font-bold text-purple-900 mt-2">陆沉</p>
        </div>

        {/* 问题卡 */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: -20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          className="w-full bg-white rounded-2xl shadow-xl shadow-purple-200/50 p-6 border border-purple-100"
        >
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={14} className="text-purple-500" />
            <p className="text-[10px] font-bold text-purple-500 tracking-widest">真心话</p>
          </div>
          <p className="text-sm text-purple-950 leading-relaxed">{currentQuestion}</p>
        </motion.div>

        {/* 输入区 */}
        <div className="w-full mt-6">
          <textarea
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            placeholder="把你的答案告诉他..."
            className="w-full h-24 bg-white/80 border border-purple-200 rounded-2xl p-3 text-xs text-purple-950 resize-none focus:outline-none focus:ring-2 focus:ring-purple-300"
          />
        </div>

        <button
          onClick={onFinish}
          className="mt-6 px-10 py-3 bg-gradient-to-r from-purple-400 to-indigo-400 text-white text-sm font-bold rounded-full shadow-lg shadow-purple-200/60 active:scale-95 transition-transform flex items-center gap-2"
        >
          <Star size={14} />
          查看本局结算
        </button>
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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50"
    >
      <header className="px-4 pt-14 pb-3 flex items-center justify-between">
        <button
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/80 shadow-sm active:scale-90 transition-transform"
        >
          <ChevronLeft size={20} className="text-amber-900" />
        </button>
        <p className="text-xs font-bold text-amber-900 tracking-widest">羁绊票根</p>
        <div className="w-10" />
      </header>

      <div className="flex-1 flex items-center justify-center px-6">
        <motion.div
          initial={{ scale: 0.8, opacity: 0, rotate: -3 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120 }}
          className="relative w-full bg-gradient-to-br from-[#FFFAF2] to-[#FFF0E0] rounded-2xl shadow-2xl shadow-amber-200/50 p-6 border border-amber-200/60 paper-edge"
        >
          <div className="absolute top-3 right-3 w-16 h-16 rounded-full border-2 border-rose-400/60 flex items-center justify-center text-[9px] text-rose-500 font-bold tracking-widest rotate-12 stamp-pop">
            <span className="text-center leading-tight">
              OFFICIAL
              <br />
              BOND
            </span>
          </div>

          <p className="text-[10px] font-bold text-amber-600 tracking-[0.3em] mb-2">
            TICKET · NO.0128
          </p>
          <h2 className="text-2xl font-bold text-amber-900 mb-4 font-serif italic">
            一局真心话
            <br />
            一次更靠近
          </h2>

          <div className="border-t border-dashed border-amber-300/60 pt-4 space-y-2">
            <div className="flex justify-between text-[10px] text-amber-800">
              <span className="opacity-60">参与者</span>
              <span className="font-bold">陆沉 & 你</span>
            </div>
            <div className="flex justify-between text-[10px] text-amber-800">
              <span className="opacity-60">今日关键词</span>
              <span className="font-bold">「藏不住的温度」</span>
            </div>
            <div className="flex justify-between text-[10px] text-amber-800">
              <span className="opacity-60">羁绊增幅</span>
              <span className="font-bold text-rose-500">+12</span>
            </div>
          </div>

          <div className="mt-5 p-3 bg-white/60 rounded-xl border border-amber-100">
            <p className="text-[11px] text-amber-900 leading-relaxed italic">
              "今天的你笑的时候，眼里有我没见过的光。"
            </p>
          </div>
        </motion.div>
      </div>

      <div className="px-4 pb-6 pt-3 space-y-2">
        <button
          onClick={onTakeToChat}
          className="w-full py-3.5 bg-gradient-to-r from-amber-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-amber-200/60 active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Send size={14} />
          带去聊天
        </button>
        <button
          onClick={onReplay}
          className="w-full py-3 bg-white/80 border border-amber-200 text-amber-800 text-xs font-bold rounded-full active:scale-95 transition-transform"
        >
          再来一局
        </button>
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
          <span className="text-[11px] text-slate-500 truncate">陆沉 · Chrome · 最近 24h</span>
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
        <p className="text-xs font-bold text-pink-900 tracking-widest">陆沉的购物车（偷偷看看）</p>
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
  };

  const themeDot: Record<string, string> = {
    ta_moment: 'bg-pink-400',
    date: 'bg-orange-400',
    game_scene: 'bg-indigo-400',
    game_settlement: 'bg-amber-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`absolute inset-0 z-[300] flex flex-col items-center justify-center bg-gradient-to-br ${themeBg[cfg.theme]} backdrop-blur-xl`}
    >
      <button
        onClick={onExit}
        className="absolute top-14 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-sm active:scale-90 transition-transform"
      >
        <X size={18} className="text-slate-700" />
      </button>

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

      <p className="absolute bottom-10 text-[10px] text-slate-600/70 tracking-wider">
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
          <h3 className="text-base font-bold text-pink-950">开启 24h 深度追踪</h3>
        </div>
        <p className="text-xs text-pink-900/60 leading-relaxed mb-5">
          连接 Ta 的此刻频段，在接下来 24 小时内，你可以持续收到来自陆沉的私密快照。
        </p>

        <div className="bg-pink-50 rounded-2xl p-4 mb-5 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-pink-900/60">首次建立通道</span>
            <span className="font-bold text-pink-950">生成第一张快照</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-pink-900/60">持续时长</span>
            <span className="font-bold text-pink-950">24 小时</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-pink-900/60">消耗</span>
            <span className="font-bold text-rose-500">200 心跳币</span>
          </div>
        </div>

        <button
          onClick={onConfirm}
          className="w-full py-3.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-pink-200/60 active:scale-95 transition-transform"
        >
          开启深度追踪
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
  dateOption: 'blind' | 'custom';
  setDateOption: (o: 'blind' | 'custom') => void;
  selectedPlace: string;
  setSelectedPlace: (s: string) => void;
  selectedWeather: string;
  setSelectedWeather: (s: string) => void;
  selectedAtmosphere: string;
  setSelectedAtmosphere: (s: string) => void;
  selectedScene: string;
  setSelectedScene: (s: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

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
  onConfirm,
  onClose,
}: DateSheetProps) {
  const places = ['海边散步', '咖啡店', '夜市逛街', '电影院'];
  const weathers = ['落日黄昏', '微雨午后', '星空夜晚', '清晨初雪'];
  const atmospheres = ['心跳加速', '轻松惬意', '暗流涌动', '温柔缱绻'];
  const scenes = ['初次约会', '纪念日', '重逢', '秘密约会'];

  const OptionRow = ({
    label,
    items,
    value,
    onChange,
  }: {
    label: string;
    items: string[];
    value: string;
    onChange: (s: string) => void;
  }) => (
    <div>
      <p className="text-[10px] font-bold text-orange-900/60 tracking-widest mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => (
          <button
            key={it}
            onClick={() => onChange(it)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
              value === it
                ? 'bg-orange-400 text-white border-orange-400 shadow-sm'
                : 'bg-white text-orange-900/70 border-orange-100'
            }`}
          >
            {it}
          </button>
        ))}
      </div>
    </div>
  );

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
        <h3 className="text-base font-bold text-orange-900 mb-1">今天想和陆沉去哪里？</h3>
        <p className="text-[11px] text-orange-700/60 mb-5">选一个心动的组合，他会按你的想法赴约。</p>

        <div className="flex gap-2 mb-5">
          <button
            onClick={() => setDateOption('blind')}
            className={`flex-1 py-2 rounded-full text-[11px] font-bold ${
              dateOption === 'blind' ? 'bg-orange-400 text-white' : 'bg-white text-orange-700'
            }`}
          >
            惊喜盲盒
          </button>
          <button
            onClick={() => setDateOption('custom')}
            className={`flex-1 py-2 rounded-full text-[11px] font-bold ${
              dateOption === 'custom' ? 'bg-orange-400 text-white' : 'bg-white text-orange-700'
            }`}
          >
            自定义
          </button>
        </div>

        {dateOption === 'custom' && (
          <div className="space-y-4 mb-5">
            <OptionRow label="地点" items={places} value={selectedPlace} onChange={setSelectedPlace} />
            <OptionRow label="天气" items={weathers} value={selectedWeather} onChange={setSelectedWeather} />
            <OptionRow label="氛围" items={atmospheres} value={selectedAtmosphere} onChange={setSelectedAtmosphere} />
            <OptionRow label="场景" items={scenes} value={selectedScene} onChange={setSelectedScene} />
          </div>
        )}

        <button
          onClick={onConfirm}
          className="w-full py-3.5 bg-gradient-to-r from-orange-400 to-rose-400 text-white text-sm font-bold rounded-full shadow-lg shadow-orange-200/60 active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Heart size={14} />
          发送邀请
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
        <h3 className="text-base font-bold text-purple-950 mb-1">挑一个和陆沉的小游戏</h3>
        <p className="text-[11px] text-purple-700/60 mb-5">今天想怎么和他一起杀时间？</p>

        <div className="space-y-3 mb-5">
          <div className="bg-white rounded-2xl p-4 border-2 border-purple-300 shadow-sm flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
              <Gamepad2 size={20} className="text-purple-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-purple-950">真心话大冒险</p>
              <p className="text-[10px] text-purple-700/60">骰子决定谁先说真话</p>
            </div>
            <span className="text-[10px] text-purple-500 font-bold">推荐</span>
          </div>
          <div className="bg-white/50 rounded-2xl p-4 border border-purple-100 flex items-center gap-3 opacity-60">
            <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
              <Cat size={20} className="text-indigo-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-indigo-950">默契猜心</p>
              <p className="text-[10px] text-indigo-700/60">敬请期待</p>
            </div>
          </div>
        </div>

        <button
          onClick={onConfirm}
          className="w-full py-3.5 bg-gradient-to-r from-purple-400 to-indigo-400 text-white text-sm font-bold rounded-full shadow-lg shadow-purple-200/60 active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Gamepad2 size={14} />
          开始一局
        </button>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// TrackingResultOverlay — 深度追踪结果浮层
// ============================================================
function TrackingResultOverlay({ onClose, onTakeToChat }: { onClose: () => void; onTakeToChat: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[250] bg-black/50 backdrop-blur-sm flex items-center justify-center px-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="relative h-44">
          <img
            src="https://picsum.photos/seed/tracking1/600/400"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-sm"
          >
            <X size={14} className="text-white" />
          </button>
          <div className="absolute bottom-3 left-4 text-white">
            <p className="text-[10px] opacity-80">12:30 · 私人画室</p>
            <p className="text-sm font-bold">陆沉正在为一幅画忙碌</p>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-[12px] text-slate-700 leading-relaxed">
            他独自坐在画架前很久了，旁边那杯咖啡已经凉透。画布的一角好像藏着某个人的轮廓，
            你看不太清，但那个发型……怎么有点像你。
          </p>
          <div className="flex gap-2 flex-wrap">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-600 font-bold">
              #专注
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-100 text-pink-600 font-bold">
              #私密
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 font-bold">
              #有你的痕迹
            </span>
          </div>
        </div>

        <div className="p-4 pt-0">
          <button
            onClick={onTakeToChat}
            className="w-full py-3 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold rounded-full shadow-md active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            <Send size={12} />
            带去聊天
          </button>
        </div>
      </motion.div>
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
}

function NewDropBar({ latestReady, readyCount, clueCount, onExpand, onOpenClues }: NewDropBarProps) {
  const empty = readyCount === 0 && clueCount === 0;

  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="absolute bottom-5 left-4 right-4 z-[180] flex gap-2"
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
