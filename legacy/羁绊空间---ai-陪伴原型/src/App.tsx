/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  MapPin,
  Briefcase,
  Activity,
  Cat,
  Star,
  Eye,
  Download,
  Volume2,
  ChevronLeft, 
  Heart, 
  MessageCircle, 
  Plus, 
  Lock, 
  EyeOff, 
  Camera, 
  Mail, 
  Gamepad2, 
  Globe, 
  Search, 
  Send,
  Sparkles,
  BookOpen,
  Settings,
  History,
  Clock,
  Zap,
  Utensils,
  ShoppingBag,
  Coffee,
  Car,
  Wallet,
  Trash2,
  Bookmark,
  ArrowLeft,
  Paperclip,
  MoreHorizontal,
  X,
  Gift,
  Cloud
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Domain = 'mine' | 'ta';
type View = 'home' | 'archive' | 'moment' | 'message_board' | 'message_detail' | 'moment_detail' | 'date_result' | 'game_truth_or_dare' | 'game_settlement';

interface Clue {
  id: string;
  source: string;
  text: string;
  triggerId: string;
}

interface Moment {
  id: string;
  avatar: string;
  nickname: string;
  time: string;
  content: string;
  image?: string;
  aiReply: {
    text: string;
    isPending: boolean;
    isNew: boolean;
  };
}

