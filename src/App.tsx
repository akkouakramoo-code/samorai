import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  GraduationCap,
  Heart,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Sun,
  Sword,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { FAMILY_LABELS_AR, UpgradeFamilyIcon } from './components/BoonIcons';
import { DIFFICULTY_CONFIGS } from './game/constants';
import { EmbervaleEngine } from './game/engine';
import { Difficulty, HudSnapshot } from './game/types';
import { ALL_UPGRADES, RARITY_META } from './game/upgrades';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  difficulty: 'ronin',
  hp: 5,
  maxHp: 5,
  shield: 0,
  maxShield: 0,
  orbitBlades: 0,
  score: 0,
  bestScore: 0,
  bestWave: 0,
  wave: 0,
  waveDifficultyPct: 0,
  enemiesRemaining: 0,
  combo: 0,
  comboMultiplier: 1,
  comboTimerRatio: 0,
  streakRank: 'NONE',
  streakLabel: '',
  streakColor: '#f6efe2',
  streakDamageBonus: 0,
  dashReadyRatio: 1,
  parryReadyRatio: 1,
  spinReadyRatio: 1,
  thrustReadyRatio: 1,
  barrageReadyRatio: 1,
  cloneReadyRatio: 1,
  cloneActiveRemaining: 0,
  cloneActiveCount: 0,
  cloneSpawnCount: 1,
  sunburst: 0,
  muted: false,
  smartAim: true,
  boss: null,
  totalUpgrades: 0,
  catalogSize: ALL_UPGRADES.length,
  rerollsLeft: 1,
  activeFamilies: [],
  upgradeChoices: [],
  waveBanner: { title: '', subtitle: '', visible: false },
  tutorial: {
    visible: false,
    step: 'move',
    stepIndex: 1,
    totalSteps: 5,
    title: '',
    keyHint: '',
    progress: 0,
  },
  runStats: null,
};