export default function App() {
  const [currentDomain, setCurrentDomain] = useState<Domain>('mine');
  const [currentView, setCurrentView] = useState<View>('home');
  const [showAddRecordSheet, setShowAddRecordSheet] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [taMomentState, setTaMomentState] = useState<'unpaid' | 'active' | 'ended'>('unpaid');
  const [showPurchaseSheet, setShowPurchaseSheet] = useState(false);
  const [showTrackingResult, setShowTrackingResult] = useState(false);
  const [showDateSheet, setShowDateSheet] = useState(false);
  const [showGameSheet, setShowGameSheet] = useState(false);
  const [dateOption, setDateOption] = useState<'blind' | 'custom'>('blind');
  const [selectedPlace, setSelectedPlace] = useState('海边散步');
  const [selectedWeather, setSelectedWeather] = useState('落日黄昏');
  const [selectedAtmosphere, setSelectedAtmosphere] = useState('心跳加速');
  const [selectedScene, setSelectedScene] = useState('初次约会');
  const [showDateLoading, setShowDateLoading] = useState(false);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [isPureMode, setIsPureMode] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: '' });

  // 真心话大冒险游戏状态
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

  const loadingTexts = [
    "陆沉收到了你的邀请...",
    "他似乎很开心，正在挑选出门的衣服...",
    "正在驱车前往约定的地点...",
    "他已经到了，正在路灯下等你..."
  ];

  useEffect(() => {
    let interval: any;
    if (showDateLoading) {
      interval = setInterval(() => {
        setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
      }, 2500);

      // 模拟加载完成
      setTimeout(() => {
        setShowDateLoading(false);
        setCurrentView('date_result');
        showToast("约会剧情已生成，即将开启...");
      }, 11000);
    } else {
      setLoadingTextIndex(0);
    }
    return () => clearInterval(interval);
  }, [showDateLoading]);
  
  const [moments, setMoments] = useState<Moment[]>([
    {
      id: '1',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop',
      nickname: '今天也要加油鸭',
      time: '15分钟前',
      content: '终于喝到了这周的第一杯奶茶，心情瞬间变好啦！✨',
      image: 'https://images.unsplash.com/photo-1544787210-2827448636b2?w=400&h=300&fit=crop',
      aiReply: {
        text: '少喝点冰的，胃会不舒服。不过看你这么开心，这次就不念叨你了。',
        isPending: false,
        isNew: false
      }
    },
    {
      id: '2',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop',
      nickname: '今天也要加油鸭',
      time: '2小时前',
      content: '杭州的春天真的好美，路边的花都开了。🌸',
      aiReply: {
        text: '春天确实很美，但花粉过敏的话要记得戴口罩。',
        isPending: false,
        isNew: true
      }
    }
  ]);
  const [showPublishSheet, setShowPublishSheet] = useState(false);
  const [showNewMessages, setShowNewMessages] = useState(false);
  const [showNewLetters, setShowNewLetters] = useState(false);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [currentActionMomentId, setCurrentActionMomentId] = useState<string | null>(null);
  const [currentSelectedMoment, setCurrentSelectedMoment] = useState<Moment | null>(null);
  const [newMomentText, setNewMomentText] = useState('');
  const [newMomentImage, setNewMomentImage] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [pendingClues, setPendingClues] = useState<Clue[]>([
    {
      id: '1',
      source: '偷看日记',
      text: '他在日记里写道：“如果那天我没有松开她的手，现在会不会不一样？”',
      triggerId: 'DIARY_001'
    },
    {
      id: '2',
      source: '深度追踪',
      text: '陆沉在画室对着一张旧电影票发呆了很久，票根上写着你的名字。',
      triggerId: 'TRACK_882'
    },
    {
      id: '3',
      source: '共同好友',
      text: '听他的助理说，他最近一直在打听你喜欢的那个品牌的新款。',
      triggerId: 'FRIEND_X'
    }
  ]);

  const showToast = (message: string) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 2500);
  };

  const handleTakeToChat = (clueId: string, triggerId: string) => {
    showToast(`系统已生成 Trigger_ID: ${triggerId}，正在隐藏带入主线聊天并发送引子...`);
    setTimeout(() => {
      setPendingClues(prev => prev.filter(c => c.id !== clueId));
    }, 2000);
  };

  const handlePurchase = () => {
    showToast("支付成功，正在为您链接 Ta 的当前时空...");
    setTimeout(() => {
      setShowPurchaseSheet(false);
      setTaMomentState('active');
    }, 1500);
  };

  const bannerMine = "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?q=80&w=1000&auto=format&fit=crop";

  return (
    <div className={`h-screen w-full flex items-center justify-center font-sans transition-all duration-700 overflow-hidden ${
      currentDomain === 'mine' 
        ? 'bg-gradient-to-br from-pink-100 via-purple-50 to-white' 
        : 'bg-gradient-to-br from-gray-900 via-indigo-950 to-black'
    }`}>
      <div id="app" className="max-w-[390px] w-full mx-auto h-[100dvh] sm:h-[844px] sm:my-8 sm:rounded-[40px] sm:border-[8px] sm:border-gray-900 shadow-2xl overflow-hidden relative flex flex-col bg-black">
        
        <AnimatePresence mode="wait">
          {currentView === 'home' ? (
            <motion.div 
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              {/* 1. 顶层壳页 (Shell) - Header */}
              <div 
                className="relative h-64 bg-cover bg-center shrink-0 transition-all duration-700"
                style={{ backgroundImage: `url(${bannerMine})` }}
              >
                {/* 顶部信息栏 */}
                <div className="absolute top-0 w-full flex justify-between p-4 z-50 text-white pt-14">
                  <ChevronLeft className="cursor-pointer active:scale-90 transition-transform" />
                  <span className="font-bold tracking-widest drop-shadow-md">羁绊空间</span>
                  <div className="flex gap-4">
                    <BookOpen 
                      className="cursor-pointer active:scale-90 transition-transform" 
                      onClick={() => setCurrentView('archive')} 
                    />
                    <Settings className="cursor-pointer active:scale-90 transition-transform" />
                  </div>
                </div>

                {/* 底部对齐的头像与文字区 */}
                <div className="absolute bottom-8 left-0 w-full px-4 flex justify-between items-end z-30">
                  {/* 左侧：双头像 Toggle */}
                  <div className="flex flex-col gap-1">
                    <div className="flex -space-x-4">
                      <motion.div 
                        onClick={() => setCurrentDomain('mine')}
                        animate={{ scale: currentDomain === 'mine' ? 1.1 : 0.9, opacity: currentDomain === 'mine' ? 1 : 0.6 }}
                        className="relative cursor-pointer z-20"
                      >
                        <div className={`w-14 h-14 rounded-full border-2 border-white overflow-hidden ${currentDomain === 'mine' ? 'ring-4 ring-pink-300/50' : ''}`}>
                          <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                      </motion.div>

                      <motion.div 
                        onClick={() => setCurrentDomain('ta')}
                        animate={{ scale: currentDomain === 'ta' ? 1.1 : 0.9, opacity: currentDomain === 'ta' ? 1 : 0.6 }}
                        className="relative cursor-pointer z-10"
                      >
                        <div className={`w-14 h-14 rounded-full border-2 border-white overflow-hidden relative ${currentDomain === 'ta' ? 'ring-4 ring-indigo-400/50' : ''}`}>
                          <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          {pendingClues.length > 0 && (
                            <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white rounded-full animate-pulse" />
                          )}
                        </div>
                      </motion.div>
                    </div>
                    <p className="text-pink-500 font-bold text-xs mt-1 drop-shadow-md">
                      【{currentDomain === 'mine' ? '我的空间' : 'Ta的隐秘角落'}】
                    </p>
                  </div>

                  {/* 右侧：文本块 */}
                  <div className="text-right drop-shadow-lg">
                    <p className="text-sm font-bold text-white">AI用户 & 陆沉</p>
                    <p className="text-gray-500 text-xs mt-1">相识 128 天</p>
                  </div>
                </div>
              </div>

              {/* 内容承载区容器 */}
              <div className="flex-1 overflow-y-auto no-scrollbar relative z-20 -mt-12">
                <div className={`rounded-t-3xl min-h-full px-4 pt-2 transition-all duration-700 shadow-lg ${
                  currentDomain === 'mine' ? 'bg-white pb-32' : 'min-h-screen bg-[#FFF9F9] pb-40'
                }`}>
                  <AnimatePresence mode="wait">
                  {currentDomain === 'mine' ? (
                    <motion.div 
                      key="mine-content"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-1"
                    >
                      {/* 功能切换行 */}
                      <div className="flex items-center justify-end">
                        <div className="flex flex-col items-center gap-1">
                          <button 
                            onClick={() => setCurrentView('message_board')}
                            className="w-10 h-10 rounded-full bg-white/60 backdrop-blur-md flex items-center justify-center shadow-sm text-pink-400 active:scale-90 transition-transform border border-white/40"
                          >
                            <span className="text-xl">💌</span>
                          </button>
                          <span className="text-[9px] text-white font-medium">情书</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {/* 优化后的数据卡片区 - 吸顶 */}
                        <div className="sticky top-0 z-30 -mx-4 px-4 py-2 bg-white/80 backdrop-blur-md border-b border-white/40 flex flex-col items-center space-y-2">
                          {/* 第一行：新回复 */}
                          <div 
                            onClick={() => setShowNewMessages(true)}
                            className="glass-card-mine w-44 h-11 rounded-xl flex items-center justify-center relative shadow-md cursor-pointer active:scale-95 transition-transform"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden">
                                <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=50&h=50&fit=crop" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </div>
                              <span className="text-xs font-bold text-gray-700">一条新回复</span>
                            </div>
                            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white shadow-sm">1</div>
                          </div>

                          {/* 第二行：新信件 */}
                          <div 
                            onClick={() => setShowNewLetters(true)}
                            className="bg-pink-100/80 w-44 h-11 rounded-xl flex items-center justify-center relative shadow-md cursor-pointer active:scale-95 transition-transform border border-pink-200/50"
                          >
                            <div className="flex items-center gap-2">
                              <Mail size={16} className="text-pink-500" />
                              <span className="text-xs font-bold text-pink-600">一封新信件</span>
                            </div>
                            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white shadow-sm">1</div>
                          </div>
                        </div>

                        {/* 朋友圈动态流 */}
                        <div className="space-y-4">
                          {moments.map((moment) => (
                            <motion.div 
                              key={moment.id}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => {
                                setCurrentSelectedMoment(moment);
                                setCurrentView('moment_detail');
                                // 清除红点
                                setMoments(prev => prev.map(m => 
                                  m.id === moment.id ? { ...m, aiReply: { ...m.aiReply, isNew: false } } : m
                                ));
                              }}
                              className="bg-white p-4 border-b border-gray-100 pb-4 mb-4 space-y-3 cursor-pointer relative"
                            >
                              <div className="flex gap-3">
                                <img src={moment.avatar} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                                <div className="flex-1">
                                  <div className="flex justify-between items-start">
                                    <h3 className="text-sm font-bold text-gray-800">{moment.nickname}</h3>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setCurrentActionMomentId(moment.id);
                                        setShowActionSheet(true);
                                      }}
                                      className="bg-gray-100 text-gray-500 px-2.5 py-1 rounded-md text-sm font-bold active:bg-gray-200 transition-colors"
                                    >
                                      <MoreHorizontal size={18} />
                                    </button>
                                  </div>
                                  <p className="text-sm text-gray-700 leading-relaxed mt-1">{moment.content}</p>
                                  
                                  {moment.image && (
                                    <img src={moment.image} className="w-full h-48 object-cover rounded-xl mt-3" referrerPolicy="no-referrer" />
                                  )}
                                  
                                  <p className="text-[10px] text-gray-400 mt-3">{moment.time}</p>

                                  {/* Ta 的反馈区 */}
                                  <div className="mt-4">
                                    {moment.aiReply.isPending ? (
                                      <div className="bg-gray-100/50 rounded-lg px-3 py-1.5 inline-block">
                                        <p className="text-[10px] text-gray-400">Ta 可能稍后看到</p>
                                      </div>
                                    ) : (
                                      <div className="bg-pink-50/50 rounded-xl p-3 flex gap-2 items-start border border-pink-100 relative">
                                        <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-6 h-6 rounded-full object-cover" referrerPolicy="no-referrer" />
                                        <div className="flex-1">
                                          <p className="text-xs text-gray-800">
                                            <span className="font-bold text-indigo-600">陆沉</span>：{moment.aiReply.text}
                                          </p>
                                        </div>
                                        {moment.aiReply.isNew && (
                                          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse border-2 border-white shadow-sm" />
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>

                      {/* 发动态 FAB - 已移至外部固定区域 */}
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="ta-content"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-6"
                    >
                      {/* 第一部分：顶层动态主卡 (Ta 的此刻) - 重构为婴儿粉色调 */}
                      <AnimatePresence mode="wait">
                        {taMomentState === 'unpaid' ? (
                          <motion.div 
                            key="unpaid"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            onClick={() => setShowPurchaseSheet(true)}
                            className="bg-pink-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-3xl p-6 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform min-h-[160px] flex flex-col justify-center"
                          >
                            <div className="flex justify-between items-start">
                              <div className="space-y-1">
                                <h3 className="text-lg font-bold text-pink-950 flex items-center gap-2">
                                  Ta 的此刻 <span className="text-[10px] bg-pink-400 text-white px-2 py-0.5 rounded-full">24h 深度追踪</span>
                                </h3>
                                <p className="text-xs text-pink-900/60">开通后可在 24 小时内查看 Ta 的状态变化...</p>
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
                            onClick={() => setCurrentView('moment')}
                            className="bg-pink-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-3xl p-6 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform min-h-[160px] flex flex-col justify-between"
                          >
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                                <span className="text-xs text-pink-950 font-bold tracking-wide">实时追踪中 · 陆沉</span>
                              </div>
                              <Sparkles size={16} className="text-pink-400 animate-pulse" />
                            </div>
                            <div className="space-y-3">
                              <p className="text-sm text-pink-950/90 leading-relaxed">
                                陆沉正在 <span className="text-pink-600 font-bold underline underline-offset-4">私人画室</span> 停留，似乎在构思新的作品...
                              </p>
                              <div className="flex justify-between items-end">
                                <p className="text-[10px] text-pink-900/40">今日已追踪 12 次 · 状态：稳定</p>
                                <div className="flex -space-x-2">
                                  {[1, 2, 3].map(i => (
                                    <div key={i} className="w-6 h-6 rounded-full border border-white bg-pink-50 overflow-hidden">
                                      <img src={`https://picsum.photos/seed/${i + 50}/50/50`} className="w-full h-full object-cover opacity-80" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div 
                            key="ended"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-pink-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-3xl p-6 relative overflow-hidden min-h-[160px] flex flex-col justify-center"
                          >
                            <div className="space-y-1 mb-4">
                              <h3 className="text-lg font-bold text-pink-950">Ta 的此刻 · 本轮追踪已结束</h3>
                              <p className="text-xs text-pink-900/50">查看这一天留下的快照，或重新开启新的 24h 追踪</p>
                            </div>
                            <div className="flex gap-3">
                              <button 
                                onClick={() => setCurrentView('archive')}
                                className="flex-1 py-3 bg-white/40 hover:bg-white/60 text-pink-950 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                              >
                                <History size={14} />
                                查看历史
                              </button>
                              <button 
                                onClick={() => {
                                  setTaMomentState('active');
                                  setCurrentView('moment');
                                }}
                                className="flex-1 py-3 bg-pink-400 hover:bg-pink-500 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                              >
                                <Zap size={14} />
                                再次开启
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* 第二部分：功能区 - 双子星宽卡片 */}
                      <div className="flex gap-3 mb-6">
                        <div 
                          onClick={() => setShowDateSheet(true)}
                          className="flex-1 bg-orange-50/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-xl p-5 active:scale-95 transition-transform cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 mb-3">
                            <Camera size={20} />
                          </div>
                          <h4 className="text-sm font-bold text-pink-950">和TA一起约会</h4>
                          <p className="text-[10px] text-gray-500 mt-1">创造你们的独家甜蜜回忆</p>
                        </div>
                        <div 
                          onClick={() => setShowGameSheet(true)}
                          className="flex-1 bg-purple-100/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-xl p-5 active:scale-95 transition-transform cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center text-purple-500 mb-3">
                            <Gamepad2 size={20} />
                          </div>
                          <h4 className="text-sm font-bold text-pink-950">小游戏</h4>
                          <p className="text-[10px] text-gray-500 mt-1">轻松互动，升温感情</p>
                        </div>
                      </div>

                      {/* 第三部分：【Ta的世界】双列网格布局 */}
                      <div className="space-y-4">
                        <div className="flex justify-between items-end px-1">
                          <h3 className="text-base font-bold text-pink-950">Ta 的世界</h3>
                          <span className="text-[10px] text-pink-900/50">探索Ta留下的隐秘痕迹</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 px-1 pb-32">
                          {[
                            { title: "TA的浏览器记录", desc: "TA私下都在偷偷看些什么", emoji: "🛒", badge: "今日上新" },
                            { title: "Ta的购物清单", desc: "那些没说出口的想法都藏在购物清单里", emoji: "✨", badge: "专属" },
                            { title: "Ta的深夜独白", desc: "今天的TA会有什么心事呢？", emoji: "💌", badge: "专属" },
                            { title: "Ta的社交小号", desc: "TA偷偷开了一个匿名小号在讨论些什么....", emoji: "🤫", badge: "专属" }
                          ].map((card, idx) => (
                            <div 
                              key={idx}
                              className="bg-gradient-to-br from-[#FFF9F5] to-white border border-orange-50/50 shadow-sm rounded-xl p-3 relative overflow-hidden flex flex-col justify-start min-h-[120px] active:scale-95 transition-transform cursor-pointer"
                            >
                              <div className="absolute top-0 right-0 bg-red-400 text-white text-[10px] px-2 py-0.5 rounded-bl-lg z-10">
                                {card.badge}
                              </div>
                              <h4 className="text-gray-800 font-bold text-sm mt-3 mb-1">{card.title}</h4>
                              <p className="text-gray-500 text-[10px] leading-relaxed">{card.desc}</p>
                              <div className="absolute bottom-1 right-1 opacity-20 blur-[0.5px] text-xl">
                                {card.emoji}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        ) : currentView === 'archive' ? (
            <motion.div 
              key="archive"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="flex-1 flex flex-col bg-gray-900 text-white"
            >
              <header className="px-4 pt-14 pb-4 flex items-center gap-4 border-b border-white/10">
                <button 
                  onClick={() => setCurrentView('home')}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 active:scale-90 transition-transform"
                >
                  <ChevronLeft size={20} />
                </button>
                <h1 className="text-lg font-bold">羁绊档案</h1>
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                <div className="flex gap-4 border-b border-white/10 pb-2">
                  <span className="text-sm font-bold border-b-2 border-indigo-500 pb-2">全部资产</span>
                  <span className="text-sm text-white/40">语音</span>
                  <span className="text-sm text-white/40">影像</span>
                  <span className="text-sm text-white/40">信件</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="aspect-[3/4] rounded-2xl bg-white/5 border border-white/10 flex flex-col p-3 gap-2">
                      <div className="flex-1 rounded-xl bg-black/40 overflow-hidden">
                        <img src={`https://picsum.photos/seed/${i + 20}/300/400`} className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" />
                      </div>
                      <p className="text-[10px] font-bold">回忆片段 #{i}</p>
                      <p className="text-[8px] opacity-40">2026.03.2{i}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : currentView === 'message_board' ? (
            <motion.div 
              key="message_board"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="flex-1 flex flex-col bg-white"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-pink-200/50 to-transparent h-60 pointer-events-none" />
              <header className="px-4 pt-14 pb-4 flex items-center justify-between relative z-10">
                <button 
                  onClick={() => setCurrentView('home')}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-md active:scale-90 transition-transform shadow-sm border border-white/40"
                >
                  <ChevronLeft size={20} className="text-gray-800" />
                </button>
                <h1 className="text-lg font-bold text-gray-800">我的情书</h1>
                <div className="w-10" />
              </header>

              <div className="flex-1 overflow-y-auto p-4 space-y-8 no-scrollbar relative z-10">
                {/* 输入卡 */}
                <div className="bg-[#FDFBF7] border border-orange-100/50 shadow-inner rounded-2xl p-5 space-y-4">
                  <textarea 
                    placeholder="此时此刻，想对陆沉说些什么？" 
                    className="w-full h-32 bg-transparent text-sm text-gray-700 outline-none resize-none placeholder:text-gray-300"
                  />
                  <div className="flex justify-end items-center">
                    <button 
                      onClick={() => showToast("已留言，Ta会在晚些时候回复...")}
                      className="px-6 py-2 bg-pink-400 text-white text-xs font-bold rounded-full shadow-lg shadow-pink-100 active:scale-95 transition-transform"
                    >
                      留言
                    </button>
                  </div>
                </div>

                {/* 留言流 */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-gray-400 ml-1">历史信件</h3>
                  
                  {/* Ta 的回信卡 */}
                  <motion.div 
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setCurrentView('message_detail')}
                    className="bg-white/90 backdrop-blur-md rounded-3xl p-5 shadow-md border border-pink-100 relative overflow-hidden cursor-pointer group"
                  >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-pink-100/30 rounded-full -mr-12 -mt-12 blur-2xl group-hover:bg-pink-200/40 transition-colors" />
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex gap-3">
                        <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
                        <div>
                          <h4 className="text-sm font-bold text-gray-800">陆沉</h4>
                          <p className="text-[10px] text-gray-400">今天 10:24</p>
                        </div>
                      </div>
                      <span className="text-[9px] px-2 py-0.5 bg-pink-50 text-pink-500 rounded-full font-bold border border-pink-100">NEW REPLY</span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                      看到了你早上的留言，杭州今天也降温了吗？记得多穿一点。关于你提到的那本画册，我已经帮你留意了...
                    </p>
                    <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
                      <span className="text-[10px] text-gray-400">点击查看完整回信</span>
                      <ChevronLeft size={14} className="text-pink-300 rotate-180" />
                    </div>
                  </motion.div>

                  {/* 用户留言卡 */}
                  <div className="bg-white/60 backdrop-blur-md rounded-3xl p-5 shadow-sm border border-white/40">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex gap-3">
                        <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
                        <div>
                          <h4 className="text-sm font-bold text-gray-800">今天也要加油鸭</h4>
                          <p className="text-[10px] text-gray-400">昨天 22:15</p>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      陆沉，今天在路边看到一朵开得很早的迎春花，突然就想到你了。你那边天气怎么样？
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'message_detail' ? (
            <motion.div 
              key="message_detail"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="flex-1 flex flex-col bg-white"
            >
              <header className="px-4 pt-14 pb-4 flex items-center justify-between border-b border-gray-50">
                <button 
                  onClick={() => setCurrentView('message_board')}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 active:scale-90 transition-transform"
                >
                  <ChevronLeft size={20} className="text-gray-800" />
                </button>
                <h1 className="text-lg font-bold text-gray-800">回信详情</h1>
                <button className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50">
                  <Settings size={18} className="text-gray-400" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-6 space-y-8 no-scrollbar">
                {/* 用户的原留言 */}
                <div className="space-y-3">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">我的留言</p>
                  <div className="bg-gray-50 rounded-2xl p-4 text-sm text-gray-600 leading-relaxed italic">
                    “陆沉，今天在路边看到一朵开得很早的迎春花，突然就想到你了。你那边天气怎么样？”
                  </div>
                </div>

                {/* Ta 的回信 */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-12 h-12 rounded-full object-cover border-2 border-pink-100 shadow-md" referrerPolicy="no-referrer" />
                    <div>
                      <h3 className="text-base font-bold text-gray-800">陆沉的回信</h3>
                      <p className="text-[10px] text-gray-400">今天 10:24 · 伦敦</p>
                    </div>
                  </div>

                  <div className="bg-[#FDFBF7] border border-orange-100 shadow-sm rounded-2xl p-6 relative">
                    <div className="absolute -top-2 -left-2 w-8 h-8 bg-pink-100/50 rounded-full blur-xl" />
                    <div className="text-sm text-gray-700 leading-loose space-y-4">
                      <p>看到了你早上的留言，杭州今天也降温了吗？记得多穿一点。</p>
                      <p>伦敦这边依然是阴天，不过刚才看到你提到的迎春花，我仿佛也能闻到春天的气息了。谢谢你愿意把这些细碎的美好分享给我。</p>
                      <p>关于你提到的那本画册，我已经帮你留意了。下次见面的时候，希望能亲手把它交给你。</p>
                      <p>照顾好自己，我很想你。</p>
                    </div>

                    {/* 情绪标签 */}
                    <div className="mt-8 flex gap-2">
                      <span className="px-3 py-1 bg-pink-50 text-pink-500 text-[10px] font-bold rounded-full"># 想念</span>
                      <span className="px-3 py-1 bg-indigo-50 text-indigo-500 text-[10px] font-bold rounded-full"># 期待见面</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 底部操作区 */}
              <div className="p-6 bg-white border-t border-gray-50 flex gap-4">
                <button 
                  onClick={() => showToast("已加入收藏夹")}
                  className="flex-1 py-4 bg-gray-50 text-gray-800 font-bold rounded-2xl active:scale-95 transition-transform flex items-center justify-center gap-2"
                >
                  <Bookmark size={18} />
                  收藏
                </button>
                <button 
                  onClick={() => showToast("已生成 Trigger_ID: MSG_REPLY_001，带入主线...")}
                  className="flex-[1.5] py-4 bg-pink-400 text-white font-bold rounded-2xl shadow-lg shadow-pink-100 active:scale-95 transition-transform flex items-center justify-center gap-2"
                >
                  <Zap size={18} />
                  带去聊天
                </button>
              </div>
            </motion.div>
          ) : currentView === 'date_result' ? (
            <motion.div
              key="date_result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full max-w-md mx-auto h-screen overflow-hidden bg-white"
            >
              {/* AVG 互动轻小说页面 */}
              {/* Z-index 1: 底层全局场景图 */}
              <div className="absolute inset-0 z-0 overflow-hidden">
                <motion.img 
                  src="https://picsum.photos/seed/date_scene/1080/1920"
                  animate={{ scale: isPureMode ? 1.05 : 1 }}
                  transition={{ duration: 1 }}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Z-index 2: 中层渐变遮罩 */}
              <motion.div 
                animate={{ opacity: isPureMode ? 0 : 1 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 z-[1] bg-gradient-to-b from-white/0 via-white/80 to-white pointer-events-none"
              />

              {/* Z-index 3: 内容滚动层 */}
              <div 
                className={`relative z-10 w-full h-full pt-[40vh] overflow-y-auto no-scrollbar transition-opacity duration-500 ${
                  isPureMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                <div className="px-6 pb-32 space-y-8">
                  {/* 基础信息 */}
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-white/40 backdrop-blur-md border border-white/40 rounded-full text-[10px] text-slate-600 font-medium">📍 {selectedPlace}</span>
                    <span className="px-3 py-1 bg-white/40 backdrop-blur-md border border-white/40 rounded-full text-[10px] text-slate-600 font-medium">☁️ {selectedWeather}</span>
                    <span className="px-3 py-1 bg-white/40 backdrop-blur-md border border-white/40 rounded-full text-[10px] text-slate-600 font-medium">✨ {selectedAtmosphere}</span>
                    <span className="px-3 py-1 bg-white/40 backdrop-blur-md border border-white/40 rounded-full text-[10px] text-slate-600 font-medium">🎭 {selectedScene}</span>
                  </div>

                  {/* 剧情流排版 A（旁白块） */}
                  <div className="relative pl-4 border-l border-purple-200/50">
                    <p className="text-slate-600 text-sm leading-loose tracking-wide">
                      晚风裹挟着海浪的咸湿气息吹过，路灯的光晕在微雨中被拉得很长。
                      你站在约定的地点，远远地看见那个熟悉的身影正从阴影中走来。
                      他今天穿了一件深灰色的风衣，领口微微竖起，显得比平时更加沉稳。
                    </p>
                  </div>

                  {/* 剧情流排版 B（对话卡片） */}
                  <div className="space-y-6">
                    <motion.div 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-white/60 backdrop-blur-lg border border-white/40 rounded-2xl p-4 shadow-sm max-w-[85%]"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                        <span className="text-xs font-bold text-slate-800">陆沉</span>
                        <div className="flex gap-0.5 items-center">
                          {[1, 2, 3].map(i => (
                            <motion.div 
                              key={i}
                              animate={{ height: [4, 10, 4] }}
                              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                              className="w-0.5 bg-purple-400 rounded-full"
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        “抱歉，让你久等了。刚才在路上看到这个，觉得你会喜欢，就耽搁了一会儿。”
                      </p>
                    </motion.div>

                    <div className="relative pl-4 border-l border-purple-200/50">
                      <p className="text-slate-600 text-sm leading-loose tracking-wide">
                        他递过来一个精致的小纸袋，里面散发着淡淡的哈密瓜清香。
                        你抬起头，正好撞进他那双温柔得近乎溺人的眼眸里。
                      </p>
                    </div>

                    <motion.div 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 }}
                      className="bg-white/60 backdrop-blur-lg border border-white/40 rounded-2xl p-4 shadow-sm max-w-[85%]"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                        <span className="text-xs font-bold text-slate-800">陆沉</span>
                        <Volume2 size={12} className="text-purple-400" />
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        “走吧，晚风有些凉，我们去前面那家店坐坐？”
                      </p>
                    </motion.div>
                  </div>

                  {/* 底部指引 */}
                  <div className="flex flex-col items-center gap-2 py-8">
                    <motion.div 
                      animate={{ y: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="text-purple-300"
                    >
                      ▼
                    </motion.div>
                    <span className="text-[10px] text-slate-400 tracking-widest">点击继续阅读</span>
                  </div>

                  {/* 短对话互动区 */}
                  <div className="pt-8 border-t border-slate-100 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-400 font-bold tracking-wider">剩余互动回合 10/10</span>
                      <Sparkles size={14} className="text-purple-300" />
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-3 flex items-center gap-3 border border-slate-100">
                      <input 
                        type="text" 
                        placeholder="输入你的回应..." 
                        className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-300"
                      />
                      <button className="w-8 h-8 rounded-full bg-purple-400 text-white flex items-center justify-center active:scale-90 transition-transform">
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Z-index 4: 顶层控件层 */}
              <div className="absolute inset-0 z-[50] pointer-events-none">
                {/* 正常模式按钮 */}
                {!isPureMode && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-4 left-4 z-50 pointer-events-auto">
                      <button 
                        onClick={() => setCurrentView('home')}
                        className="w-10 h-10 rounded-full bg-white/60 backdrop-blur-md border border-white/40 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <ArrowLeft size={20} className="text-slate-800" />
                      </button>
                    </div>
                    <div className="absolute top-4 right-4 z-50 pointer-events-auto">
                      <button 
                        onClick={() => setIsPureMode(true)}
                        className="w-10 h-10 rounded-full bg-white/60 backdrop-blur-md border border-white/40 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <Eye size={20} className="text-slate-800" />
                      </button>
                    </div>
                  </div>
                )}

                {/* 纯净全景模式 */}
                {isPureMode && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsPureMode(false)}
                    className="absolute inset-0 pointer-events-auto flex flex-col justify-between p-8"
                  >
                    <div /> {/* Spacer */}
                    <div className="flex flex-col items-center gap-12">
                      <div className="w-full flex justify-end">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            showToast("图片已保存至相册");
                          }}
                          className="px-6 py-3 bg-white/20 backdrop-blur-xl border border-white/30 rounded-full text-white text-sm font-bold flex items-center gap-2 active:scale-95 transition-transform"
                        >
                          <Download size={18} />
                          保存图片
                        </button>
                      </div>
                      <p className="text-white/60 text-xs tracking-widest animate-pulse text-center">单击屏幕任意处恢复阅读</p>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : currentView === 'game_truth_or_dare' ? (
            <motion.div
              key="game_truth_or_dare"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full max-w-md mx-auto h-screen overflow-hidden flex flex-col"
            >
              {/* 梦幻背景 */}
              <div className="absolute inset-0 bg-gradient-to-br from-amber-50/50 via-rose-50/50 to-purple-100/50 -z-10" />
              <div className="absolute top-1/4 -left-20 w-64 h-64 bg-pink-200/30 rounded-full blur-3xl" />
              <div className="absolute bottom-1/4 -right-20 w-64 h-64 bg-purple-200/30 rounded-full blur-3xl" />
              
              {/* 爱心粒子 */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(12)].map((_, i) => (
                  <div 
                    key={i} 
                    className="absolute text-pink-300/20 animate-float"
                    style={{ 
                      left: `${Math.random() * 100}%`, 
                      top: `${100 + Math.random() * 20}%`,
                      animationDelay: `${Math.random() * 10}s`,
                      fontSize: `${12 + Math.random() * 15}px`
                    }}
                  >
                    ❤️
                  </div>
                ))}
              </div>

              {/* 顶部操作区 */}
              <header className="absolute top-0 left-0 right-0 z-50 px-6 pt-14 pb-4 flex items-center justify-between">
                <button 
                  onClick={() => setCurrentView('home')}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/40 backdrop-blur-xl border border-white/40 shadow-sm active:scale-90 transition-transform"
                >
                  <ArrowLeft size={20} className="text-slate-800" />
                </button>
                
                <div className="px-4 py-1 bg-white/40 backdrop-blur-xl rounded-full border border-white/40 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase">Round {gameRound} / 5</span>
                </div>

                <button 
                  onClick={() => showToast("正在调取历史对局记录...")}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/40 backdrop-blur-xl border border-white/40 shadow-sm active:scale-90 transition-transform"
                >
                  <Clock size={20} className="text-slate-500" />
                </button>
              </header>

              {/* 游戏主舞台 */}
              <div className="flex-1 relative flex flex-col pt-24 pb-32">
                
                {/* 上半区 (Ta 的对峙区) */}
                <div className="flex-1 flex flex-col items-center justify-start pt-10 relative">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-full border-4 border-white/60 shadow-xl overflow-hidden backdrop-blur-md">
                      <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    
                    {/* Ta 的情绪反馈 */}
                    <AnimatePresence>
                      {showEmojiFeedback && (
                        <div className={`absolute -top-12 left-1/2 -translate-x-1/2 text-4xl ${gameWinner === 'ta' ? 'animate-scale-up-bounce' : 'animate-shake-fade'}`}>
                          {gameWinner === 'ta' ? '✨' : '💦'}
                        </div>
                      )}
                    </AnimatePresence>

                    {/* Ta 的骰子 */}
                    <div className={`absolute -bottom-2 -right-2 w-10 h-10 bg-white/80 backdrop-blur-xl rounded-xl shadow-lg border border-white/60 flex items-center justify-center text-2xl ${isDiceSpinning ? 'animate-spin-fast' : ''}`}>
                      {isDiceSpinning ? '🎲' : (
                        <>
                          {taDice === 1 && '⚀'}
                          {taDice === 2 && '⚁'}
                          {taDice === 3 && '⚂'}
                          {taDice === 4 && '⚃'}
                          {taDice === 5 && '⚄'}
                          {taDice === 6 && '⚅'}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Ta 的实时气泡 */}
                  <AnimatePresence>
                    {activeSpeaker === 'ta' && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.9 }}
                        className="absolute top-32 z-20 bg-white/50 backdrop-blur-xl shadow-xl shadow-rose-100/30 rounded-2xl p-4 max-w-[80%] border border-white/60"
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-1 flex gap-0.5 items-center shrink-0">
                            {[1, 2, 3].map(i => (
                              <motion.div 
                                key={i}
                                animate={{ height: [4, 12, 4] }}
                                transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                                className="w-0.5 bg-rose-400 rounded-full"
                              />
                            ))}
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed font-medium">
                            {currentDialogue}
                          </p>
                        </div>
                        {/* 气泡小尖角 */}
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white/50 backdrop-blur-xl rotate-45 border-l border-t border-white/60" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 桌面中轴线 (发牌区) */}
                <div className="h-40 relative flex items-center justify-center z-30">
                  <AnimatePresence>
                    {gameState !== 'rolling' && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0, y: 0 }}
                        animate={{ 
                          scale: 1, 
                          opacity: 1,
                          y: cardPosition === 'top' ? -150 : cardPosition === 'bottom' ? 150 : 0,
                          rotate: cardPosition === 'center' ? 0 : cardPosition === 'top' ? -5 : 5
                        }}
                        transition={{ type: 'spring', damping: 20, stiffness: 100 }}
                        className={`w-56 h-36 bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden ${
                          gameState === 'dealing' && cardPosition === 'top' ? 'animate-card-fly-ta' : 
                          gameState === 'dealing' && cardPosition === 'bottom' ? 'animate-card-fly-me' : ''
                        }`}
                      >
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-300 to-purple-300" />
                        <Sparkles size={16} className="text-rose-300 mb-3" />
                        <p className="text-slate-700 font-bold text-sm leading-relaxed">
                          {currentQuestion}
                        </p>
                        <div className="absolute bottom-3 right-4 opacity-10">
                          <Gamepad2 size={40} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 下半区 (我的对峙区) */}
                <div className="flex-1 flex flex-col items-center justify-end pb-10 relative">
                  {/* 我的实时气泡 */}
                  <AnimatePresence>
                    {activeSpeaker === 'me' && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.9 }}
                        className="absolute bottom-32 z-20 bg-white/50 backdrop-blur-xl shadow-xl shadow-rose-100/30 rounded-2xl p-4 max-w-[80%] border border-white/60"
                      >
                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                          {currentDialogue}
                        </p>
                        {/* 气泡小尖角 */}
                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white/50 backdrop-blur-xl rotate-45 border-r border-b border-white/60" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="relative">
                    <div className="w-20 h-20 rounded-full border-4 border-white/60 shadow-xl overflow-hidden backdrop-blur-md">
                      <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    
                    {/* 我的情绪反馈 */}
                    <AnimatePresence>
                      {showEmojiFeedback && (
                        <div className={`absolute -top-12 left-1/2 -translate-x-1/2 text-4xl ${gameWinner === 'me' ? 'animate-scale-up-bounce' : 'animate-shake-fade'}`}>
                          {gameWinner === 'me' ? '✨' : '💦'}
                        </div>
                      )}
                    </AnimatePresence>

                    {/* 我的骰子 */}
                    <div className={`absolute -top-2 -left-2 w-10 h-10 bg-white/80 backdrop-blur-xl rounded-xl shadow-lg border border-white/60 flex items-center justify-center text-2xl ${isDiceSpinning ? 'animate-spin-fast' : ''}`}>
                      {isDiceSpinning ? '🎲' : (
                        <>
                          {myDice === 1 && '⚀'}
                          {myDice === 2 && '⚁'}
                          {myDice === 3 && '⚂'}
                          {myDice === 4 && '⚃'}
                          {myDice === 5 && '⚄'}
                          {myDice === 6 && '⚅'}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* 操作控制台 */}
                <div className="absolute bottom-0 left-0 w-full z-[60] p-6 bg-gradient-to-t from-white/80 via-white/40 to-transparent backdrop-blur-sm">
                  <AnimatePresence mode="wait">
                    {gameState === 'rolling' ? (
                      <motion.button
                        key="roll"
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setIsDiceSpinning(true);
                          setGameState('dealing');
                          
                          setTimeout(() => {
                            setIsDiceSpinning(false);
                            const tDice = Math.floor(Math.random() * 6) + 1;
                            const mDice = Math.floor(Math.random() * 6) + 1;
                            setTaDice(tDice);
                            setMyDice(mDice);
                            
                            const winner = tDice >= mDice ? 'ta' : 'me';
                            setGameWinner(winner);
                            setShowEmojiFeedback(true);

                            setTimeout(() => {
                              setShowEmojiFeedback(false);
                              if (winner === 'ta') {
                                setActiveSpeaker('ta');
                                setCurrentDialogue("既然我赢了，那就选真心话吧。");
                                setCardPosition('bottom');
                                setGameState('answering');
                              } else {
                                setActiveSpeaker('me');
                                setCurrentDialogue("我赢了！我要问你一个问题。");
                                setCardPosition('top');
                                setGameState('answering');
                                setCurrentQuestion("你最喜欢的季节是什么？");
                              }
                            }, 1500);
                          }, 1200);
                        }}
                        className="w-full h-14 bg-[#FF69B4] text-white font-black text-lg rounded-full shadow-xl shadow-rose-200 active:scale-95 transition-all flex items-center justify-center gap-3"
                      >
                        <Zap size={24} className="fill-white" />
                        摇骰子！
                      </motion.button>
                    ) : (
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
                            placeholder={cardPosition === 'bottom' ? "输入你的真心话回答..." : "输入你的追问..."}
                            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 px-2"
                          />
                        </div>
                        <button 
                          onClick={() => {
                            if (!userAnswer) return;
                            setActiveSpeaker('me');
                            setCurrentDialogue(userAnswer);
                            setUserAnswer('');
                            setGameState('reacting');
                            
                            setTimeout(() => {
                              setActiveSpeaker('ta');
                              if (cardPosition === 'bottom') {
                                setCurrentDialogue("原来是这样... 感觉更了解你一点了。");
                              } else {
                                setCurrentDialogue("我最喜欢的季节是秋天，因为那时候的阳光最温柔。");
                              }
                              
                              setTimeout(() => {
                                if (gameRound >= 5) {
                                  setCurrentView('game_settlement');
                                } else {
                                  setGameState('rolling');
                                  setGameRound(prev => prev + 1);
                                  setActiveSpeaker('ta');
                                  setCurrentDialogue("下一轮开始咯，准备好！");
                                  setCardPosition('center');
                                  setGameWinner(null);
                                }
                              }, 3000);
                            }, 2000);
                          }}
                          className="w-12 h-12 rounded-full bg-[#FF69B4] text-white flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                        >
                          <Send size={20} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'game_settlement' ? (
            <motion.div
              key="game_settlement"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full max-w-md mx-auto h-screen overflow-hidden flex flex-col items-center justify-center"
            >
              {/* 梦幻背景 */}
              <div className="absolute inset-0 bg-gradient-to-br from-amber-50/50 via-rose-50/50 to-purple-100/50 -z-10" />
              <div className="absolute top-1/4 -left-20 w-64 h-64 bg-pink-200/30 rounded-full blur-3xl" />
              <div className="absolute bottom-1/4 -right-20 w-64 h-64 bg-purple-200/30 rounded-full blur-3xl" />
              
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
                <div className="w-[320px] bg-[#FFFDF9] rounded-2xl shadow-2xl flex flex-col relative overflow-hidden">
                  {/* 侧边羁绊信息 */}
                  <div className="absolute left-3 top-12 [writing-mode:vertical-lr] flex items-center gap-2">
                    <span className="text-[9px] font-bold text-slate-400 tracking-[0.2em] uppercase">Bond Collection</span>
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
                      <span className="absolute -top-4 -left-4 text-3xl text-rose-100 font-serif">“</span>
                      <p className="text-slate-700 font-serif italic text-base leading-relaxed px-2">
                        原来他也会因为我没回消息而胡思乱想...
                      </p>
                      <span className="absolute -bottom-4 -right-4 text-3xl text-rose-100 font-serif">”</span>
                    </div>
                  </div>

                  {/* 对话快照 */}
                  <div className="mx-6 mb-6 p-4 bg-slate-50/50 rounded-xl border border-slate-100/50">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-rose-200 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-400 mb-0.5 uppercase tracking-tighter">Question</p>
                          <p className="text-[11px] text-slate-600 font-medium">你最近一次感到心动是什么时候？</p>
                        </div>
                      </div>
                      <div className="w-full h-[1px] bg-slate-100" />
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-purple-200 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-400 mb-0.5 uppercase tracking-tighter">Answer</p>
                          <p className="text-[11px] text-slate-600 font-medium italic">“就在刚才，看你认真摇骰子的时候。”</p>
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
                      <span className="text-[8px] font-mono text-slate-400 tracking-widest">.1263 056 86 [0171]</span>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-[14px] font-serif text-slate-300 italic">1.0 - 1.6</p>
                    </div>

                    {/* 情感邮戳 */}
                    <motion.div 
                      initial={{ scale: 3, opacity: 0, rotate: -45 }}
                      animate={{ scale: 1, opacity: 0.6, rotate: -20 }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                      className="absolute right-4 bottom-4 w-20 h-20 border-4 border-rose-400/40 rounded-full flex items-center justify-center pointer-events-none"
                    >
                      <div className="w-16 h-16 border border-rose-400/30 rounded-full flex items-center justify-center flex-col">
                        <span className="text-[10px] text-rose-500 font-black tracking-widest uppercase">Collected</span>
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
                  onClick={() => {
                    showToast("已将羁绊卡片同步至聊天对话");
                    setCurrentView('home');
                  }}
                  className="w-full h-14 bg-[#FF69B4] text-white font-bold rounded-full shadow-xl shadow-rose-200 flex items-center justify-center gap-2"
                >
                  <MessageCircle size={20} />
                  带去聊天
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setGameRound(1);
                    setGameState('rolling');
                    setCurrentView('game_truth_or_dare');
                  }}
                  className="w-full h-14 bg-white/60 backdrop-blur-xl text-slate-600 font-bold rounded-full border border-white/60 shadow-lg flex items-center justify-center gap-2"
                >
                  <Plus size={20} />
                  再玩一次
                </motion.button>
              </div>
            </motion.div>
          ) : currentView === 'moment_detail' ? (
            <motion.div 
              key="moment_detail"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="flex-1 flex flex-col bg-white"
            >
              <header className="px-4 pt-14 pb-4 flex items-center gap-4 border-b border-gray-50">
                <button 
                  onClick={() => setCurrentView('home')}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 active:scale-90 transition-transform"
                >
                  <ChevronLeft size={20} className="text-gray-800" />
                </button>
                <h1 className="text-lg font-bold text-gray-800">动态详情</h1>
              </header>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
                {currentSelectedMoment && (
                  <>
                    <div className="flex gap-4">
                      <img src={currentSelectedMoment.avatar} className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
                      <div className="flex-1">
                        <h3 className="text-base font-bold text-gray-800">{currentSelectedMoment.nickname}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">{currentSelectedMoment.time}</p>
                      </div>
                    </div>
                    
                    <p className="text-base text-gray-700 leading-relaxed">{currentSelectedMoment.content}</p>
                    
                    {currentSelectedMoment.image && (
                      <img src={currentSelectedMoment.image} className="w-full rounded-2xl shadow-sm" referrerPolicy="no-referrer" />
                    )}

                    <div className="pt-8 border-t border-gray-50">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Ta 的反馈</h4>
                      {currentSelectedMoment.aiReply.isPending ? (
                        <div className="py-8 text-center">
                          <p className="text-sm text-gray-400 italic">Ta 可能正在忙，晚点就会看到啦...</p>
                        </div>
                      ) : (
                        <div className="bg-pink-50/50 rounded-2xl p-4 flex gap-3 items-start border border-pink-100">
                          <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-bold text-gray-800">陆沉</span>
                              <span className="text-[10px] text-gray-400">刚刚</span>
                            </div>
                            <p className="text-sm text-gray-700 leading-relaxed">{currentSelectedMoment.aiReply.text}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {currentSelectedMoment && !currentSelectedMoment.aiReply.isPending && (
                <div className="p-6 bg-white border-t border-gray-50">
                  <button 
                    onClick={() => showToast("已生成 Trigger_ID: MOMENT_CHAT_001，带入主线...")}
                    className="w-full py-4 bg-pink-500 text-white font-bold rounded-full shadow-lg shadow-pink-100 active:scale-95 transition-transform flex items-center justify-center gap-2"
                  >
                    <MessageCircle size={18} />
                    带去聊天
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="moment"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="flex-1 flex flex-col bg-white"
            >
              <header className="px-4 pt-14 pb-4 flex items-center justify-between border-b border-slate-50">
                <button 
                  onClick={() => setCurrentView('home')}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 active:scale-90 transition-transform"
                >
                  <ChevronLeft size={20} className="text-slate-800" />
                </button>
                <h1 className="text-lg font-bold text-slate-800">Ta 的此刻</h1>
                <div className="w-10" />
              </header>

              <div className="flex-1 overflow-y-auto no-scrollbar">
                {/* 1. 顶部 Hero：【全生命体征同频卡片】 */}
                <div className="relative px-6 pt-6 pb-4 bg-gradient-to-b from-pink-50 to-white overflow-hidden">
                  {/* 【动态微气候】动效 */}
                  <div className="absolute inset-0 pointer-events-none">
                    {[...Array(6)].map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ y: 100, x: Math.random() * 300, opacity: 0 }}
                        animate={{ 
                          y: [-20, -200], 
                          opacity: [0, 0.4, 0],
                          x: (Math.random() * 300) + (Math.sin(i) * 20)
                        }}
                        transition={{ duration: 6 + Math.random() * 4, repeat: Infinity, delay: i * 1.2 }}
                        className="absolute w-3 h-3 bg-pink-200/40 rounded-full blur-[2px]"
                      />
                    ))}
                  </div>

                  {/* 白色毛玻璃圆角卡片 */}
                  <div className="relative z-10 bg-white/80 backdrop-blur-md rounded-3xl border border-pink-100 shadow-xl shadow-pink-100/50 p-5">
                    <div className="flex items-start gap-4">
                      {/* 左侧：图标框 */}
                      <div className="bg-slate-100 rounded-lg p-2.5 flex items-center justify-center">
                        <Heart size={24} className="text-pink-500 animate-pulse fill-pink-500" />
                      </div>

                      {/* 中部与右侧布局 */}
                      <div className="flex-1 grid grid-cols-2 gap-y-4">
                        {/* 中部上方：实时状态 */}
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">实时状态 / STATUS</p>
                          <p className="text-base font-bold text-purple-600">甜蜜愉悦</p>
                        </div>

                        {/* 右侧上方：心率 */}
                        <div className="space-y-0.5 text-right">
                          <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">心率 / HR</p>
                          <p className="text-base font-bold text-pink-500">75 <span className="text-[10px]">BPM</span></p>
                        </div>

                        {/* 中部下方：能量储备 */}
                        <div className="space-y-1.5 pr-2">
                          <div className="flex justify-between items-center">
                            <p className="text-[9px] text-slate-500 font-bold tracking-wider uppercase">能量储备 / ENERGY</p>
                            <span className="text-[9px] font-bold text-slate-600">85%</span>
                          </div>
                          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-pink-300 to-pink-400 rounded-full" style={{ width: '85%' }} />
                          </div>
                        </div>

                        {/* 右侧下方：心理压力 */}
                        <div className="space-y-1.5 pl-2">
                          <div className="flex justify-between items-center">
                            <p className="text-[9px] text-slate-500 font-bold tracking-wider uppercase">心理压力 / STRESS</p>
                            <span className="text-[9px] font-bold text-slate-600">12%</span>
                          </div>
                          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-purple-300 to-purple-400 rounded-full" style={{ width: '12%' }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. 中部：期待值管理 */}
                <div className="px-6 py-4">
                  <div className="bg-slate-50 rounded-full py-2.5 px-4 flex items-center justify-center border border-slate-100">
                    <span className="text-[11px] text-slate-500 font-medium tracking-wide">
                      距离下一次深度追踪掉落还有：<span className="text-purple-500 font-bold tabular-nums">02:15:30</span>
                    </span>
                  </div>
                </div>

                {/* 3. 下部：足迹流时间线 */}
                <div className="px-6 pb-12 relative">
                  {/* 纵向细线 */}
                  <div className="absolute left-[33px] top-0 bottom-0 w-px bg-slate-200" />

                  <div className="space-y-8 relative">
                    {/* 节点分类 1：已生成的追踪节点 (未读) */}
                    <div className="flex gap-4 items-start">
                      <div className="relative z-10 w-4 h-4 rounded-full bg-purple-500 border-4 border-white shadow-sm mt-5" />
                      <motion.div 
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowTrackingResult(true)}
                        className="flex-1 bg-white rounded-2xl p-3 flex gap-3 border border-pink-300 shadow-md shadow-pink-100 relative cursor-pointer"
                      >
                        {/* 未读红点 */}
                        <div className="bg-red-500 w-3 h-3 rounded-full absolute -top-1 -right-1 border-2 border-white" />
                        
                        {/* 拍立得缩略图 */}
                        <div className="w-16 h-20 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
                          <img src="https://picsum.photos/seed/moment1/200/300" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                        
                        <div className="flex-1 py-1">
                          <p className="text-[10px] text-slate-400 font-bold">12:30 捕获到一段行程记录</p>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">陆沉正在 <span className="font-bold text-slate-800">私人画室</span> 停留，似乎在构思新的作品...</p>
                        </div>
                      </motion.div>
                    </div>

                    {/* 节点分类 1：已生成的追踪节点 (已读) */}
                    <div className="flex gap-4 items-start">
                      <div className="relative z-10 w-4 h-4 rounded-full bg-purple-400 border-4 border-white shadow-sm mt-5" />
                      <div className="flex-1 bg-white rounded-2xl p-3 flex gap-3 border border-slate-100 relative">
                        {/* 拍立得缩略图 */}
                        <div className="w-16 h-20 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 border-2 border-white shadow-sm opacity-80">
                          <img src="https://picsum.photos/seed/moment2/200/300" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                        
                        <div className="flex-1 py-1">
                          <p className="text-[10px] text-slate-400">09:15 捕获到一段行程记录</p>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">陆沉结束了晨跑，正在寓所露台小憩。</p>
                        </div>
                      </div>
                    </div>

                    {/* 节点分类 2：下一个未来待生成的节点 */}
                    <div className="flex gap-4 items-center">
                      <div className="relative z-10 w-4 h-4 rounded-full border-2 border-dashed border-slate-300 bg-white ml-0.5" />
                      <p className="text-xs text-slate-400 font-medium">预计 19:30 开启下一次同步</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 约会加载过渡页 (Date Loading) */}
        <AnimatePresence>
          {showDateLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-white/40 backdrop-blur-3xl"
            >
              {/* 背景光晕游走 */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <motion.div 
                  animate={{ 
                    x: [0, 100, -50, 0],
                    y: [0, -100, 50, 0],
                    scale: [1, 1.2, 0.8, 1]
                  }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-200/30 rounded-full blur-[100px]"
                />
                <motion.div 
                  animate={{ 
                    x: [0, -120, 80, 0],
                    y: [0, 150, -100, 0],
                    scale: [1, 0.9, 1.3, 1]
                  }}
                  transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                  className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-purple-200/30 rounded-full blur-[120px]"
                />
              </div>

              {/* 视觉中心元素：心跳雷达 */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  {/* 雷达波纹 */}
                  {[1, 2, 3].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0.5, opacity: 0.8 }}
                      animate={{ scale: 2, opacity: 0 }}
                      transition={{ 
                        duration: 2, 
                        repeat: Infinity, 
                        delay: i * 0.6,
                        ease: "easeOut"
                      }}
                      className="absolute w-full h-full rounded-full border-2 border-purple-300 drop-shadow-xl"
                    />
                  ))}
                  
                  {/* 中心发光点/心跳核心 */}
                  <motion.div 
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                    className="relative w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full shadow-[0_0_30px_rgba(168,85,247,0.5)] flex items-center justify-center"
                  >
                    <Heart size={32} className="text-white fill-white" />
                  </motion.div>
                </div>

                {/* 动态文案轮播 */}
                <div className="mt-12 h-8 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={loadingTextIndex}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.5 }}
                      className="text-purple-600 text-lg font-medium tracking-wide text-center"
                    >
                      {loadingTexts[loadingTextIndex]}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 深度追踪结果视图 (Deep Tracking Result) */}
        <AnimatePresence>
          {showTrackingResult && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[110] flex flex-col items-center justify-center p-6 overflow-hidden backdrop-blur-2xl bg-white/50"
            >
              <div className="w-full max-w-sm flex flex-col items-center space-y-8">
                {/* 1. 视觉中心：拍立得私密快照 */}
                <motion.div 
                  initial={{ y: 40, opacity: 0, rotate: 0 }}
                  animate={{ y: 0, opacity: 1, rotate: -2 }}
                  transition={{ type: "spring", damping: 15 }}
                  className="bg-white shadow-2xl rounded-sm p-3 pb-12 relative w-full aspect-[4/5] max-w-[280px]"
                >
                  <div className="w-full h-full bg-slate-100 rounded-sm overflow-hidden relative">
                    <img 
                      src="https://picsum.photos/seed/garage/600/800" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer" 
                    />
                    
                    {/* 内嵌心声气泡 */}
                    <motion.div 
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.5 }}
                      className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm border border-pink-50 rounded-lg p-2.5 shadow-sm"
                    >
                      <p className="text-[11px] text-purple-900 leading-relaxed font-medium italic">
                        “不知道贝贝今天过得怎么样？好想听听她的声音！！！这个哈密瓜是她爱吃的买回去等她下次来吃”
                      </p>
                    </motion.div>
                  </div>
                </motion.div>

                {/* 2. 信息沉淀卡片 (Info Card) */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="bg-white/80 backdrop-blur-md rounded-2xl p-5 shadow-sm border border-slate-100 w-full space-y-4"
                >
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-50 flex items-center justify-center text-purple-400">
                        <Activity size={14} />
                      </div>
                      <p className="text-xs text-slate-700">
                        <span className="font-bold">现在在做什么：</span>刚停好车，去超市
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-50 flex items-center justify-center text-purple-400">
                        <MapPin size={14} />
                      </div>
                      <p className="text-xs text-slate-700">
                        <span className="font-bold">所处环境：</span>空旷的地下车库
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-50 flex items-center justify-center text-purple-400">
                        <Briefcase size={14} />
                      </div>
                      <p className="text-xs text-slate-700">
                        <span className="font-bold">随身物品：</span>一杯刚买的冰美式，一把车钥匙
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-50 flex items-center justify-center text-purple-400">
                        <Clock size={14} />
                      </div>
                      <p className="text-xs text-slate-700">
                        <span className="font-bold">捕获时间：</span>14:25
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* 3. 底部操作条 */}
                <div className="w-full space-y-3 pt-4">
                  <button 
                    onClick={() => {
                      setShowTrackingResult(false);
                      showToast("已生成 Trigger_ID: TRACK_REPLY_001，带入主线...");
                    }}
                    className="w-full py-4 bg-gradient-to-r from-purple-400 to-pink-400 text-white font-bold rounded-2xl shadow-lg shadow-pink-200/50 active:scale-95 transition-transform flex items-center justify-center gap-2"
                  >
                    <MessageCircle size={18} />
                    带去聊天
                  </button>
                  <button 
                    onClick={() => setShowTrackingResult(false)}
                    className="w-full py-2 text-slate-400 text-sm font-medium active:opacity-60 transition-opacity"
                  >
                    收起追踪记录
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 和TA一起约会抽屉 (Date Sheet) */}
        <AnimatePresence>
          {showDateSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowDateSheet(false)}
                className="absolute inset-0 bg-black/40 z-[100] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 h-[66vh] bg-white rounded-t-[32px] z-[110] flex flex-col shadow-2xl overflow-hidden"
              >
                {/* 顶部标题 */}
                <header className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-slate-50">
                  <button 
                    onClick={() => setShowDateSheet(false)}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 active:scale-90 transition-transform"
                  >
                    <ChevronLeft size={20} className="text-slate-800" />
                  </button>
                  <h3 className="text-lg font-bold text-slate-800">和陆沉一起约会</h3>
                  <button className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50">
                    <BookOpen size={18} className="text-slate-400" />
                  </button>
                </header>

                <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
                  {/* 卡片 A【Ta 的心动盲盒】 */}
                  <motion.div
                    onClick={() => setDateOption('blind')}
                    className={`relative p-5 rounded-2xl border-2 transition-all cursor-pointer overflow-hidden ${
                      dateOption === 'blind' 
                        ? 'border-purple-200 bg-purple-50/30' 
                        : 'border-slate-100 bg-white'
                    }`}
                  >
                    {dateOption === 'blind' && (
                      <div className="absolute inset-0 bg-gradient-to-br from-pink-100/20 to-purple-100/20 pointer-events-none" />
                    )}
                    <div className="flex items-center gap-4 relative z-10">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        dateOption === 'blind' ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-400'
                      }`}>
                        <Gift size={24} />
                      </div>
                      <div className="flex-1">
                        <h4 className={`text-sm font-bold ${dateOption === 'blind' ? 'text-purple-900' : 'text-slate-700'}`}>把今天交给他</h4>
                        <p className="text-[11px] text-purple-400/80 mt-0.5">让他带你去他一直想去的地方...</p>
                      </div>
                    </div>
                  </motion.div>

                  {/* 卡片 B【我的专属企划】 */}
                  <div className="space-y-4">
                    <motion.div
                      onClick={() => setDateOption('custom')}
                      className={`p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                        dateOption === 'custom' 
                          ? 'border-purple-200 bg-white' 
                          : 'border-slate-100 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          dateOption === 'custom' ? 'bg-pink-100 text-pink-600' : 'bg-slate-100 text-slate-400'
                        }`}>
                          <Settings size={24} />
                        </div>
                        <div className="flex-1">
                          <h4 className={`text-sm font-bold ${dateOption === 'custom' ? 'text-pink-900' : 'text-slate-700'}`}>我想自己安排</h4>
                        </div>
                      </div>
                    </motion.div>

                    {/* 卡片 B 展开项 */}
                    <AnimatePresence>
                      {dateOption === 'custom' && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden space-y-5 px-1"
                        >
                          {/* 📍 想去哪儿 */}
                          <div className="space-y-2">
                            <p className="text-[11px] text-slate-400 flex items-center gap-1">
                              <MapPin size={12} /> 想去哪儿
                            </p>
                            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                              {['海边散步', '深夜便利店', '私人影院', '艺术展厅', '自定义'].map((tag) => (
                                <button
                                  key={tag}
                                  onClick={() => setSelectedPlace(tag)}
                                  className={`px-4 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    selectedPlace === tag 
                                      ? 'bg-gradient-to-r from-purple-400 to-pink-400 text-white' 
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* ☁️ 天气时间 */}
                          <div className="space-y-2">
                            <p className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Cloud size={12} /> 天气时间
                            </p>
                            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                              {['落日黄昏', '微雨', '午后阳光', '星空之下', '自定义'].map((tag) => (
                                <button
                                  key={tag}
                                  onClick={() => setSelectedWeather(tag)}
                                  className={`px-4 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    selectedWeather === tag 
                                      ? 'bg-gradient-to-r from-purple-400 to-pink-400 text-white' 
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* 🎭 约会情景 */}
                          <div className="space-y-2">
                            <p className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Heart size={12} /> 约会情景
                            </p>
                            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                              {['初次约会', '纪念日庆祝', '周末散步', '意外相遇', '浪漫晚餐', '自定义'].map((tag) => (
                                <button
                                  key={tag}
                                  onClick={() => setSelectedScene(tag)}
                                  className={`px-4 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    selectedScene === tag 
                                      ? 'bg-gradient-to-r from-purple-400 to-pink-400 text-white' 
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* ✨ 想要氛围 */}
                          <div className="space-y-2">
                            <p className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Sparkles size={12} /> 想要氛围
                            </p>
                            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                              {['心跳加速', '轻松治愈', '试探拉扯', '浪漫告白', '自定义'].map((tag) => (
                                <button
                                  key={tag}
                                  onClick={() => setSelectedAtmosphere(tag)}
                                  className={`px-4 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    selectedAtmosphere === tag 
                                      ? 'bg-gradient-to-r from-purple-400 to-pink-400 text-white' 
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* 底部固定操作条 */}
                <div className="p-6 bg-white border-t border-slate-50">
                  <button 
                    onClick={() => {
                      setShowDateSheet(false);
                      setShowDateLoading(true);
                    }}
                    className="w-full py-4 bg-pink-400 text-white font-bold rounded-2xl shadow-lg shadow-pink-100 active:scale-95 transition-transform"
                  >
                    {dateOption === 'blind' ? '开启未知惊喜' : '发送约会邀请'}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 待回聊线索抽屉 */}        <AnimatePresence>
          {isSheetOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSheetOpen(false)}
                className="absolute inset-0 bg-black/60 z-[60] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 bg-gray-900 rounded-t-[32px] z-[70] px-6 pt-4 pb-12 shadow-2xl"
              >
                <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-6" />
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white">待回聊线索</h3>
                  <span className="text-xs text-gray-500">共 {pendingClues.length} 条未处理</span>
                </div>

                <div className="space-y-4 max-h-[400px] overflow-y-auto no-scrollbar">
                  {pendingClues.map((clue) => (
                    <div key={clue.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 border-l-4 border-indigo-500">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full font-bold">{clue.source}</span>
                        <span className="text-[10px] text-gray-500">ID: {clue.triggerId}</span>
                      </div>
                      <p className="text-sm text-white/90 mb-4 leading-relaxed">{clue.text}</p>
                      <button 
                        onClick={() => handleTakeToChat(clue.id, clue.triggerId)}
                        className="w-full py-2.5 bg-white text-gray-900 text-xs font-bold rounded-xl active:scale-95 transition-transform flex items-center justify-center gap-2"
                      >
                        <Send size={14} />
                        带去聊天
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 新增记账抽屉 */}
        <AnimatePresence>
          {showAddRecordSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddRecordSheet(false)}
                className="absolute inset-0 bg-black/60 z-[60] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[40px] z-[70] p-8 pb-12"
              >
                <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8" />
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold text-gray-800">记一笔</h2>
                  <button 
                    onClick={() => setShowAddRecordSheet(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    取消
                  </button>
                </div>

                <div className="space-y-8">
                  {/* 金额输入 */}
                  <div className="text-center">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">输入金额</p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-2xl font-bold text-gray-400">¥</span>
                      <input 
                        type="number" 
                        placeholder="0.00"
                        className="text-5xl font-bold text-gray-800 w-48 text-center outline-none bg-transparent placeholder:text-gray-100"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* 分类选择 */}
                  <div className="space-y-4">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">选择分类</p>
                    <div className="grid grid-cols-4 gap-4">
                      {[
                        { icon: Utensils, label: '餐饮', color: 'bg-orange-100 text-orange-500' },
                        { icon: ShoppingBag, label: '购物', color: 'bg-blue-100 text-blue-500' },
                        { icon: Car, label: '交通', color: 'bg-green-100 text-green-500' },
                        { icon: Coffee, label: '零食', color: 'bg-pink-100 text-pink-500' },
                        { icon: Wallet, label: '收入', color: 'bg-indigo-100 text-indigo-500' },
                        { icon: Trash2, label: '其他', color: 'bg-gray-100 text-gray-500' }
                      ].map((cat, i) => (
                        <button key={i} className="flex flex-col items-center gap-2 group">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all group-active:scale-90 ${cat.color} ${i === 0 ? 'ring-2 ring-offset-2 ring-orange-400' : ''}`}>
                            <cat.icon size={24} />
                          </div>
                          <span className="text-[10px] font-bold text-gray-500">{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 备注输入 */}
                  <div className="bg-gray-50 rounded-2xl p-4 flex items-center gap-3">
                    <Paperclip size={18} className="text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="添加备注..." 
                      className="flex-1 bg-transparent text-sm text-gray-700 outline-none"
                    />
                  </div>

                  {/* 保存按钮 */}
                  <button 
                    onClick={() => {
                      setShowAddRecordSheet(false);
                      showToast("记账成功！陆沉已经收到了你的开销提醒。");
                    }}
                    className="w-full py-5 bg-gray-900 text-white font-bold rounded-2xl shadow-xl shadow-gray-200 active:scale-[0.98] transition-transform"
                  >
                    保存记录
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 购买面板 (Purchase Bottom Sheet) - 重构为半屏悬念感弹窗 */}
        <AnimatePresence>
          {showPurchaseSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowPurchaseSheet(false)}
                className="absolute inset-0 bg-black/40 z-[80] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-b from-pink-50/95 to-purple-50/95 backdrop-blur-2xl rounded-t-[40px] z-[90] px-8 pt-4 pb-12 shadow-2xl border-t border-white/40 overflow-hidden"
              >
                {/* 顶部指示条 */}
                <div className="w-12 h-1.5 bg-purple-200/50 rounded-full mx-auto mb-6" />

                {/* 视觉背景：制造悬念的朦胧感 */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-10">
                  <motion.div 
                    animate={{ 
                      scale: [1, 1.2, 1],
                      opacity: [0.3, 0.5, 0.3]
                    }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                    className="w-64 h-64 bg-purple-300/30 rounded-full blur-[80px]"
                  />
                </div>

                <div className="flex flex-col items-center w-full">
                  {/* 跳动的文字 */}
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="mb-6"
                  >
                    <span className="text-purple-400 font-bold tracking-widest text-[10px]">
                      ✨ 正在感知 Ta 的当前频段...
                    </span>
                  </motion.div>

                  {/* 权益说明卡 */}
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white/60 backdrop-blur-md border border-white/60 shadow-xl shadow-purple-100/30 rounded-3xl p-5 w-full space-y-4"
                  >
                    <h3 className="text-lg font-bold text-slate-800 text-center">开启全天候心跳同频</h3>
                    
                    <div className="space-y-4">
                      {[
                        "随时查看 Ta 的 24h 实时状态信标。",
                        "包含 3 次【深度追踪】机会，获取私密视角快照。",
                        "追踪记录自动收录至专属羁绊档案。"
                      ].map((item, i) => (
                        <div key={i} className="flex gap-3 items-start">
                          <div className="mt-1 w-4 h-4 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                            <Sparkles size={10} className="text-purple-500" />
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">{item}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>

                  {/* 情感刺激 CTA */}
                  <div className="mt-8 w-full space-y-4 text-center">
                    <motion.p 
                      animate={{ opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 3, repeat: Infinity }}
                      className="text-xs font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent"
                    >
                      想知道他此刻，是不是也在想你？
                    </motion.p>
                    
                    <button 
                      onClick={handlePurchase}
                      className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-2xl shadow-lg shadow-purple-200 active:scale-95 transition-transform flex items-center justify-center gap-2"
                    >
                      建立 24h 深度共鸣 (18 造梦豆)
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 新增记账抽屉 (Add Record Sheet) */}
        <AnimatePresence>
          {showAddRecordSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddRecordSheet(false)}
                className="absolute inset-0 bg-black/60 z-[80] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-2xl rounded-t-[32px] z-[90] px-8 pt-6 pb-12 shadow-2xl border-t border-white/20"
              >
                <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8" />
                <div className="space-y-8">
                  <div className="text-center">
                    <span className="text-[10px] text-gray-400 uppercase tracking-widest">支出金额</span>
                    <div className="flex items-center justify-center gap-1 mt-2">
                      <span className="text-2xl font-bold text-gray-400">¥</span>
                      <input 
                        type="number" 
                        placeholder="0.00" 
                        className="bg-transparent text-4xl font-bold text-gray-900 w-40 text-center outline-none"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-xs font-bold text-gray-400">选择分类</p>
                    <div className="grid grid-cols-4 gap-4">
                      {[
                        { icon: Utensils, label: '餐饮', color: 'bg-pink-100 text-pink-500' },
                        { icon: ShoppingBag, label: '购物', color: 'bg-blue-100 text-blue-500' },
                        { icon: Coffee, label: '零食', color: 'bg-amber-100 text-amber-500' },
                        { icon: Car, label: '交通', color: 'bg-indigo-100 text-indigo-500' }
                      ].map((cat, i) => (
                        <div key={i} className="flex flex-col items-center gap-2">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${cat.color} active:scale-90 transition-transform cursor-pointer`}>
                            <cat.icon size={24} />
                          </div>
                          <span className="text-[10px] text-gray-500 font-medium">{cat.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-xs font-bold text-gray-400">备注</p>
                    <input 
                      type="text" 
                      placeholder="写点什么..." 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none focus:border-pink-200 transition-colors"
                    />
                  </div>

                  <button 
                    onClick={() => {
                      showToast("已记录");
                      setShowAddRecordSheet(false);
                    }}
                    className="w-full py-4 bg-pink-400 text-white font-bold rounded-2xl shadow-lg shadow-pink-100 active:scale-95 transition-transform"
                  >
                    保存账单
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 发布动态抽屉 */}
        <AnimatePresence>
          {showPublishSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowPublishSheet(false)}
                className="absolute inset-0 bg-black/60 z-[60] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-2xl rounded-t-[32px] z-[70] px-6 pt-4 pb-12 shadow-2xl"
              >
                <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-6" />
                <div className="flex items-center justify-between mb-6">
                  <button onClick={() => setShowPublishSheet(false)} className="text-gray-500 text-sm">取消</button>
                  <h3 className="text-base font-bold text-gray-900">发布动态</h3>
                  <button 
                    onClick={() => {
                      if (!newMomentText.trim()) return;
                      const newId = Date.now().toString();
                      const newMoment: Moment = {
                        id: newId,
                        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop',
                        nickname: '今天也要加油鸭',
                        time: '刚刚',
                        content: newMomentText,
                        image: newMomentImage || undefined,
                        aiReply: {
                          text: '',
                          isPending: true,
                          isNew: false
                        }
                      };
                      setMoments([newMoment, ...moments]);
                      setShowPublishSheet(false);
                      setNewMomentText('');
                      setNewMomentImage(null);
                      setSelectedTag(null);
                      showToast("已发布，Ta 可能会晚点看到");

                      // 3秒魔法彩蛋
                      setTimeout(() => {
                        setMoments(prev => prev.map(m => 
                          m.id === newId ? {
                            ...m,
                            aiReply: {
                              text: '少喝点冰的，胃会不舒服。',
                              isPending: false,
                              isNew: true
                            }
                          } : m
                        ));
                      }, 3000);
                    }}
                    className="px-4 py-1.5 bg-pink-500 text-white text-xs font-bold rounded-full shadow-md active:scale-95 transition-transform"
                  >
                    发布
                  </button>
                </div>

                <div className="space-y-6">
                  <textarea 
                    value={newMomentText}
                    onChange={(e) => setNewMomentText(e.target.value)}
                    placeholder="分享你的此刻..." 
                    className="w-full h-40 bg-transparent text-gray-800 outline-none resize-none placeholder:text-gray-300"
                    autoFocus
                  />

                  {newMomentImage && (
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden group">
                      <img src={newMomentImage} className="w-full h-full object-cover" />
                      <button 
                        onClick={() => setNewMomentImage(null)}
                        className="absolute top-1 right-1 w-5 h-5 bg-black/50 text-white rounded-full flex items-center justify-center"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-4 border-t border-gray-100 pt-4">
                    <button 
                      onClick={() => setNewMomentImage(`https://picsum.photos/seed/${Date.now()}/800/600`)}
                      className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 active:scale-90 transition-transform"
                    >
                      <Camera size={20} />
                    </button>
                    <div className="flex-1 overflow-x-auto no-scrollbar flex gap-2">
                      {['📍 杭州', '☁️ 有点 emo', '☕️ 咖啡时间', '📚 沉迷学习'].map(tag => (
                        <button 
                          key={tag}
                          onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                          className={`px-3 py-1.5 rounded-full text-[10px] whitespace-nowrap transition-all ${
                            selectedTag === tag ? 'bg-pink-500 text-white' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 动态操作 Action Sheet */}
        <AnimatePresence>
          {showActionSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowActionSheet(false)}
                className="absolute inset-0 bg-black/60 z-[80] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[24px] z-[90] overflow-hidden"
              >
                <div className="flex flex-col">
                  <button className="w-full py-4 text-sm text-gray-800 font-medium border-b border-gray-50 active:bg-gray-50">设为私密</button>
                  <button 
                    onClick={() => {
                      if (currentActionMomentId) {
                        setMoments(prev => prev.filter(m => m.id !== currentActionMomentId));
                        showToast("已删除");
                        setShowActionSheet(false);
                      }
                    }}
                    className="w-full py-4 text-sm text-red-500 font-bold active:bg-gray-50"
                  >
                    删除动态
                  </button>
                  <div className="h-2 bg-gray-100" />
                  <button onClick={() => setShowActionSheet(false)} className="w-full py-4 text-sm text-gray-500 font-medium active:bg-gray-50">取消</button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 小游戏抽屉 (Game Sheet) */}
        <AnimatePresence>
          {showGameSheet && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowGameSheet(false)}
                className="absolute inset-0 bg-black/40 z-[120] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 h-[70vh] bg-white rounded-t-[40px] z-[130] flex flex-col shadow-2xl overflow-hidden"
              >
                {/* 沉浸式手账背景层 */}
                <div className="absolute inset-0 -z-10 bg-pink-50/50 overflow-hidden">
                  {/* 彩色光斑 */}
                  <div className="absolute top-20 -left-10 w-40 h-40 bg-pink-200/50 rounded-full blur-3xl opacity-50" />
                  <div className="absolute bottom-40 -right-10 w-40 h-40 bg-purple-200/50 rounded-full blur-3xl opacity-50" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-60 h-60 bg-yellow-100/30 rounded-full blur-3xl opacity-50" />
                  
                  {/* 模糊装饰 Icons */}
                  <div className="absolute top-10 right-10 rotate-12 blur-[2px] opacity-20">
                    <Cat size={48} className="text-pink-300" />
                  </div>
                  <div className="absolute bottom-20 left-10 -rotate-12 blur-[3px] opacity-20">
                    <Star size={40} className="text-purple-300" />
                  </div>
                  <div className="absolute top-1/3 left-5 rotate-45 blur-[1px] opacity-10">
                    <Sparkles size={32} className="text-yellow-400" />
                  </div>
                </div>

                {/* 顶部导航 */}
                <header className="px-6 pt-8 pb-4 flex items-center gap-4 relative z-10">
                  <button 
                    onClick={() => setShowGameSheet(false)}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-white/60 backdrop-blur-md active:scale-90 transition-transform shadow-sm border border-white/40"
                  >
                    <ChevronLeft size={20} className="text-slate-800" />
                  </button>
                  <h3 className="text-lg font-light text-slate-800 tracking-widest">小游戏</h3>
                </header>

                {/* 内容容器 */}
                <div className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
                  {/* 真心话大冒险 Card */}
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-full max-w-[300px] bg-white/50 backdrop-blur-xl border border-white/60 rounded-[32px] p-5 shadow-[0_20px_50px_rgba(255,182,193,0.3)] flex flex-col gap-4"
                  >
                    {/* 封面图 */}
                    <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-purple-400 via-pink-400 to-orange-300 overflow-hidden relative group">
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-4 text-center">
                        <div className="flex gap-2 mb-2">
                          <Star size={16} className="fill-white" />
                          <Star size={16} className="fill-white" />
                          <Star size={16} className="fill-white" />
                        </div>
                        <h2 className="text-2xl font-black tracking-tighter drop-shadow-lg">真心话<br/>大冒险</h2>
                        <div className="mt-2 flex gap-2">
                          <Heart size={14} className="fill-red-400 text-red-400" />
                          <Sparkles size={14} className="text-yellow-200" />
                        </div>
                      </div>
                      {/* 模拟手绘涂鸦感 */}
                      <div className="absolute top-2 right-2 w-8 h-8 rounded-full border-2 border-white/30 border-dashed" />
                      <div className="absolute bottom-2 left-2 w-12 h-4 bg-white/20 rounded-full blur-sm" />
                    </div>

                    {/* 标题与邀约 */}
                    <div className="space-y-1">
                      <h4 className="text-xl font-bold text-slate-800">真心话大冒险</h4>
                      <div className="flex items-center">
                        <img 
                          src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" 
                          className="w-5 h-5 rounded-full object-cover border border-white shadow-sm" 
                          referrerPolicy="no-referrer"
                        />
                        <span className="text-sm text-purple-600/80 italic ml-2">贝贝，你想玩这个吗？</span>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* 底部固定操作条 */}
                <div className="absolute bottom-0 left-0 w-full z-50 pt-12 pb-8 px-6">
                  {/* 渐变遮罩 */}
                  <div className="absolute inset-0 bg-gradient-to-t from-white via-white/90 to-transparent -z-10" />
                  
                  <div className="flex flex-col items-center gap-3">
                    <button 
                      onClick={() => {
                        setShowGameSheet(false);
                        setCurrentView('game_truth_or_dare');
                        setGameState('rolling');
                        setActiveSpeaker('ta');
                        setCurrentDialogue('准备好了吗？我们要开始掷骰子了哦。');
                        setCardPosition('center');
                        setGameRound(1);
                      }}
                      className="w-[280px] h-[50px] bg-pink-500 hover:bg-pink-600 text-white font-bold rounded-full shadow-lg shadow-pink-200 active:scale-95 transition-all flex items-center justify-center"
                    >
                      开始游戏
                    </button>
                    <div className="flex items-center gap-1 text-[10px] text-purple-400/60 font-medium">
                      <div className="w-3 h-3 bg-yellow-400 rounded-full flex items-center justify-center text-[8px] text-white shadow-sm font-bold">豆</div>
                      <span>10 造梦豆</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* 全局 Toast */}
        <AnimatePresence>
          {toast.show && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-72 bg-black/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-2xl text-center"
            >
              <div className="w-12 h-12 bg-indigo-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Sparkles size={24} className="text-white animate-pulse" />
              </div>
              <p className="text-xs text-white leading-relaxed font-medium">{toast.message}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 新消息列表弹窗 */}
        <AnimatePresence>
          {showNewMessages && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 z-[100] bg-gray-50 flex flex-col"
            >
              <header className="px-4 pt-14 pb-4 flex items-center justify-between bg-white border-b border-gray-100">
                <button onClick={() => setShowNewMessages(false)} className="p-2 -ml-2">
                  <ChevronLeft size={24} className="text-gray-800" />
                </button>
                <h2 className="text-lg font-bold text-gray-800">朋友的互动消息</h2>
                <div className="w-10" />
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {[
                  { time: '1分钟前', text: '打到臭车了，谁懂我的崩... 噢不对，这是你的动态，我觉得很有趣。' },
                  { time: '15分钟前', text: '下次喝奶茶记得叫上我，我也想尝尝。' },
                  { time: '1小时前', text: '杭州的春天确实很美，不过要注意温差。' }
                ].map((msg, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-white rounded-2xl shadow-sm border border-gray-50">
                    <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop" className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-gray-800">陆沉</span>
                        <span className="text-[10px] text-gray-400">{msg.time}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{msg.text}</p>
                    </div>
                  </div>
                ))}
                <div className="py-10 text-center">
                  <p className="text-xs text-gray-300 font-medium">全部互动消息</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 新信件列表弹窗 */}
        <AnimatePresence>
          {showNewLetters && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 z-[100] bg-white flex flex-col"
            >
              <header className="px-4 pt-14 pb-4 flex items-center justify-between border-b border-gray-50">
                <button onClick={() => setShowNewLetters(false)} className="p-2 -ml-2">
                  <ChevronLeft size={24} className="text-gray-800" />
                </button>
                <h2 className="text-lg font-bold text-gray-800">新信件列表</h2>
                <div className="w-10" />
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {[
                  { time: '今天 10:24', text: '见字如晤，最近杭州的天气转凉了，记得添衣...' },
                  { time: '昨天 22:15', text: '关于你提到的那本画册，我已经帮你留意了...' },
                  { time: '前天 09:30', text: '伦敦这边的阴天依然很多，但想到你便觉得明媚...' }
                ].map((letter, i) => (
                  <div key={i} className="p-4 bg-pink-50/30 rounded-2xl border border-pink-100/50 flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm text-pink-400">
                      <Mail size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-bold text-gray-800">陆沉的来信</span>
                          <Sparkles size={12} className="text-pink-400" />
                        </div>
                        <span className="text-[10px] text-gray-400">{letter.time}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-1 italic">“{letter.text}”</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 底部固定悬浮组件 (直接作为 #app 子元素) */}
        <AnimatePresence>
          {currentView === 'home' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="contents"
            >
              {currentDomain === 'mine' ? (
                <div className="absolute bottom-8 right-6 z-50">
                  <motion.button 
                    key="dynamic"
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      setShowPublishSheet(true);
                    }}
                    className="w-14 h-14 bg-pink-400 text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-transform"
                  >
                    <Plus size={28} />
                  </motion.button>
                </div>
              ) : (
                <>
                  {/* 今日新线索条 */}
                  <div className="absolute bottom-24 left-4 right-4 z-50">
                    <motion.div 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => showToast("正在跳转至「未说出口」心声详情...")}
                      className="bg-purple-50 rounded-xl p-4 flex items-center gap-4 cursor-pointer border border-purple-100 shadow-xl overflow-hidden group"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center text-purple-600 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                        <Sparkles size={18} className="animate-pulse" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-purple-900 font-bold">1条新线索</p>
                        <p className="text-[10px] text-gray-600 mt-0.5">Ta 在「未说出口」中留下了新心声...</p>
                      </div>
                      <ChevronLeft size={16} className="text-purple-400 rotate-180" />
                    </motion.div>
                  </div>

                  {/* 待回聊按钮 */}
                  <div className="absolute bottom-8 left-4 right-4 z-50">
                    <button 
                      onClick={() => setIsSheetOpen(true)}
                      className="w-full py-3 bg-indigo-600/90 backdrop-blur-md text-white rounded-full shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
                    >
                      <Search size={18} />
                      <span className="text-sm font-bold">待回聊线索 ({pendingClues.length})</span>
                      <Plus size={12} className="rotate-45 opacity-60" />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