const DIFFICULTIES: Difficulty[] = ['wanderer', 'ronin', 'legend'];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<EmbervaleEngine | null>(null);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isTouch, setIsTouch] = useState(false);
  const [stickKnob, setStickKnob] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const coarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
      setIsTouch(coarse);
    }
    if (!canvasRef.current) return;
    const engine = new EmbervaleEngine(canvasRef.current, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickRef.current) return;
    stickPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setStickKnob({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const updateStick = (clientX: number, clientY: number) => {
    if (!stickRef.current) return;
    const rect = stickRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 0 ? Math.sin(angle) * clamped : 0;
    setStickKnob({ x: ox, y: oy });
    engineRef.current?.setTouchMove(ox / maxR, oy / maxR);
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };


  return (
    <div dir="rtl" className="relative w-full h-full overflow-hidden bg-[#26353a]">
      {/* Live full-viewport 2D courtyard canvas */}
      <canvas
        ref={canvasRef}
        className={`block w-full h-full ${hud.state === 'PLAYING' ? 'cursor-none' : 'cursor-default'}`}
        aria-label="ساحة وادي الجمر"
      />

      {/* TITLE MENU — Arabic editorial lockup over the live sunlit courtyard */}
      {hud.state === 'TITLE_MENU' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between px-6 py-8 sm:py-10 animate-overlay-in bg-gradient-to-b from-[#1a2224]/58 via-[#1a2224]/18 to-[#1a2224]/70">
          {/* Top quiet utility bar */}
          <div className="pointer-events-auto flex w-full max-w-5xl items-center justify-between">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#f4ecdc]/90">
              <span>أفضل نتيجة <strong className="font-mono-num">{hud.bestScore.toLocaleString()}</strong></span>
              <span aria-hidden="true">·</span>
              <span>أعلى موجة <strong className="font-mono-num">{hud.bestWave}</strong></span>
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMute()}
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1d2426]/65 text-[#f4ecdc] hover:bg-[#1d2426]/90 transition-colors focus-visible:outline-2 focus-visible:outline-[#f2b749]"
              aria-label={hud.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Center focal title & primary actions */}
          <div className="pointer-events-auto flex flex-col items-center text-center max-w-xl animate-ember-in">
            <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-bold tracking-normal text-[#fbf5e8] drop-shadow-[0_6px_28px_rgba(18,16,14,0.7)] text-balance">
              وادي الجمر
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#f0e6d2]/92 max-w-md leading-relaxed drop-shadow-[0_2px_10px_rgba(18,16,14,0.78)]">
              اندفع بين السهام، اصدّ النصال برنين الجرس البرونزي، واصنع سلاسل هجمات أسطورية في ساحة المعبد الخريفي.
            </p>

            {/* Difficulty segmented control */}
            <div
              className="mt-6 inline-flex items-center gap-1 rounded-lg bg-[#1c2123]/78 p-1 backdrop-blur-sm"
              role="group"
              aria-label="مستوى الصعوبة"
            >
              {DIFFICULTIES.map((diff) => {
                const active = hud.difficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => engineRef.current?.setDifficulty(diff)}
                    className={`px-5 py-2 text-xs sm:text-sm font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#f2b749] ${
                      active
                        ? 'bg-[#e04f30] text-[#fff8ee] shadow-sm'
                        : 'text-[#e9dfd0]/80 hover:text-[#fff8ee]'
                    }`}
                  >
                    {DIFFICULTY_CONFIGS[diff].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#efe5d0]/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]">
              {DIFFICULTY_CONFIGS[hud.difficulty].summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#f4ebd8] px-9 py-3.5 text-sm sm:text-base font-bold text-[#1e1a16] shadow-[0_10px_30px_rgba(18,14,10,0.45)] hover:bg-[#ffffff] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b749]"
              >
                <Play className="h-4 w-4 fill-current rotate-180" />
                <span>ابدأ اللعب</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.replayTutorial()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1d2325]/75 px-5 py-3.5 text-sm font-semibold text-[#f4ecdc] hover:bg-[#1d2325]/95 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f2b749]"
              >
                <GraduationCap className="h-4 w-4 text-[#f2b749]" />
                <span>التعليم التفاعلي</span>
              </button>
            </div>
          </div>

          {/* Bottom unboxed controls legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#f2e8d4]/85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
            <span>الحركة: <b className="font-mono-num">WASD</b></span>
            <span aria-hidden="true">·</span>
            <span>السيف: نقر يسار / <b className="font-mono-num">J</b></span>
            <span aria-hidden="true">·</span>
            <span>الاندفاع: <b className="font-mono-num">Space</b></span>
            <span aria-hidden="true">·</span>
            <span>الصد: نقر يمين / <b className="font-mono-num">E</b></span>
            <span aria-hidden="true">·</span>
            <span>الدوّامة: <b className="font-mono-num">R</b></span>
            <span aria-hidden="true">·</span>
            <span>طعنة الجمر: <b className="font-mono-num">F</b></span>
            <span aria-hidden="true">·</span>
            <span>نسخة الظل: <b className="font-mono-num">C</b></span>
            <span aria-hidden="true">·</span>
            <span>العاصفة: <b className="font-mono-num">Q</b></span>
          </div>
        </div>
      )}

      {/* ACTIVE PLAY HUD */}
      {hud.state === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
          {/* Top edge */}
          <div className="flex items-start justify-between gap-4">
            {/* Start (Right in RTL): Hearts, Score & Attack Streak Rank */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: hud.maxHp }).map((_, i) => {
                  const filled = i < hud.hp;
                  return (
                    <Heart
                      key={i}
                      className={`h-5 w-5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] transition-transform ${
                        filled ? 'fill-[#e04f30] text-[#fff2e2] scale-100' : 'fill-[#23201e]/60 text-[#f2e8d4]/40 scale-90'
                      }`}
                    />
                  );
                })}
                <span className="mr-1.5 text-xs font-mono-num text-[#fbf4e6]/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                  {hud.hp}/{hud.maxHp}
                </span>
                {hud.maxShield > 0 && (
                  <div className="mr-2 flex items-center gap-1" title="درع الروح">
                    {Array.from({ length: hud.maxShield }).map((_, i) => (
                      <Shield
                        key={i}
                        className={`h-4 w-4 transition-all ${
                          i < hud.shield
                            ? 'fill-[#5be6bc] text-[#eafffa] drop-shadow-[0_0_6px_rgba(91,230,188,0.8)]'
                            : 'fill-transparent text-[#5be6bc]/35'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-baseline gap-2.5 text-[#fbf4e6] drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                <span className="font-mono-num text-xl sm:text-2xl font-semibold tracking-tight">
                  {hud.score.toLocaleString()}
                </span>
              </div>

              {/* Attack Streak Meter */}
              {hud.combo >= 2 && (
                <div className="mt-1 flex flex-col gap-1 rounded-lg bg-[#1b1f21]/72 px-3 py-2 backdrop-blur-sm border border-white/10 animate-ember-in min-w-[164px]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2">
                      <span
                        className="font-display text-2xl font-bold leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                        style={{ color: hud.streakColor }}
                      >
                        {hud.streakLabel}
                      </span>
                      <span
                        className="font-mono-num text-sm font-semibold"
                        style={{ color: hud.streakColor }}
                      >
                        {hud.streakRank}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#fbf4e6]">
                      {hud.comboMultiplier}×
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#f0e6d2]/80">
                    <span>سلسلة {hud.combo} ضربات</span>
                    {hud.streakDamageBonus > 0 && (
                      <span className="font-mono-num" style={{ color: hud.streakColor }}>
                        +{hud.streakDamageBonus}% ضرر
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${Math.round(hud.comboTimerRatio * 100)}%`,
                        backgroundColor: hud.streakColor,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Center: Wave & Boss bar */}
            <div className="flex flex-col items-center gap-2 min-w-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#fbf4e6]/92 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)] whitespace-nowrap">
                <span>الموجة {hud.wave}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{hud.enemiesRemaining} متبقٍ</span>
                {hud.waveDifficultyPct > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#ffae66]">+{hud.waveDifficultyPct}% قوة</span>
                  </>
                )}
              </div>

              {hud.boss && (
                <div className="w-56 sm:w-80 animate-ember-in">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#fff4e4] mb-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    <span className="truncate">{hud.boss.name}</span>
                    <span className="font-mono-num mr-2">{hud.boss.hp}/{hud.boss.maxHp}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1e1917]/80 border border-[#f2b749]/45">
                    <div
                      className="h-full bg-[#d63e30] transition-all duration-100"
                      style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* End (Left in RTL): Smart Aim, Sound & Pause */}
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleSmartAim()}
                className={`flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#f2b749] ${
                  hud.smartAim
                    ? 'bg-[#194c46]/85 text-[#9effe6] border border-[#5be6bc]/55'
                    : 'bg-[#1d2325]/70 text-[#dfd5c4]/75 border border-white/10'
                }`}
                title="تفعيل أو إيقاف المصوّب الذكي"
                aria-label="المصوّب الذكي"
              >
                <Crosshair className="h-4 w-4" />
                <span className="hidden sm:inline">المصوّب الذكي</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1d2325]/70 text-[#f4ecdc] hover:bg-[#1d2325]/95 transition-colors focus-visible:outline-2 focus-visible:outline-[#f2b749]"
                aria-label={hud.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1d2325]/70 text-[#f4ecdc] hover:bg-[#1d2325]/95 transition-colors focus-visible:outline-2 focus-visible:outline-[#f2b749]"
                aria-label="إيقاف مؤقت"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center transient wave banner */}
          {hud.waveBanner.visible && !hud.boss && (
            <div className="pointer-events-none fixed left-1/2 top-16 -translate-x-1/2 text-center animate-ember-in">
              <div className="font-display text-3xl sm:text-4xl font-bold text-[#fbf4e4] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
                {hud.waveBanner.title}
              </div>
              <div className="text-xs sm:text-sm text-[#f2e8d2]/92 drop-shadow-[0_2px_8px_rgba(0,0,0,0.88)]">
                {hud.waveBanner.subtitle}
              </div>
            </div>
          )}

          {/* Bottom area: Optional compact live tutorial + expanded tactical skill bar */}
          <div className="flex flex-col items-center gap-2.5">
            {/* Compact Interactive Tutorial Guide */}
            {hud.tutorial.visible && (
              <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-[#1b2022]/82 px-4 py-2 backdrop-blur-sm border border-[#f2b749]/35 animate-ember-in max-w-md w-full">
                <GraduationCap className="h-4 w-4 shrink-0 text-[#f2b749]" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#fbf4e6] truncate">
                      {hud.tutorial.step === 'done'
                        ? hud.tutorial.title
                        : `${hud.tutorial.stepIndex}/${hud.tutorial.totalSteps} · ${hud.tutorial.title}`}
                    </span>
                    <span className="font-mono-num text-[11px] text-[#f2b749] whitespace-nowrap shrink-0">
                      {hud.tutorial.keyHint}
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-[#f2b749] transition-all duration-150"
                      style={{
                        width: `${Math.round(
                          hud.tutorial.step === 'done'
                            ? 100
                            : ((hud.tutorial.stepIndex - 1 + hud.tutorial.progress) / hud.tutorial.totalSteps) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                {hud.tutorial.step !== 'done' && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.skipTutorial()}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#dfd5c4]/70 hover:bg-white/10 hover:text-[#fbf4e6] transition-colors"
                    aria-label="تخطّي التعليم"
                    title="تخطّي"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="flex w-full items-end justify-between gap-4">
              {/* Active upgrades family strip */}
              <div className="hidden md:flex flex-wrap items-center gap-1.5 min-w-[120px] max-w-[260px]">
                {hud.activeFamilies.map((entry) => (
                  <div
                    key={entry.family}
                    className="flex items-center gap-1 rounded-md bg-[#1d2224]/78 px-1.5 py-1 text-[#f6efe2] border border-white/10"
                    title={`${FAMILY_LABELS_AR[entry.family]} (${entry.count})`}
                  >
                    <UpgradeFamilyIcon family={entry.family} color={entry.color} className="w-4 h-4" />
                    <span className="font-mono-num text-[11px] font-semibold" style={{ color: entry.color }}>
                      {entry.count}
                    </span>
                  </div>
                ))}
              </div>

              {/* Tactical ability bar */}
              <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 rounded-lg bg-[#1d2224]/76 px-3.5 py-2 backdrop-blur-sm border border-white/10">
                <AbilityMeter label="اندفاع" keyLabel="Space" ratio={hud.dashReadyRatio} color="#f4ebd8" icon={<Wind className="h-3.5 w-3.5 text-[#f4ebd8]" />} />
                <div className="h-6 w-px bg-white/15" />
                <AbilityMeter label="صد" keyLabel="E" ratio={hud.parryReadyRatio} color="#f2b749" icon={<Shield className="h-3.5 w-3.5 text-[#f2b749]" />} />
                <div className="h-6 w-px bg-white/15" />
                <AbilityMeter label="دوّامة" keyLabel="R" ratio={hud.spinReadyRatio} color="#ef7b35" icon={<Zap className="h-3.5 w-3.5 text-[#ef7b35]" />} />
                <div className="h-6 w-px bg-white/15" />
                <AbilityMeter label="طعنة" keyLabel="F" ratio={hud.thrustReadyRatio} color="#e04f30" icon={<Flame className="h-3.5 w-3.5 text-[#e04f30]" />} />
                <div className="h-6 w-px bg-white/15" />

                <button
                  type="button"
                  disabled={hud.barrageReadyRatio < 1}
                  onClick={() => engineRef.current?.triggerBarrage()}
                  className={`flex flex-col gap-0.5 rounded px-1.5 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#7ef7ff] ${
                    hud.barrageReadyRatio >= 1
                      ? 'text-[#e8feff] bg-[#165563]/75 hover:bg-[#1f7285]/85 cursor-pointer'
                      : 'text-[#f4ecdc]/75 cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap">
                    <Sword className="h-3.5 w-3.5 text-[#7ef7ff]" />
                    <span>{hud.barrageReadyRatio >= 1 ? 'وابل الأطياف' : 'وابل'}</span>
                    <span className="font-mono-num text-[10px] opacity-80">G</span>
                  </div>
                  <div className="h-1 w-14 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-[#7ef7ff] transition-all duration-75"
                      style={{ width: `${Math.round(hud.barrageReadyRatio * 100)}%` }}
                    />
                  </div>
                </button>
                <div className="h-6 w-px bg-white/15" />

                <button
                  type="button"
                  disabled={hud.cloneReadyRatio < 1 && hud.cloneActiveRemaining <= 0}
                  onClick={() => engineRef.current?.triggerClone()}
                  className={`flex flex-col gap-0.5 rounded px-1.5 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#3fd4b8] ${
                    hud.cloneActiveRemaining > 0
                      ? 'text-[#c9fff3] bg-[#1f6a60]/85 cursor-default'
                      : hud.cloneReadyRatio >= 1
                      ? 'text-[#e8fff9] hover:bg-[#1f6a60]/70 cursor-pointer'
                      : 'text-[#f4ecdc]/75 cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap">
                    <Users className="h-3.5 w-3.5 text-[#3fd4b8]" />
                    <span>
                      {hud.cloneActiveRemaining > 0
                        ? `ظل ×${hud.cloneActiveCount}`
                        : hud.cloneSpawnCount > 1
                        ? `نسخة ×${hud.cloneSpawnCount}`
                        : 'نسخة'}
                    </span>
                    <span className="font-mono-num text-[10px] opacity-80">
                      {hud.cloneActiveRemaining > 0
                        ? `${hud.cloneActiveRemaining.toFixed(1)}ث`
                        : 'C'}
                    </span>
                  </div>
                  <div className="h-1 w-14 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-[#3fd4b8] transition-all duration-75"
                      style={{
                        width: `${Math.round(
                          hud.cloneActiveRemaining > 0
                            ? Math.min(100, (hud.cloneActiveRemaining / 10) * 100)
                            : hud.cloneReadyRatio * 100
                        )}%`,
                      }}
                    />
                  </div>
                </button>
                <div className="h-6 w-px bg-white/15" />

                <button
                  type="button"
                  disabled={hud.sunburst < 100}
                  onClick={() => engineRef.current?.triggerSunburst()}
                  className={`flex flex-col gap-0.5 rounded px-2 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#f2b749] ${
                    hud.sunburst >= 100
                      ? 'text-[#fff4cf] bg-[#e04f30]/90 hover:bg-[#e04f30] cursor-pointer'
                      : 'text-[#f4ecdc]/75 cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap">
                    <Sun className="h-3.5 w-3.5" />
                    <span>{hud.sunburst >= 100 ? 'الـ400 جاهزة' : 'عاصفة 400'}</span>
                    <span className="font-mono-num opacity-80">
                      {hud.sunburst >= 100 ? 'Q' : `${hud.sunburst}%`}
                    </span>
                  </div>
                  <div className="h-1 w-20 overflow-hidden rounded-full bg-white/15">
                    <div
                      className={`h-full transition-all duration-75 ${
                        hud.sunburst >= 100 ? 'bg-[#fff3c4]' : 'bg-[#e04f30]'
                      }`}
                      style={{ width: `${hud.sunburst}%` }}
                    />
                  </div>
                </button>
              </div>

              <div className="hidden md:block min-w-[120px] text-left text-xs font-mono-num text-[#f4ecdc]/65">
                الأفضل {hud.bestScore.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Mobile / Touch controls */}
          {isTouch && (
            <div className="pointer-events-none fixed inset-x-0 bottom-20 flex items-end justify-between px-4" dir="ltr">
              <div
                ref={stickRef}
                onPointerDown={handleStickStart}
                onPointerMove={handleStickMove}
                onPointerUp={handleStickEnd}
                onPointerCancel={handleStickEnd}
                className="pointer-events-auto relative h-28 w-28 rounded-full bg-[#1a2022]/55 border border-[#f6efe2]/25 touch-none"
              >
                <div
                  className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f4ebd8]/85 shadow-md"
                  style={{ transform: `translate(calc(-50% + ${stickKnob.x}px), calc(-50% + ${stickKnob.y}px))` }}
                />
              </div>

              <div className="pointer-events-auto grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('clone')}
                  className={`flex h-12 w-12 items-center justify-center rounded-full shadow-lg active:scale-95 ${
                    hud.cloneReadyRatio >= 1 ? 'bg-[#2a9c89] text-white' : 'bg-[#1a2022]/55 text-white/35'
                  }`}
                  aria-label="نسخة الظل"
                >
                  <Users className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('spin')}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ef7b35]/85 text-white shadow-lg active:scale-95"
                  aria-label="دوّامة النصل"
                >
                  <Zap className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('thrust')}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#c94c38]/85 text-white shadow-lg active:scale-95"
                  aria-label="طعنة الجمر"
                >
                  <Flame className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('parry')}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#d99b26]/85 text-[#1e1a16] shadow-lg active:scale-95"
                  aria-label="صد"
                >
                  <Shield className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('sunburst')}
                  disabled={hud.sunburst < 100}
                  className={`flex h-13 w-13 items-center justify-center rounded-full shadow-lg active:scale-95 ${
                    hud.sunburst >= 100 ? 'bg-[#e04f30] text-white' : 'bg-[#1a2022]/55 text-white/35'
                  }`}
                  aria-label="عاصفة الخريف"
                >
                  <Sun className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('dash')}
                  className="flex h-13 w-13 items-center justify-center rounded-full bg-[#f4ebd8]/88 text-[#1e1a16] shadow-lg active:scale-95"
                  aria-label="اندفاع"
                >
                  <Wind className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('slash')}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e04f30]/95 text-[#fff8ee] shadow-lg active:scale-95"
                  aria-label="ضربة السيف"
                >
                  <Sword className="h-6 w-6" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ROUND SUMMARY — Stunning Rarity-Tiered 1,008-Upgrade Altar */}
      {hud.state === 'ROUND_SUMMARY' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#121618]/80 backdrop-blur-md p-4 sm:p-6 animate-overlay-in">
          <div className="w-full max-w-4xl animate-ember-in">
            <div className="text-center mb-6">
              <div className="text-xs font-semibold tracking-wide text-[#f2b749]">
                اكتملت الموجة {hud.wave} · ترقياتك: {hud.totalUpgrades} · من أصل {hud.catalogSize.toLocaleString()} ترقية
              </div>
              <h2 className="mt-1.5 font-display text-4xl sm:text-5xl font-bold text-[#fbf4e6] drop-shadow-[0_4px_16px_rgba(242,183,73,0.28)] text-balance">
                اختر نعمة المعبد
              </h2>
              <p className="mt-1.5 text-sm text-[#e8dfd0]/85">
                الموجة {hud.wave + 1} قادمة بقوة أكبر — اختر ترقية تليق بمقاتل أسطوري
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {hud.upgradeChoices.map((u, idx) => {
                const rMeta = RARITY_META[u.rarity];
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => engineRef.current?.chooseUpgrade(u.id)}
                    className="group relative flex flex-col items-start text-right overflow-hidden rounded-2xl p-5 sm:p-6 transition-all duration-200 hover:-translate-y-2 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#f2b749] cursor-pointer"
                    style={{
                      background: rMeta.cardBg,
                      border: `2px solid ${rMeta.border}`,
                      boxShadow: `0 18px 40px -12px rgba(0,0,0,0.65), 0 0 28px -4px ${rMeta.glow}`,
                    }}
                  >
                    {/* Decorative corner filigree SVG */}
                    <svg
                      viewBox="0 0 40 40"
                      className="pointer-events-none absolute top-2 left-2 h-8 w-8 opacity-45"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M2 18V2H18M2 9H9V2" stroke={rMeta.color} strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                    <svg
                      viewBox="0 0 40 40"
                      className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 opacity-35 rotate-180"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M2 18V2H18M2 9H9V2" stroke={rMeta.color} strokeWidth="1.8" strokeLinecap="round" />
                    </svg>

                    {/* Soft top radial shine */}
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-25 group-hover:opacity-45 transition-opacity"
                      style={{
                        background: `radial-gradient(ellipse at top, ${rMeta.color}, transparent 72%)`,
                      }}
                    />

                    {/* Rarity badge & hotkey */}
                    <div className="relative flex w-full items-center justify-between mb-4">
                      <span
                        className="rounded-md px-2.5 py-0.5 text-[11px] font-bold tracking-wide"
                        style={{
                          backgroundColor: rMeta.badgeBg,
                          color: rMeta.color,
                          border: `1px solid ${rMeta.border}`,
                        }}
                      >
                        {rMeta.label} · {FAMILY_LABELS_AR[u.family]}
                      </span>
                      <span className="font-mono-num text-[11px] font-semibold text-[#f2e8d2]/70">
                        [{idx + 1}]
                      </span>
                    </div>

                    {/* Glowing emblem crest */}
                    <div
                      className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110"
                      style={{
                        background: 'rgba(12, 14, 15, 0.58)',
                        border: `1.5px solid ${rMeta.border}`,
                        boxShadow: `0 0 22px -2px ${rMeta.glow}, inset 0 0 14px ${rMeta.glow}`,
                      }}
                    >
                      <UpgradeFamilyIcon family={u.family} color={u.accent} className="w-9 h-9" />
                    </div>

                    {/* Title */}
                    <h3
                      className="relative font-display text-2xl sm:text-[26px] font-bold leading-tight text-[#fff9ec] transition-colors"
                      style={{ textShadow: `0 2px 12px ${rMeta.glow}` }}
                    >
                      {u.name}
                    </h3>

                    {/* Stat strip */}
                    <div
                      className="relative mt-2.5 w-full rounded-lg px-2.5 py-1.5 text-xs font-bold leading-snug"
                      style={{
                        backgroundColor: 'rgba(0,0,0,0.34)',
                        color: rMeta.color,
                        borderRight: `3px solid ${rMeta.color}`,
                      }}
                    >
                      {u.statLine}
                    </div>

                    {/* Flavor copy */}
                    <p className="relative mt-3 text-xs sm:text-sm leading-relaxed text-[#e8dfd0]/85">
                      {u.description}
                    </p>

                    {/* Choose indicator */}
                    <div
                      className="relative mt-5 flex w-full items-center justify-center rounded-lg py-2 text-xs font-bold transition-all group-hover:brightness-110"
                      style={{
                        backgroundColor: rMeta.badgeBg,
                        color: '#fff8ea',
                        border: `1px solid ${rMeta.border}`,
                      }}
                    >
                      اختيار الترقية
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Free Reroll button */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={hud.rerollsLeft <= 0}
                onClick={() => engineRef.current?.rerollUpgrades()}
                className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
                  hud.rerollsLeft > 0
                    ? 'bg-[#2a2f32]/90 text-[#f2b749] border border-[#f2b749]/55 hover:bg-[#363c40] hover:border-[#f2b749] cursor-pointer'
                    : 'bg-[#1c2022]/60 text-[#bfb5a2]/45 border border-white/10 cursor-not-allowed'
                }`}
              >
                <RefreshCw className="h-4 w-4" />
                <span>إعادة التدوير (R) · متاح {hud.rerollsLeft}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSED */}
      {hud.state === 'PAUSED' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#181e20]/66 backdrop-blur-sm p-6 animate-overlay-in">
          <div className="flex w-full max-w-sm flex-col items-center rounded-xl bg-[#222628]/95 p-8 border border-[#f2e8d2]/15 text-center animate-ember-in">
            <h2 className="font-display text-4xl font-bold text-[#fbf4e6]">إيقاف مؤقت</h2>
            <p className="mt-1 text-sm text-[#e6dccb]/80 font-mono-num">
              الموجة {hud.wave} · النتيجة {hud.score.toLocaleString()}
            </p>
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f4ebd8] px-5 py-3 text-sm font-bold text-[#1e1a16] hover:bg-white transition-colors"
              >
                <Play className="h-4 w-4 fill-current rotate-180" />
                <span>متابعة اللعب</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartGame()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#313638] px-5 py-3 text-sm font-semibold text-[#f4ecdc] hover:bg-[#3c4244] transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة الجولة</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="w-full rounded-lg px-5 py-2.5 text-sm font-medium text-[#dfd5c4]/75 hover:text-[#fbf4e6] transition-colors"
              >
                الشاشة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER */}
      {hud.state === 'GAME_OVER' && hud.runStats && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#181e20]/76 backdrop-blur-sm p-6 animate-overlay-in">
          <div className="w-full max-w-md rounded-xl bg-[#222628]/95 p-8 border border-[#f2e8d2]/15 text-center animate-ember-in">
            <div className="text-xs font-semibold text-[#e04f30]">
              {hud.runStats.isNewBest ? 'رقم قياسي جديد!' : 'سقطت الساحة'}
            </div>
            <h2 className="mt-1 font-mono-num text-4xl font-bold text-[#fbf4e6]">
              {hud.runStats.score.toLocaleString()}
            </h2>
            <p className="mt-1 text-xs text-[#dfd5c4]/78">
              الأفضل <span className="font-mono-num">{hud.runStats.bestScore.toLocaleString()}</span> · الموجة <span className="font-mono-num">{hud.runStats.wave}</span> (أعلى <span className="font-mono-num">{hud.runStats.bestWave}</span>)
            </p>

            <div className="mt-6 grid grid-cols-3 gap-y-4 gap-x-2 border-y border-[#f2e8d2]/12 py-5 text-center">
              <div>
                <div className="font-mono-num text-lg font-semibold text-[#fbf4e6]">
                  {hud.runStats.kills}
                </div>
                <div className="text-[11px] text-[#dfd5c4]/70">مهزومون</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-semibold text-[#fbf4e6]">
                  {hud.runStats.parries}
                </div>
                <div className="text-[11px] text-[#dfd5c4]/70">صد مثالي</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-semibold text-[#fbf4e6]">
                  {hud.runStats.perfectDodges}
                </div>
                <div className="text-[11px] text-[#dfd5c4]/70">تفادي مثالي</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-semibold text-[#f2b749]">
                  {hud.runStats.maxCombo} ({hud.runStats.bestStreakRank === 'NONE' ? '—' : hud.runStats.bestStreakRank})
                </div>
                <div className="text-[11px] text-[#dfd5c4]/70">أقصى سلسلة</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-semibold text-[#fbf4e6]">
                  {formatTime(hud.runStats.timeSeconds)}
                </div>
                <div className="text-[11px] text-[#dfd5c4]/70">المدة</div>
              </div>
              <div>
                <div className="text-sm font-semibold text-[#fbf4e6]">
                  {DIFFICULTY_CONFIGS[hud.difficulty].label}
                </div>
                <div className="text-[11px] text-[#dfd5c4]/70">الطور</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.restartGame()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f4ebd8] px-6 py-3.5 text-sm font-bold text-[#1e1a16] hover:bg-white transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>العب مجدداً</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="w-full rounded-lg px-5 py-2.5 text-sm font-medium text-[#dfd5c4]/75 hover:text-[#fbf4e6] transition-colors"
              >
                الشاشة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AbilityMeterProps {
  label: string;
  keyLabel: string;
  ratio: number;
  color: string;
  icon: React.ReactNode;
}

function AbilityMeter({ label, keyLabel, ratio, color, icon }: AbilityMeterProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f4ecdc]/90 whitespace-nowrap">
        {icon}
        <span>{label}</span>
        <span className="font-mono-num text-[#f4ecdc]/55 text-[10px]">{keyLabel}</span>
      </div>
      <div className="h-1 w-12 sm:w-14 overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full transition-all duration-75"
          style={{ width: `${Math.round(ratio * 100)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
