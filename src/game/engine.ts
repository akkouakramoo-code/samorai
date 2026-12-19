import { audio } from './audio';
import {
  ARENA_CORNER_RADIUS,
  ARENA_HEIGHT,
  ARENA_PILLARS,
  ARENA_PONDS,
  ARENA_WIDTH,
  DIFFICULTY_CONFIGS,
  PALETTE,
  RANK_ORDER,
  STORAGE_BEST_SCORE,
  STORAGE_BEST_WAVE,
  STORAGE_DIFFICULTY,
  STORAGE_MUTED,
  STORAGE_SMART_AIM,
  STORAGE_TUTORIAL_DONE,
  getStreakTier,
} from './constants';
import {
  drawAimAssistCone,
  drawCustomReticle,
  drawDetailedClone,
  drawDetailedEnemy,
  drawDetailedPlayer,
  drawLockOnRing,
  drawOrbitBlades,
  drawSpiritShield,
} from './sprites';
import { ArenaCache, buildArenaCache } from './textures';
import {
  Afterimage,
  AmbientLeaf,
  CloneBrainRole,
  CloneEntity,
  Difficulty,
  Enemy,
  EnemyBrainRole,
  EnemyKind,
  FloatingText,
  GameState,
  GroundCrack,
  HudSnapshot,
  LightningBolt,
  ParryRing,
  Particle,
  Pickup,
  Player,
  Projectile,
  RunStats,
  Shockwave,
  SlashArc,
  SlashRibbon,
  SpawnIndicator,
  StreakRankId,
  TutorialStatus,
  TutorialStepId,
} from './types';
import {
  ALL_UPGRADES,
  PlayerBuildStats,
  RARITY_META,
  UpgradeDef,
  UpgradeFamily,
  applyUpgradeEffects,
  createBaseBuildStats,
  rollUpgrades,
} from './upgrades';

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(bx - ax, by - ay);
}

function angleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function loadNumber(key: string, fallback = 0): number {
  try {
    const raw = localStorage.getItem(key);
    const n = raw ? Number(raw) : fallback;
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  } catch {
    return fallback;
  }
}

function saveValue(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

const TUTORIAL_STEPS: Array<{ id: TutorialStepId; title: string; keyHint: string }> = [
  { id: 'move', title: 'تحرّك في الساحة', keyHint: 'WASD / الأسهم' },
  { id: 'slash', title: 'نفّذ ضربات السيف المتتالية', keyHint: 'نقر يسار / J' },
  { id: 'dash', title: 'اندفع لتفادي الهجمات', keyHint: 'Space / Shift' },
  { id: 'parry', title: 'اصدّ المقذوفات برنين البرونز', keyHint: 'نقر يمين / E' },
  { id: 'special', title: 'جرّب الدوّامة أو طعنة الجمر', keyHint: 'R أو F' },
];

export class EmbervaleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private arenaCache: ArenaCache;

  private rafId = 0;
  private lastTime = 0;
  private clock = 0;
  private hudEmitTimer = 0;

  private viewWidth = 1280;
  private viewHeight = 720;
  private dpr = 1;
  private scale = 1;
  private reducedMotion = false;

  // Game state
  private state: GameState = 'TITLE_MENU';
  private difficulty: Difficulty = 'ronin';
  private bestScore = 0;
  private bestWave = 0;
  private muted = false;

  // Interactive tutorial state
  private tutorialDone = false;
  private tutorialSkipped = false;
  private tutorialStep: TutorialStepId = 'move';
  private tutorialMoveDist = 0;
  private tutorialSlashCount = 0;
  private tutorialFinishDelay = 0;

  // Run telemetry
  private score = 0;
  private wave = 0;
  private kills = 0;
  private parries = 0;
  private perfectDodges = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private readonly comboDuration = 3.5;
  private bestStreakRank: StreakRankId = 'NONE';
  private lastAnnouncedRank: StreakRankId = 'NONE';
  private runTime = 0;
  private runStats: RunStats | null = null;

  // Wave progression
  private waveQueue: EnemyKind[] = [];
  private waveSpawnTimer = 0;
  private waveClearDelay = 0;
  private waveBannerTitle = '';
  private waveBannerSubtitle = '';
  private waveBannerTimer = 0;
  private activeBossId: number | null = null;
  private waveDifficultyPct = 0;

  // 216-Upgrade Build System
  private buildStats: PlayerBuildStats = createBaseBuildStats();
  private collectedUpgrades = 0;
  private familyCounts = new Map<UpgradeFamily, { count: number; color: string }>();
  private shownUpgradeIds = new Set<string>();
  private upgradeChoices: UpgradeDef[] = [];
  private rerollsLeft = 1;
  private nextStreakStormCombo = 20;
  private shield = 0;
  private shieldRegenTimer = 0;
  private orbitAngle = 0;
  private orbitHitCooldown = new Map<number, number>();
  private smartAim = true;
  private lockedTarget: Enemy | null = null;

  // Juice
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private screenFlash = 0;
  private screenFlashColor = '#fff4d6';
  private impactFrameTimer = 0;
  private speedLineTimer = 0;
  private domainDarkTimer = 0;
  private cameraZoom = 1;
  private barrageCooldown = 0;
  private readonly barrageMaxCooldown = 16.0;
  private barrageQueue: Array<{ timer: number; damage: number; radius: number }> = [];

  // Entities
  private nextId = 1;
  private player: Player;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private ambientLeaves: AmbientLeaf[] = [];
  private slashArcs: SlashArc[] = [];
  private slashRibbons: SlashRibbon[] = [];
  private groundCracks: GroundCrack[] = [];
  private parryRings: ParryRing[] = [];
  private shockwaves: Shockwave[] = [];
  private lightningBolts: LightningBolt[] = [];
  private afterimages: Afterimage[] = [];
  private floatingTexts: FloatingText[] = [];
  private spawnIndicators: SpawnIndicator[] = [];
  private clones: CloneEntity[] = [];
  private cloneCooldown = 0;
  private readonly cloneMaxCooldown = 16;
  private rippleTimer = 0;
  private spinTickTimer = 0;
  private spinSlashId = 0;

  // Inputs
  private keys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseWorldX = 0;
  private mouseWorldY = 0;
  private mouseMoved = false;
  private mouseDownLeft = false;
  private touchMoveX = 0;
  private touchMoveY = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onHudUpdate = onHudUpdate;
    this.arenaCache = buildArenaCache();

    this.bestScore = loadNumber(STORAGE_BEST_SCORE, 0);
    this.bestWave = loadNumber(STORAGE_BEST_WAVE, 0);
    try {
      const savedDiff = localStorage.getItem(STORAGE_DIFFICULTY) as Difficulty | null;
      if (savedDiff && DIFFICULTY_CONFIGS[savedDiff]) {
        this.difficulty = savedDiff;
      }
      this.muted = localStorage.getItem(STORAGE_MUTED) === '1';
      this.tutorialDone = localStorage.getItem(STORAGE_TUTORIAL_DONE) === '1';
      const savedAim = localStorage.getItem(STORAGE_SMART_AIM);
      this.smartAim = savedAim === null ? true : savedAim === '1';
    } catch {
      // ignore
    }
    audio.setMuted(this.muted);

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    this.player = this.createPlayer();
    this.initAmbientLeaves();
    this.resize();
    this.bindEvents();
    this.emitHud();
  }

  private createPlayer(): Player {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const scarf = Array.from({ length: 8 }, (_, i) => ({ x: -i * 5.2, y: 0 }));
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 17,
      aimAngle: -Math.PI / 4,
      hp: cfg.playerMaxHp,
      maxHp: cfg.playerMaxHp,
      invulnTimer: 0,
      hitFlash: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 0.68,
      dashDirX: 1,
      dashDirY: 0,
      slashCooldown: 0,
      comboStep: 0,
      comboResetTimer: 0,
      attackMoveBoost: 0,
      parryTimer: 0,
      parryCooldown: 0,
      parryMaxCooldown: 1.45,
      spinTimer: 0,
      spinCooldown: 0,
      spinMaxCooldown: 3.4,
      spinAngleOffset: 0,
      thrustTimer: 0,
      thrustCooldown: 0,
      thrustMaxCooldown: 2.8,
      thrustDirX: 1,
      thrustDirY: 0,
      thrustHitIds: new Set<number>(),
      weaponSwingTimer: 0,
      weaponSwingDuration: 0.18,
      weaponSwingDir: 1,
      weaponKind: 'idle',
      sunburst: 30,
      hitCounter: 0,
      scarf,
      walkCycle: 0,
      perfectDodgeCooldown: 0,
      slashBuffer: 0,
      dashBuffer: 0,
      parryBuffer: 0,
      spinBuffer: 0,
      thrustBuffer: 0,
      dashStrikeArmed: 0,
    };
  }

  private initAmbientLeaves() {
    this.ambientLeaves = [];
    for (let i = 0; i < 28; i++) {
      this.ambientLeaves.push({
        x: (Math.random() - 0.5) * (ARENA_WIDTH + 340),
        y: (Math.random() - 0.5) * (ARENA_HEIGHT + 240),
        vx: 34 + Math.random() * 44,
        vy: 18 + Math.random() * 32,
        size: 5 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 3.5,
        swayPhase: Math.random() * Math.PI * 2,
        color: PALETTE.leafColors[i % PALETTE.leafColors.length],
        alpha: 0.55 + Math.random() * 0.35,
      });
    }
  }

  public toggleSmartAim() {
    this.smartAim = !this.smartAim;
    saveValue(STORAGE_SMART_AIM, this.smartAim ? '1' : '0');
    this.emitHud();
  }

  private getWaveScaling(waveNum = this.wave) {
    const w = Math.max(0, waveNum - 1);
    const hpScale = 1 + w * 0.42 + Math.pow(w, 1.48) * 0.085;
    const speedScale = Math.min(1.85, 1 + w * 0.072);
    const aggressionScale = Math.max(0.54, 1 - w * 0.048);
    const smartDodgeChance = Math.min(0.88, 0.22 + w * 0.075);
    const armorChance = Math.min(0.82, Math.max(0, (w - 0.5) * 0.14));
    return {
      hpScale,
      speedScale,
      aggressionScale,
      smartDodgeChance,
      armorChance,
      pct: Math.round((hpScale - 1) * 100),
    };
  }

  public start() {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.tick(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    this.unbindEvents();
  }

  public setDifficulty(diff: Difficulty) {
    audio.unlock();
    audio.playSelect();
    this.difficulty = diff;
    saveValue(STORAGE_DIFFICULTY, diff);
    if (this.state === 'TITLE_MENU') {
      this.player = this.createPlayer();
    }
    this.emitHud();
  }

  public toggleMute() {
    audio.unlock();
    this.muted = !this.muted;
    audio.setMuted(this.muted);
    saveValue(STORAGE_MUTED, this.muted ? '1' : '0');
    if (!this.muted) audio.playSelect();
    this.emitHud();
  }

  public skipTutorial() {
    this.tutorialSkipped = true;
    this.tutorialDone = true;
    this.tutorialStep = 'done';
    saveValue(STORAGE_TUTORIAL_DONE, '1');
    this.emitHud();
  }

  public replayTutorial() {
    audio.unlock();
    audio.playSelect();
    this.tutorialDone = false;
    this.tutorialSkipped = false;
    this.tutorialStep = 'move';
    this.tutorialMoveDist = 0;
    this.tutorialSlashCount = 0;
    this.tutorialFinishDelay = 0;
    this.resetRun();
    this.state = 'PLAYING';
    this.beginWave(1);
    this.emitHud();
  }

  public startGame() {
    audio.unlock();
    audio.playSelect();
    this.resetRun();
    if (!this.tutorialDone) {
      this.tutorialSkipped = false;
      this.tutorialStep = 'move';
      this.tutorialMoveDist = 0;
      this.tutorialSlashCount = 0;
      this.tutorialFinishDelay = 0;
    }
    this.state = 'PLAYING';
    this.beginWave(1);
    this.emitHud();
  }

  public restartGame() {
    audio.unlock();
    audio.playSelect();
    this.resetRun();
    this.state = 'PLAYING';
    this.beginWave(1);
    this.emitHud();
  }

  public returnToTitle() {
    audio.unlock();
    audio.playSelect();
    this.resetRun();
    this.state = 'TITLE_MENU';
    this.emitHud();
  }

  public togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.mouseDownLeft = false;
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public chooseUpgrade(id: string) {
    if (this.state !== 'ROUND_SUMMARY') return;
    const def = this.upgradeChoices.find((u) => u.id === id);
    if (!def) return;
    audio.unlock();
    audio.playSelect();

    applyUpgradeEffects(this.buildStats, def.effects);
    this.collectedUpgrades += 1;
    const prevFam = this.familyCounts.get(def.family);
    this.familyCounts.set(def.family, {
      count: (prevFam?.count ?? 0) + 1,
      color: def.accent,
    });

    // Apply immediate bonuses
    const e = def.effects;
    if (e.maxHpBonus) {
      this.player.maxHp += e.maxHpBonus;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + e.maxHpBonus);
    }
    if (e.healNow) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + e.healNow);
    }
    if (e.shieldCharge) {
      this.shield = Math.min(this.buildStats.maxShield, this.shield + e.shieldCharge);
    }
    if (e.sunburstChargePct) {
      this.player.sunburst = Math.min(100, this.player.sunburst + 35);
    }
    if (e.cloneExtra || e.cloneDuration || e.cloneCdPct) {
      this.cloneCooldown = 0;
    }
    if (e.barrageCdPct || e.barrageHitsBonus) {
      this.barrageCooldown *= 0.5;
    }
    this.player.dashMaxCooldown = Math.max(0.2, 0.68 * this.buildStats.dashCdMult);

    const rarityMeta = RARITY_META[def.rarity];
    this.addFloatingText(this.player.x, this.player.y - 38, def.name, rarityMeta.color, 17, true);
    this.shockwaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 16,
      maxRadius: def.rarity === 'divine' ? 260 : def.rarity === 'mythic' ? 220 : 165,
      age: 0,
      duration: 0.46,
      color: rarityMeta.color,
      lineWidth: def.rarity === 'divine' ? 9 : def.rarity === 'mythic' ? 7 : 4.5,
    });

    this.upgradeChoices = [];
    this.state = 'PLAYING';
    this.beginWave(this.wave + 1);
    this.emitHud();
  }

  public rerollUpgrades() {
    if (this.state !== 'ROUND_SUMMARY' || this.rerollsLeft <= 0) return;
    audio.unlock();
    audio.playSelect();
    this.rerollsLeft -= 1;
    const choices = rollUpgrades(3, this.wave, this.shownUpgradeIds);
    for (const c of choices) this.shownUpgradeIds.add(c.id);
    this.upgradeChoices = choices;
    this.emitHud();
  }

  public triggerSunburst() {
    if (this.state !== 'PLAYING' || this.player.sunburst < 100) return;
    audio.unlock();
    this.executeSunburst();
  }

  public triggerClone() {
    if (this.state !== 'PLAYING' || this.cloneCooldown > 0) return;
    audio.unlock();
    this.summonClones();
  }

  public triggerBarrage() {
    if (this.state !== 'PLAYING' || this.barrageCooldown > 0) return;
    audio.unlock();
    this.executeOmniBarrage();
  }

  private readonly lofiColors = [
    '#7ef7ff',
    '#ff5d9e',
    '#c084fc',
    '#ffe066',
    '#ff6e4a',
    '#5ef5d8',
    '#fff5d6',
  ];

  private spawnSlashRibbonStorm(cx: number, cy: number, count: number, spreadRadius: number, maxDelay: number, isDomain = false) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spreadRadius * (isDomain ? 0.95 : 0.72);
      const ox = cx + Math.cos(a) * r;
      const oy = cy + Math.sin(a) * r;
      const cutAngle = Math.random() * Math.PI * 2;
      const color = this.lofiColors[i % this.lofiColors.length];
      this.slashRibbons.push({
        x: ox,
        y: oy,
        angle: cutAngle,
        length: isDomain ? 170 + Math.random() * 290 : 110 + Math.random() * 190,
        width: isDomain ? 2.5 + Math.random() * 6 : 2 + Math.random() * 4.5,
        color,
        age: 0,
        duration: 0.22 + Math.random() * 0.24,
        delay: Math.random() * maxDelay,
      });
    }
    // Cap array to keep 60 FPS locked even under nonstop spamming
    if (this.slashRibbons.length > 560) {
      this.slashRibbons.splice(0, this.slashRibbons.length - 560);
    }
  }

  private addGroundCrack(x: number, y: number, radius: number, color = '#ffe066') {
    this.groundCracks.push({
      x,
      y,
      radius,
      age: 0,
      duration: 2.4,
      seed: Math.random() * 1000,
      color,
    });
    if (this.groundCracks.length > 10) this.groundCracks.shift();
  }

  private getEffectiveBarrageMaxCd() {
    return Math.max(9.0, this.barrageMaxCooldown * this.buildStats.barrageCdMult);
  }

  private triggerStreakStorm() {
    const p = this.player;
    const level = this.buildStats.streakStormLevel;
    if (level <= 0) return;
    const slashes = Math.min(84, 24 + level * 14);
    const dmg = Math.round((30 + level * 16) * this.buildStats.damageMult);
    this.spawnSlashRibbonStorm(p.x, p.y, slashes, 220, 0.36, false);
    this.speedLineTimer = Math.max(this.speedLineTimer, 0.28);
    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 230,
      age: 0,
      duration: 0.32,
      color: '#ff9d3b',
      lineWidth: 5,
    });
    this.barrageQueue.push(
      { timer: 0.03, damage: dmg, radius: 260 },
      { timer: 0.14, damage: dmg, radius: 280 }
    );
    this.addFloatingText(p.x, p.y - 54, 'عاصفة السلسلة!', '#ff9d3b', 16, true);
  }

  private executeOmniBarrage() {
    const p = this.player;
    this.barrageCooldown = this.getEffectiveBarrageMaxCd();
    p.invulnTimer = Math.max(p.invulnTimer, 0.85);
    audio.playSunburst();
    this.impactFrameTimer = 0.055;
    this.speedLineTimer = 0.62;
    this.domainDarkTimer = 0.55;
    this.cameraZoom = 1.11;
    this.addShake(14);
    this.screenFlash = 0.34;
    this.screenFlashColor = '#d4faff';

    const extraHits = this.buildStats.barrageHitsBonus;
    const ribbonCount = 180 + extraHits * 28;
    // 180+ rapid intersecting lofi battleground slash ribbons!
    this.spawnSlashRibbonStorm(p.x, p.y, ribbonCount, 320, 0.48, false);
    this.addGroundCrack(p.x, p.y, 125, '#7ef7ff');

    // Rapid afterimage blitz across living enemies
    const targets = this.enemies.filter((e) => e.hp > 0).slice(0, 8);
    targets.forEach((e, idx) => {
      this.afterimages.push({
        x: e.x + (Math.random() - 0.5) * 44,
        y: e.y + (Math.random() - 0.5) * 44,
        angle: Math.random() * Math.PI * 2,
        age: 0,
        duration: 0.38,
        color: this.lofiColors[idx % this.lofiColors.length],
      });
      this.spawnSlashRibbonStorm(e.x, e.y, 14, 58, 0.36, false);
    });

    const hitDmg = Math.round(38 * this.buildStats.damageMult);
    const totalWaves = 4 + extraHits;
    for (let w = 0; w < totalWaves; w++) {
      this.barrageQueue.push({
        timer: 0.02 + w * 0.12,
        damage: w === totalWaves - 1 ? Math.round(hitDmg * 1.45) : hitDmg,
        radius: w === totalWaves - 1 ? 470 : 420,
      });
    }

    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: 340,
      age: 0,
      duration: 0.48,
      color: '#7ef7ff',
      lineWidth: 8,
    });
    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 10,
      maxRadius: 270,
      age: 0,
      duration: 0.38,
      color: '#ff5d9e',
      lineWidth: 5,
    });
    this.addFloatingText(p.x, p.y - 42, 'وابل الأطياف! (180 ضربة)', '#7ef7ff', 19, true);
  }

  private summonClones() {
    const spawnCount = 1 + this.buildStats.cloneExtraCount;
    const maxActive = 18;
    const availableSlots = Math.max(1, maxActive - this.clones.length);
    const count = Math.min(spawnCount, availableSlots);
    const duration = 10 + this.buildStats.cloneDurationBonus;
    this.cloneCooldown = Math.max(3.2, this.cloneMaxCooldown * this.buildStats.cloneCdMult);
    audio.playCloneSummon();
    this.addShake(6.5 + Math.min(6, count * 0.6));
    this.screenFlash = 0.22;
    this.screenFlashColor = '#b3fff0';

    const roles: CloneBrainRole[] = ['hunter', 'assassin', 'flanker', 'warden_slayer'];
    for (let i = 0; i < count; i++) {
      const ang =
        count > 2
          ? this.player.aimAngle + (i * Math.PI * 2) / count
          : this.player.aimAngle + (i - (count - 1) / 2) * 1.1;
      const distOut = count > 4 ? 54 : 44;
      const sx = this.player.x + Math.cos(ang) * distOut;
      const sy = this.player.y + Math.sin(ang) * distOut;
      const scarf = Array.from({ length: 7 }, (_, s) => ({ x: sx - s * 4.5, y: sy }));
      const role = roles[(this.clones.length + i) % roles.length];
      this.clones.push({
        id: this.nextId++,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        radius: 16,
        angle: ang,
        life: duration,
        maxLife: duration,
        slashCooldown: 0.1 + i * 0.05,
        dashCooldown: 0.12 + i * 0.08,
        comboStep: 0,
        walkCycle: 0,
        weaponSwingTimer: 0,
        weaponSwingDuration: 0.18,
        weaponSwingDir: i % 2 === 0 ? 1 : -1,
        scarf,
        targetId: null,
        role,
        strafeDir: i % 2 === 0 ? 1 : -1,
        retargetTimer: 0,
        speedMult: 0.96 + (i % 3) * 0.08,
      });
      this.constrainToArena(this.clones[this.clones.length - 1]);
      this.spawnBurst(sx, sy, '#5cf0d4', 16, 175);
      this.shockwaves.push({
        x: sx,
        y: sy,
        radius: 12,
        maxRadius: 110,
        age: 0,
        duration: 0.36,
        color: '#5cf0d4',
        lineWidth: 4,
      });
    }
    this.addFloatingText(
      this.player.x,
      this.player.y - 38,
      count > 1 ? `${count} نسخ ظل!` : 'نسخة الظل! (١٠ ث)',
      '#6ef7dc',
      16,
      true
    );
    this.emitHud();
  }

  public setTouchMove(x: number, y: number) {
    this.touchMoveX = clamp(x, -1, 1);
    this.touchMoveY = clamp(y, -1, 1);
  }

  public triggerTouchAction(action: 'slash' | 'dash' | 'parry' | 'spin' | 'thrust' | 'clone' | 'sunburst') {
    audio.unlock();
    if (this.state !== 'PLAYING') return;
    if (action === 'slash') this.player.slashBuffer = 0.16;
    if (action === 'dash') this.player.dashBuffer = 0.16;
    if (action === 'parry') this.player.parryBuffer = 0.18;
    if (action === 'spin') this.player.spinBuffer = 0.18;
    if (action === 'thrust') this.player.thrustBuffer = 0.18;
    if (action === 'clone') this.triggerClone();
    if (action === 'sunburst') this.executeSunburst();
  }

  private resetRun() {
    this.score = 0;
    this.wave = 0;
    this.kills = 0;
    this.parries = 0;
    this.perfectDodges = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.bestStreakRank = 'NONE';
    this.lastAnnouncedRank = 'NONE';
    this.runTime = 0;
    this.runStats = null;
    this.waveQueue = [];
    this.waveSpawnTimer = 0;
    this.waveClearDelay = 0;
    this.waveBannerTimer = 0;
    this.activeBossId = null;
    this.waveDifficultyPct = 0;
    this.buildStats = createBaseBuildStats();
    this.collectedUpgrades = 0;
    this.familyCounts.clear();
    this.shownUpgradeIds.clear();
    this.upgradeChoices = [];
    this.rerollsLeft = 1;
    this.nextStreakStormCombo = 20;
    this.shield = 0;
    this.shieldRegenTimer = 0;
    this.orbitAngle = 0;
    this.orbitHitCooldown.clear();
    this.lockedTarget = null;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.shakeMag = 0;
    this.screenFlash = 0;
    this.impactFrameTimer = 0;
    this.speedLineTimer = 0;
    this.domainDarkTimer = 0;
    this.cameraZoom = 1;
    this.barrageCooldown = 0;
    this.barrageQueue = [];
    this.spinTickTimer = 0;

    this.player = this.createPlayer();
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.slashArcs = [];
    this.slashRibbons = [];
    this.groundCracks = [];
    this.parryRings = [];
    this.shockwaves = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.floatingTexts = [];
    this.spawnIndicators = [];
    this.clones = [];
    this.cloneCooldown = 0;
    this.keys.clear();
    this.mouseDownLeft = false;
  }

  private beginWave(waveNum: number) {
    this.wave = waveNum;
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const scaling = this.getWaveScaling(waveNum);
    this.waveDifficultyPct = scaling.pct;
    const isBossWave = waveNum % 5 === 0;
    const queue: EnemyKind[] = [];

    // Restore spirit shield at start of every wave
    this.shield = this.buildStats.maxShield;
    this.shieldRegenTimer = 0;

    if (isBossWave) {
      queue.push('warden');
      if (waveNum >= 8) queue.push('warden'); // Twin Wardens starting Wave 8+!
      if (waveNum >= 15) queue.push('warden'); // Triple Wardens starting Wave 15+!
      const escort = Math.max(5, Math.round((5 + waveNum * 0.65) * cfg.enemyCountMult));
      for (let i = 0; i < escort; i++) {
        const mod = i % 4;
        queue.push(mod === 0 ? 'raider' : mod === 1 ? 'archer' : mod === 2 ? 'wisp' : 'brute');
      }
      this.waveBannerTitle =
        waveNum >= 15
          ? `الموجة ${waveNum} · الحرّاس الثلاثة`
          : waveNum >= 8
          ? `الموجة ${waveNum} · الحارسان`
          : `الموجة ${waveNum} · حارس المعبد`;
      this.waveBannerSubtitle = `قوة +${scaling.pct}٪ · ذكاء تكتيكي ${Math.round(scaling.smartDodgeChance * 100)}٪`;
      audio.playBossHorn();
    } else {
      const total = Math.round((6 + waveNum * 3.8) * cfg.enemyCountMult);
      for (let i = 0; i < total; i++) {
        const roll = Math.random();
        if (waveNum >= 3 && roll < Math.min(0.28, 0.16 + waveNum * 0.012)) {
          queue.push('wisp');
        } else if (waveNum >= 2 && roll < Math.min(0.52, 0.30 + waveNum * 0.018)) {
          queue.push('brute');
        } else if (waveNum >= 2 && roll < 0.74) {
          queue.push('archer');
        } else {
          queue.push('raider');
        }
      }
      this.waveBannerTitle = `الموجة ${waveNum}`;
      this.waveBannerSubtitle =
        waveNum === 1
          ? 'لكل خصم عقل تكتيكي · ابنِ سلسلتك'
          : `قوة +${scaling.pct}٪ · ذكاء ${Math.round(scaling.smartDodgeChance * 100)}٪ · ${queue.length} خصماً`;
    }

    this.waveQueue = queue;
    this.waveSpawnTimer = 0.4;
    this.waveClearDelay = 0;
    this.waveBannerTimer = 2.6;
    this.activeBossId = null;

    if (this.wave > this.bestWave) {
      this.bestWave = this.wave;
      saveValue(STORAGE_BEST_WAVE, String(this.bestWave));
    }
  }

  private getSpawnPosition(kind: EnemyKind): { x: number; y: number } {
    const halfW = ARENA_WIDTH / 2 - 58;
    const halfH = ARENA_HEIGHT / 2 - 58;
    if (kind === 'warden') {
      return { x: 0, y: -halfH + 45 };
    }
    for (let tries = 0; tries < 20; tries++) {
      const side = Math.floor(Math.random() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) {
        x = (Math.random() - 0.5) * (ARENA_WIDTH - 140);
        y = -halfH;
      } else if (side === 1) {
        x = (Math.random() - 0.5) * (ARENA_WIDTH - 140);
        y = halfH;
      } else if (side === 2) {
        x = -halfW;
        y = (Math.random() - 0.5) * (ARENA_HEIGHT - 140);
      } else {
        x = halfW;
        y = (Math.random() - 0.5) * (ARENA_HEIGHT - 140);
      }
      if (dist(x, y, this.player.x, this.player.y) > 220) {
        return { x, y };
      }
    }
    return { x: halfW * 0.8, y: -halfH * 0.8 };
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number) {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const scaling = this.getWaveScaling(this.wave);
    const waveScale = scaling.hpScale;
    let hp = 42;
    let radius = 16;
    let speed = 152;
    let scoreValue = 100;

    if (kind === 'raider') {
      hp = 54 * waveScale;
      radius = 16;
      speed = 182 * scaling.speedScale;
      scoreValue = 115;
    } else if (kind === 'archer') {
      hp = 46 * waveScale;
      radius = 16;
      speed = 124 * scaling.speedScale;
      scoreValue = 155;
    } else if (kind === 'brute') {
      hp = 165 * waveScale;
      radius = 25;
      speed = 104 * scaling.speedScale;
      scoreValue = 250;
    } else if (kind === 'wisp') {
      hp = 78 * waveScale;
      radius = 17;
      speed = 136 * scaling.speedScale;
      scoreValue = 200;
    } else if (kind === 'warden') {
      hp = (780 + this.wave * 175) * cfg.enemyHpMult * (1 + Math.max(0, this.wave - 4) * 0.14);
      radius = 34;
      speed = 148 * Math.min(1.6, scaling.speedScale);
      scoreValue = 1600;
    }

    if (kind !== 'warden') hp *= cfg.enemyHpMult;
    speed *= cfg.enemySpeedMult;

    // Assign an independent tactical AI brain per bot
    const brainPool: EnemyBrainRole[] =
      kind === 'warden'
        ? ['duelist', 'tactician', 'berserker']
        : kind === 'brute'
        ? ['berserker', 'protector', 'duelist']
        : kind === 'archer'
        ? ['tactician', 'ambusher', 'flanker']
        : kind === 'wisp'
        ? ['tactician', 'flanker', 'protector']
        : ['flanker', 'duelist', 'ambusher', 'berserker'];
    const brain = brainPool[(this.nextId + Math.floor(Math.random() * brainPool.length)) % brainPool.length];

    // Wave elites & Wardens carry tactical guard armor to resist burst/OP attacks
    const roundedHp = Math.round(hp);
    const hasArmor =
      kind === 'warden' ||
      brain === 'protector' ||
      (this.wave >= 2 && Math.random() < scaling.armorChance);
    const armorHp = hasArmor
      ? Math.round(
          kind === 'warden'
            ? roundedHp * 0.34
            : kind === 'brute'
            ? roundedHp * 0.42
            : roundedHp * 0.32
        )
      : 0;

    const enemy: Enemy = {
      id: this.nextId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: roundedHp,
      maxHp: roundedHp,
      speed,
      angle: Math.atan2(this.player.y - y, this.player.x - x),
      state: 'chase',
      stateTimer: 0,
      actionCooldown: (kind === 'warden' ? 1.05 : 0.55 + Math.random() * 0.75) * scaling.aggressionScale,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      animPhase: Math.random() * Math.PI * 2,
      telegraphX: x,
      telegraphY: y,
      telegraphAngle: 0,
      telegraphRadius: 0,
      attackPattern: 0,
      spawnAnim: 1,
      scoreValue,
      dashTargetX: x,
      dashTargetY: y,
      hitBySlashId: -1,
      shielded: false,
      windupDuration: 0.55 * scaling.aggressionScale,
      brain,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      dodgeCooldown: 0.6 + Math.random() * 0.8,
      dodgeTimer: 0,
      dodgeDirX: 0,
      dodgeDirY: 0,
      brainTimer: 0.8 + Math.random() * 1.4,
      targetCloneId: null,
      retreatTimer: 0,
      adaptHits: 0,
      armorHp,
      maxArmorHp: armorHp,
      shieldPulseCd: 4.5 + Math.random() * 2.5,
      enraged: false,
    };

    if (kind === 'warden') this.activeBossId = enemy.id;
    this.enemies.push(enemy);
    this.spawnBurst(x, y, kind === 'warden' ? PALETTE.vermilion : PALETTE.gold, kind === 'warden' ? 22 : 10, 140);
  }

  private addShake(amount: number) {
    if (this.reducedMotion) return;
    this.shakeMag = Math.max(this.shakeMag, amount);
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    size = 14,
    isCallout = false
  ) {
    this.floatingTexts.push({
      x,
      y,
      vy: isCallout ? -58 : -44,
      text,
      color,
      size,
      age: 0,
      duration: isCallout ? 0.95 : 0.62,
      isCallout,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed = 170) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2.5 + Math.random() * 4,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.35,
        color,
        gravity: 0,
        drag: 5.5,
        shape: Math.random() < 0.35 ? 'spark' : 'circle',
        angle: a,
        spin: 0,
      });
    }
  }

  private spawnLeafBurst(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 45 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 4 + Math.random() * 5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        color: PALETTE.leafColors[i % PALETTE.leafColors.length],
        gravity: 30,
        drag: 2.6,
        shape: 'leaf',
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 9,
      });
    }
  }

  private addScore(basePoints: number) {
    const mult = getStreakTier(this.combo).mult;
    const diffMult = DIFFICULTY_CONFIGS[this.difficulty].scoreMult;
    this.score += Math.round(basePoints * mult * diffMult * this.buildStats.scoreMult);
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      saveValue(STORAGE_BEST_SCORE, String(this.bestScore));
    }
  }

  private bumpCombo(amount = 1) {
    const gained = amount + this.buildStats.streakGainBonus;
    this.combo += gained;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboTimer = this.comboDuration + this.buildStats.streakDurationBonus;

    const tier = getStreakTier(this.combo);
    if (RANK_ORDER[tier.rank] > RANK_ORDER[this.bestStreakRank]) {
      this.bestStreakRank = tier.rank;
    }
    if (tier.rank !== 'NONE' && tier.rank !== 'D' && RANK_ORDER[tier.rank] > RANK_ORDER[this.lastAnnouncedRank]) {
      this.lastAnnouncedRank = tier.rank;
      this.addFloatingText(this.player.x, this.player.y - 44, `${tier.label}! (${tier.rank})`, tier.color, 18, true);
      this.shockwaves.push({
        x: this.player.x,
        y: this.player.y,
        radius: 14,
        maxRadius: 92,
        age: 0,
        duration: 0.34,
        color: tier.color,
        lineWidth: 3.5,
      });
      audio.playPerfectDodge();
      if (this.buildStats.streakStormLevel > 0) {
        this.triggerStreakStorm();
      }
    } else if (this.buildStats.streakStormLevel > 0 && this.combo >= this.nextStreakStormCombo) {
      this.nextStreakStormCombo = this.combo + 20;
      this.triggerStreakStorm();
    }
  }

  private gainSunburst(amount: number) {
    // Slightly slower base charge so the 400-strike domain rewards real streaks
    this.player.sunburst = Math.min(100, this.player.sunburst + amount * 0.72 * this.buildStats.sunburstChargeMult);
  }

  private advanceTutorial(doneAction: TutorialStepId) {
    if (this.tutorialDone || this.tutorialSkipped || this.tutorialStep === 'done') return;
    if (this.tutorialStep === doneAction) {
      const idx = TUTORIAL_STEPS.findIndex((s) => s.id === this.tutorialStep);
      if (idx >= 0 && idx < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep = TUTORIAL_STEPS[idx + 1].id;
        audio.playPickup(idx + 2, false);
        this.emitHud();
      } else {
        this.tutorialStep = 'done';
        this.tutorialDone = true;
        this.tutorialFinishDelay = 2.0;
        saveValue(STORAGE_TUTORIAL_DONE, '1');
        audio.playWaveClear();
        this.addFloatingText(this.player.x, this.player.y - 42, 'أحسنت! انطلق للقتال', PALETTE.gold, 17, true);
        this.emitHud();
      }
    }
  }

  private tick(rawDt: number) {
    this.clock += rawDt;
    this.updateAmbientLeaves(rawDt);

    if (this.state === 'TITLE_MENU') {
      this.player.aimAngle = -Math.PI / 4 + Math.sin(this.clock * 0.55) * 0.12;
      this.updateScarf(rawDt, 28, Math.sin(this.clock * 1.4) * 10);
      this.updateParticles(rawDt);
      this.hudEmitTimer += rawDt;
      if (this.hudEmitTimer >= 0.25) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.state === 'PAUSED' || this.state === 'ROUND_SUMMARY' || this.state === 'GAME_OVER') {
      this.updateParticles(rawDt * 0.35);
      this.updateFloatingTexts(rawDt * 0.35);
      return;
    }

    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - rawDt * 2.8);
    if (this.shakeMag > 0) {
      this.shakeMag = Math.max(0, this.shakeMag - rawDt * 38);
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      return;
    }

    let dt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      dt = rawDt * 0.38;
    }

    this.runTime += dt;
    if (this.waveBannerTimer > 0) this.waveBannerTimer = Math.max(0, this.waveBannerTimer - rawDt);
    if (this.tutorialFinishDelay > 0) this.tutorialFinishDelay = Math.max(0, this.tutorialFinishDelay - rawDt);

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
        this.lastAnnouncedRank = 'NONE';
        this.nextStreakStormCombo = 20;
      }
    }

    this.cloneCooldown = Math.max(0, this.cloneCooldown - dt);
    this.barrageCooldown = Math.max(0, this.barrageCooldown - dt);
    this.impactFrameTimer = Math.max(0, this.impactFrameTimer - rawDt);
    this.speedLineTimer = Math.max(0, this.speedLineTimer - rawDt);
    this.domainDarkTimer = Math.max(0, this.domainDarkTimer - rawDt);
    this.cameraZoom = lerp(this.cameraZoom, 1, Math.min(1, rawDt * 5.2));

    // Process scheduled multi-hit flurry waves (Omni-Barrage & 400-Cut Domain!)
    for (let i = this.barrageQueue.length - 1; i >= 0; i--) {
      const pulse = this.barrageQueue[i];
      pulse.timer -= dt;
      if (pulse.timer <= 0) {
        const px = this.player.x;
        const py = this.player.y;
        this.addShake(8);
        audio.playSlash(i % 3);
        for (const e of this.enemies) {
          if (e.hp > 0 && dist(px, py, e.x, e.y) <= pulse.radius + e.radius) {
            const ang = Math.atan2(e.y - py, e.x - px);
            this.damageEnemy(e, pulse.damage, ang, 160, true);
            this.spawnBurst(e.x, e.y, this.lofiColors[i % this.lofiColors.length], 4, 150);
          }
        }
        this.barrageQueue.splice(i, 1);
      }
    }

    if (this.buildStats.maxShield > 0 && this.shield < this.buildStats.maxShield) {
      this.shieldRegenTimer += dt;
      if (this.shieldRegenTimer >= 14) {
        this.shieldRegenTimer = 0;
        this.shield += 1;
        this.addFloatingText(this.player.x, this.player.y - 34, 'تجدّد الدرع!', '#5be6bc', 14, true);
      }
    }
    this.updateWaves(dt);
    this.updatePlayer(dt);
    this.updateOrbitBlades(dt);
    this.updateClones(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateWaves(dt: number) {
    for (let i = this.spawnIndicators.length - 1; i >= 0; i--) {
      const ind = this.spawnIndicators[i];
      ind.timer += dt;
      if (ind.timer >= ind.duration) {
        this.spawnEnemy(ind.kind, ind.x, ind.y);
        this.spawnIndicators.splice(i, 1);
      }
    }

    const maxConcurrent = 6 + Math.min(8, this.wave);
    if (this.waveQueue.length > 0 && this.enemies.length + this.spawnIndicators.length < maxConcurrent) {
      this.waveSpawnTimer -= dt;
      if (this.waveSpawnTimer <= 0) {
        const nextKind = this.waveQueue.shift()!;
        const pos = this.getSpawnPosition(nextKind);
        this.spawnIndicators.push({
          x: pos.x,
          y: pos.y,
          kind: nextKind,
          timer: 0,
          duration: nextKind === 'warden' ? 0.95 : 0.65,
        });
        this.waveSpawnTimer = nextKind === 'warden' ? 1.4 : Math.max(0.32, 0.95 - this.wave * 0.045);
      }
    }

    if (
      this.waveQueue.length === 0 &&
      this.spawnIndicators.length === 0 &&
      this.enemies.length === 0
    ) {
      if (this.waveClearDelay === 0) {
        audio.playWaveClear();
        this.addScore(150 * this.wave);
        this.addFloatingText(this.player.x, this.player.y - 42, 'تم تطهير الموجة', PALETTE.gold, 18, true);
        this.spawnLeafBurst(this.player.x, this.player.y, 18);
      }
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 1.0) {
        this.rerollsLeft = 1;
        const choices = rollUpgrades(3, this.wave, this.shownUpgradeIds);
        for (const c of choices) this.shownUpgradeIds.add(c.id);
        this.upgradeChoices = choices;
        this.state = 'ROUND_SUMMARY';
        this.mouseDownLeft = false;
        this.emitHud();
      }
    }
  }

  private getNearestEnemyAngle(): number | null {
    let best: Enemy | null = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      const d = dist(this.player.x, this.player.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best ? Math.atan2(best.y - this.player.y, best.x - this.player.x) : null;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 5);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.parryCooldown = Math.max(0, p.parryCooldown - dt);
    p.parryTimer = Math.max(0, p.parryTimer - dt);
    p.spinCooldown = Math.max(0, p.spinCooldown - dt);
    p.thrustCooldown = Math.max(0, p.thrustCooldown - dt);
    p.slashCooldown = Math.max(0, p.slashCooldown - dt);
    p.comboResetTimer = Math.max(0, p.comboResetTimer - dt);
    p.attackMoveBoost = Math.max(0, p.attackMoveBoost - dt);
    p.perfectDodgeCooldown = Math.max(0, p.perfectDodgeCooldown - dt);
    p.dashStrikeArmed = Math.max(0, p.dashStrikeArmed - dt);
    p.slashBuffer = Math.max(0, p.slashBuffer - dt);
    p.dashBuffer = Math.max(0, p.dashBuffer - dt);
    p.parryBuffer = Math.max(0, p.parryBuffer - dt);
    p.spinBuffer = Math.max(0, p.spinBuffer - dt);
    p.thrustBuffer = Math.max(0, p.thrustBuffer - dt);
    p.weaponSwingTimer = Math.max(0, p.weaponSwingTimer - dt);

    if (p.weaponSwingTimer <= 0 && p.spinTimer <= 0 && p.thrustTimer <= 0) {
      p.weaponKind = 'idle';
    }
    if (p.comboResetTimer <= 0) p.comboStep = 0;

    // Input direction
    let mx = this.touchMoveX;
    let my = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    // Smart Magnetic Aim-Assist (makes mouse combat effortless and snappy!)
    this.lockedTarget = null;
    if (this.mouseMoved) {
      const rawAngle = Math.atan2(this.mouseWorldY - p.y, this.mouseWorldX - p.x);
      const cursorDist = dist(p.x, p.y, this.mouseWorldX, this.mouseWorldY);
      if (this.smartAim && this.enemies.length > 0) {
        let bestTarget: Enemy | null = null;
        let bestScore = Infinity;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d > 460) continue;
          const toE = Math.atan2(e.y - p.y, e.x - p.x);
          const diff = Math.abs(angleDiff(toE, rawAngle));
          // Generous 55° cone around cursor, OR auto-grab very close threat if cursor hovers near hero
          if (diff <= 0.96 || (cursorDist < 75 && d < 260)) {
            const score = diff * 190 + d * 0.45;
            if (score < bestScore) {
              bestScore = score;
              bestTarget = e;
            }
          }
        }
        if (bestTarget) {
          this.lockedTarget = bestTarget;
          const targetAngle = Math.atan2(bestTarget.y - p.y, bestTarget.x - p.x);
          p.aimAngle = p.aimAngle + angleDiff(targetAngle, p.aimAngle) * Math.min(1, 22 * dt);
        } else {
          p.aimAngle = rawAngle;
        }
      } else {
        p.aimAngle = rawAngle;
      }
    } else {
      const auto = this.getNearestEnemyAngle();
      if (auto !== null) p.aimAngle = auto;
      else if (len > 0.1) p.aimAngle = Math.atan2(my, mx);
    }

    // 1. Trigger Dash
    if (p.dashBuffer > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0 && p.thrustTimer <= 0) {
      p.dashBuffer = 0;
      p.dashTimer = 0.17;
      p.dashCooldown = p.dashMaxCooldown;
      p.invulnTimer = Math.max(p.invulnTimer, 0.24);
      p.dashStrikeArmed = 0.3;
      if (len > 0.1) {
        p.dashDirX = mx;
        p.dashDirY = my;
      } else {
        p.dashDirX = Math.cos(p.aimAngle);
        p.dashDirY = Math.sin(p.aimAngle);
      }
      audio.playDash();
      this.spawnBurst(p.x, p.y, PALETTE.ivory, 7, 110);
      this.advanceTutorial('dash');

      const petalCount = this.buildStats.petalBurst;
      if (petalCount > 0) {
        for (let k = 0; k < petalCount; k++) {
          const spreadA = Math.atan2(-p.dashDirY, -p.dashDirX) + (k - (petalCount - 1) / 2) * 0.42;
          this.projectiles.push({
            id: this.nextId++,
            x: p.x,
            y: p.y,
            vx: Math.cos(spreadA) * (45 + k * 14),
            vy: Math.sin(spreadA) * (45 + k * 14),
            radius: 18 + Math.min(16, petalCount * 2),
            damage: Math.round((38 + petalCount * 12) * this.buildStats.damageMult),
            fromPlayer: true,
            reflected: false,
            kind: 'petal',
            life: 0,
            maxLife: 1.15,
            angle: Math.random() * Math.PI * 2,
            color: '#e86a2e',
            explosive: true,
            hitIds: new Set(),
          });
        }
      }
    }

    // 2. Trigger Parry / Deflect Burst
    if (p.parryBuffer > 0 && p.parryCooldown <= 0) {
      p.parryBuffer = 0;
      this.executeParry();
    }

    // 3. Trigger Whirlwind Spin (R)
    if (p.spinBuffer > 0 && p.spinCooldown <= 0 && p.spinTimer <= 0 && p.thrustTimer <= 0) {
      p.spinBuffer = 0;
      this.executeWhirlwindSpin();
    }

    // 4. Trigger Ember Lunge Thrust (F)
    if (p.thrustBuffer > 0 && p.thrustCooldown <= 0 && p.thrustTimer <= 0 && p.spinTimer <= 0) {
      p.thrustBuffer = 0;
      this.executeEmberThrust();
    }

    // 5. Continuous hold-to-slash or buffered slash
    if (this.mouseDownLeft) {
      p.slashBuffer = Math.max(p.slashBuffer, 0.08);
    }
    if (p.slashBuffer > 0 && p.slashCooldown <= 0 && p.spinTimer <= 0 && p.thrustTimer <= 0) {
      p.slashBuffer = 0;
      this.executeSlash();
    }

    // Handle active Whirlwind Spin ticks
    if (p.spinTimer > 0) {
      p.spinTimer = Math.max(0, p.spinTimer - dt);
      p.spinAngleOffset += dt * 24;
      p.weaponKind = 'spin';
      this.spinTickTimer -= dt;
      if (this.spinTickTimer <= 0) {
        this.spinTickTimer = 0.14;
        this.spinSlashId = this.nextId++;
        const tier = getStreakTier(this.combo);
        const radius = 104 * Math.min(1.65, 1 + (this.buildStats.reachMult - 1) * 0.6);
        const dmg = Math.round(30 * this.buildStats.damageMult * this.buildStats.spinDmgMult * (1 + tier.damageBonus));

        this.slashArcs.push({
          x: p.x,
          y: p.y,
          angle: p.aimAngle + p.spinAngleOffset,
          radius,
          spread: Math.PI * 1.9,
          comboStep: 3,
          age: 0,
          duration: 0.18,
          dir: 1,
          isDashStrike: false,
          isSpin: true,
          isThrust: false,
          streakTier: tier.visualTier,
        });

        for (const proj of this.projectiles) {
          if (!proj.fromPlayer && dist(p.x, p.y, proj.x, proj.y) <= radius + proj.radius) {
            this.reflectProjectile(proj, Math.atan2(proj.y - p.y, proj.x - p.x), false);
          }
        }
        for (const e of this.enemies) {
          if (e.hitBySlashId === this.spinSlashId) continue;
          if (dist(p.x, p.y, e.x, e.y) <= radius + e.radius) {
            e.hitBySlashId = this.spinSlashId;
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, dmg, ang, 250, true);
          }
        }
      }
    }

    // Velocity integration
    const baseSpeed = 286 * this.buildStats.moveSpeedMult;
    if (p.thrustTimer > 0) {
      p.thrustTimer = Math.max(0, p.thrustTimer - dt);
      p.weaponKind = 'thrust';
      const thrustSpeed = 910;
      p.vx = p.thrustDirX * thrustSpeed;
      p.vy = p.thrustDirY * thrustSpeed;

      this.afterimages.push({
        x: p.x,
        y: p.y,
        angle: Math.atan2(p.thrustDirY, p.thrustDirX),
        age: 0,
        duration: 0.24,
        color: '#e85d35',
      });
      this.spawnBurst(p.x, p.y, PALETTE.gold, 2, 70);

      // Pierce all enemies along the blazing thrust line
      const tier = getStreakTier(this.combo);
      const dmg = Math.round(62 * this.buildStats.damageMult * this.buildStats.thrustDmgMult * (1 + tier.damageBonus));
      for (const e of this.enemies) {
        if (p.thrustHitIds.has(e.id)) continue;
        if (dist(p.x, p.y, e.x, e.y) < p.radius + e.radius + 26) {
          p.thrustHitIds.add(e.id);
          const ang = Math.atan2(p.thrustDirY, p.thrustDirX);
          this.damageEnemy(e, dmg, ang, 410, true);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
          this.addShake(7);
        }
      }
    } else if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dashSpeed = 780 * Math.min(1.4, 1 + (this.buildStats.moveSpeedMult - 1) * 0.5);
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;

      this.afterimages.push({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        age: 0,
        duration: 0.22,
        color: '#f2b749',
      });

      if (p.perfectDodgeCooldown <= 0) {
        for (const proj of this.projectiles) {
          if (proj.fromPlayer) continue;
          if (dist(p.x, p.y, proj.x, proj.y) < p.radius + proj.radius + 26) {
            p.perfectDodgeCooldown = 0.75;
            this.perfectDodges += 1;
            this.slowMoTimer = 0.18;
            this.gainSunburst(16);
            this.bumpCombo(1);
            this.addScore(90);
            audio.playPerfectDodge();
            this.addFloatingText(p.x, p.y - 32, 'تفادي مثالي!', PALETTE.gold, 14, true);
            this.shockwaves.push({
              x: p.x,
              y: p.y,
              radius: 10,
              maxRadius: 72,
              age: 0,
              duration: 0.28,
              color: PALETTE.creamGlow,
              lineWidth: 2.5,
            });
            break;
          }
        }
      }
    } else {
      const multSpeed = p.spinTimer > 0 ? 0.68 : 1;
      const targetVx = mx * baseSpeed * multSpeed;
      const targetVy = my * baseSpeed * multSpeed;
      p.vx = lerp(p.vx, targetVx, Math.min(1, 16 * dt));
      p.vy = lerp(p.vy, targetVy, Math.min(1, 16 * dt));
    }

    const prevX = p.x;
    const prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    this.constrainToArena(p);
    this.resolvePillarCollisions(p);

    // Tutorial movement tracking
    if (this.tutorialStep === 'move') {
      this.tutorialMoveDist += dist(prevX, prevY, p.x, p.y);
      if (this.tutorialMoveDist >= 115) {
        this.advanceTutorial('move');
      }
    }

    // Subtle footstep ripples & high-streak ember trail!
    const speedMag = Math.hypot(p.vx, p.vy);
    const tier = getStreakTier(this.combo);
    if (speedMag > 65) {
      p.walkCycle += dt * speedMag * 0.045;
      this.rippleTimer += dt;
      if (this.rippleTimer >= 0.13) {
        this.rippleTimer = 0;
        if (this.isInPond(p.x, p.y)) {
          this.shockwaves.push({
            x: p.x,
            y: p.y + 8,
            radius: 4,
            maxRadius: 28,
            age: 0,
            duration: 0.45,
            color: 'rgba(220, 250, 248, 0.55)',
            lineWidth: 2,
          });
        } else {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 10,
            y: p.y + 13,
            vx: -p.vx * 0.12 + (Math.random() - 0.5) * 20,
            vy: -p.vy * 0.12 + (Math.random() - 0.5) * 20,
            size: 3 + Math.random() * 2.5,
            life: 0,
            maxLife: 0.3,
            color: tier.visualTier >= 2 ? tier.color : 'rgba(232, 222, 198, 0.55)',
            gravity: 0,
            drag: 4,
            shape: 'circle',
            angle: 0,
            spin: 0,
          });
        }
      }
    }

    // Blazing ember sparks on scarf at A / S / SS streaks
    if (tier.visualTier >= 2 && Math.random() < 0.28) {
      const tip = p.scarf[p.scarf.length - 1];
      this.particles.push({
        x: tip.x + (Math.random() - 0.5) * 6,
        y: tip.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 28,
        vy: -30 - Math.random() * 28,
        size: 2.2 + Math.random() * 2,
        life: 0,
        maxLife: 0.32,
        color: tier.color,
        gravity: 0,
        drag: 2,
        shape: 'circle',
        angle: 0,
        spin: 0,
      });
    }

    this.updateScarf(dt, 18, Math.sin(this.clock * 2.2) * 8);
  }

  private updateScarf(dt: number, windX: number, windY: number) {
    const p = this.player;
    const anchorX = p.x - Math.cos(p.aimAngle) * 7;
    const anchorY = p.y - Math.sin(p.aimAngle) * 7;
    p.scarf[0].x = anchorX;
    p.scarf[0].y = anchorY;
    const segLen = 5.4;
    for (let i = 1; i < p.scarf.length; i++) {
      const prev = p.scarf[i - 1];
      const cur = p.scarf[i];
      cur.x += (windX + Math.sin(this.clock * 7 + i * 0.8) * 16) * dt;
      cur.y += (windY + Math.cos(this.clock * 6 + i * 0.9) * 12) * dt;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 0.001;
      cur.x = prev.x + (dx / d) * segLen;
      cur.y = prev.y + (dy / d) * segLen;
    }
  }

  private executeWhirlwindSpin() {
    const p = this.player;
    p.spinTimer = 0.42;
    p.spinCooldown = p.spinMaxCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, 0.3);
    p.weaponKind = 'spin';
    this.spinTickTimer = 0;
    audio.playSpin();
    this.addShake(5.5);
    this.spawnLeafBurst(p.x, p.y, 10);
    this.addFloatingText(p.x, p.y - 34, 'دوّامة النصل!', PALETTE.gold, 14, true);
    this.advanceTutorial('special');
  }

  private executeEmberThrust() {
    const p = this.player;
    p.thrustTimer = 0.22;
    p.thrustCooldown = p.thrustMaxCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    p.thrustDirX = Math.cos(p.aimAngle);
    p.thrustDirY = Math.sin(p.aimAngle);
    p.thrustHitIds.clear();
    p.weaponKind = 'thrust';
    audio.playThrust();
    this.addShake(6.5);

    this.slashArcs.push({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      radius: 118,
      spread: 0.72,
      comboStep: 3,
      age: 0,
      duration: 0.24,
      dir: 1,
      isDashStrike: false,
      isSpin: false,
      isThrust: true,
      streakTier: getStreakTier(this.combo).visualTier,
    });
    this.addFloatingText(p.x, p.y - 34, 'طعنة الجمر!', '#f08a38', 14, true);
    this.advanceTutorial('special');
  }

  private executeSlash() {
    const p = this.player;
    const bs = this.buildStats;
    const tier = getStreakTier(this.combo);
    const isDashStrike = p.dashStrikeArmed > 0;
    const comboStep = p.comboStep; // 0, 1, 2, 3 (4-hit dynamic combo!)
    const dir = comboStep % 2 === 1 ? -1 : 1;
    const isFinisher = comboStep === 3;

    const baseReach = isFinisher ? 122 : comboStep === 2 ? 106 : 94;
    const reach = baseReach * bs.reachMult * (isDashStrike ? 1.15 : 1);
    const spread = isFinisher ? 2.85 : comboStep === 2 ? 1.75 : 2.18;
    const baseDmg =
      (isFinisher ? 58 : comboStep === 2 ? 42 : 34) *
      bs.damageMult *
      (1 + tier.damageBonus) *
      (isDashStrike ? 1.3 : 1);

    const slashId = this.nextId++;
    const speedFactor = (tier.visualTier >= 1 ? 0.86 : 1) / bs.attackSpeedMult;
    p.slashCooldown = Math.max(0.07, (isFinisher ? 0.27 : 0.175) * speedFactor);
    p.comboResetTimer = 0.92;
    p.comboStep = (comboStep + 1) % 4;
    p.dashStrikeArmed = 0;

    p.weaponKind = 'slash';
    p.weaponSwingDir = dir;
    p.weaponSwingDuration = isFinisher ? 0.24 : 0.17;
    p.weaponSwingTimer = p.weaponSwingDuration;

    if (p.dashTimer <= 0) {
      const lunge = isFinisher ? 190 : comboStep === 2 ? 210 : 115;
      p.vx += Math.cos(p.aimAngle) * lunge;
      p.vy += Math.sin(p.aimAngle) * lunge;
    }

    audio.playSlash(Math.min(2, comboStep));
    this.slashArcs.push({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      radius: reach,
      spread,
      comboStep,
      age: 0,
      duration: isFinisher ? 0.25 : 0.18,
      dir,
      isDashStrike,
      isSpin: false,
      isThrust: comboStep === 2,
      streakTier: tier.visualTier,
    });

    if (this.tutorialStep === 'slash') {
      this.tutorialSlashCount += 1;
      if (this.tutorialSlashCount >= 2) this.advanceTutorial('slash');
    }

    // Crescent projectile waves on 3rd & 4th hits (or dash strikes)
    if (((comboStep === 2 || isFinisher) && bs.crescentCount > 0) || isDashStrike) {
      const waveCount = (comboStep === 2 || isFinisher) && bs.crescentCount > 0 ? bs.crescentCount : 1;
      for (let i = 0; i < waveCount; i++) {
        const offset = (i - (waveCount - 1) / 2) * 0.19;
        const ang = p.aimAngle + offset;
        this.projectiles.push({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 28,
          y: p.y + Math.sin(ang) * 28,
          vx: Math.cos(ang) * 620,
          vy: Math.sin(ang) * 620,
          radius: 19,
          damage: Math.round(baseDmg * 0.85),
          fromPlayer: true,
          reflected: false,
          kind: 'crescent',
          life: 0,
          maxLife: 0.88,
          angle: ang,
          color: tier.visualTier >= 2 ? tier.color : PALETTE.vermilion,
          explosive: false,
          hitIds: new Set(),
        });
      }
    }

    // Deflect enemy projectiles caught inside slash arc
    for (const proj of this.projectiles) {
      if (proj.fromPlayer) continue;
      const d = dist(p.x, p.y, proj.x, proj.y);
      const a = Math.atan2(proj.y - p.y, proj.x - p.x);
      if (d <= reach + proj.radius && Math.abs(angleDiff(a, p.aimAngle)) <= spread * 0.56) {
        this.reflectProjectile(proj, p.aimAngle, false);
      }
    }

    let landed = 0;
    for (const e of this.enemies) {
      if (e.hitBySlashId === slashId) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d <= reach + e.radius) {
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        if (Math.abs(angleDiff(a, p.aimAngle)) <= spread * 0.56 || d < p.radius + e.radius + 14) {
          e.hitBySlashId = slashId;
          landed += 1;
          const rolledCrit = isFinisher || isDashStrike || Math.random() < bs.critChance;
          const hitDmg = Math.round(rolledCrit ? baseDmg * bs.critMult : baseDmg);
          this.damageEnemy(e, hitDmg, a, rolledCrit ? 360 : 210, rolledCrit);
          if (rolledCrit && !isFinisher && !isDashStrike) {
            this.addFloatingText(e.x, e.y - e.radius - 20, 'حاسمة!', '#ffcf5c', 13, true);
          }
          p.hitCounter += 1;

          // Chain Lightning upgrade proc every 3rd hit
          if (bs.lightningDmg > 0 && p.hitCounter % 3 === 0) {
            this.triggerChainLightning(e, 28 + bs.lightningDmg, 2 + bs.lightningJumps);
          }

          // Vitality Lifesteal proc
          const healEvery = Math.max(8, 22 - bs.lifestealLevel * 3);
          if (bs.lifestealLevel > 0 && p.hitCounter % healEvery === 0 && p.hp < p.maxHp) {
            p.hp += 1;
            this.addFloatingText(p.x, p.y - 34, '+١ قلب (مصّ الحياة)', '#f06e7a', 14, true);
          }
        }
      }
    }

    if (landed > 0) {
      const anyKill = this.enemies.some((e) => e.hp <= 0);
      this.hitstopTimer = anyKill ? 0.055 : isFinisher ? 0.044 : 0.02;
      this.addShake(anyKill ? 8.5 : isFinisher ? 6.5 : 3.2);
      if (isFinisher || anyKill) {
        this.spawnSlashRibbonStorm(
          p.x + Math.cos(p.aimAngle) * 58,
          p.y + Math.sin(p.aimAngle) * 58,
          isFinisher ? 18 : 10,
          isFinisher ? 95 : 65,
          0.1
        );
      }
      if (isFinisher) {
        this.speedLineTimer = Math.max(this.speedLineTimer, 0.16);
        this.addGroundCrack(p.x + Math.cos(p.aimAngle) * 65, p.y + Math.sin(p.aimAngle) * 65, 58, '#ffe066');
      }
    }
  }

  private executeParry() {
    const p = this.player;
    const radius = 98 * this.buildStats.parryRadiusMult;
    p.parryTimer = 0.28;
    p.parryCooldown = p.parryMaxCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    this.advanceTutorial('parry');

    let deflected = 0;

    for (const proj of this.projectiles) {
      if (proj.fromPlayer) continue;
      if (dist(p.x, p.y, proj.x, proj.y) <= radius + proj.radius) {
        const backAngle = Math.atan2(proj.y - p.y, proj.x - p.x);
        this.reflectProjectile(proj, backAngle, true);
        deflected += 1;
      }
    }

    for (const e of this.enemies) {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d <= radius + e.radius) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        e.knockVx += Math.cos(ang) * (e.kind === 'warden' ? 180 : 420);
        e.knockVy += Math.sin(ang) * (e.kind === 'warden' ? 180 : 420);
        if (e.state === 'windup' || e.state === 'attack') {
          e.state = 'stagger';
          e.stateTimer = e.kind === 'warden' ? 1.9 : 1.4;
          deflected += 1;
          this.damageEnemy(e, (e.kind === 'warden' ? 52 : 28) + this.buildStats.parryDmgBonus, ang, 220, true);
          this.addFloatingText(e.x, e.y - e.radius - 18, 'ترنّح!', PALETTE.gold, 14, true);
        }
      }
    }

    this.parryRings.push({
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: radius,
      age: 0,
      duration: 0.34,
      hitCount: deflected,
    });

    if (deflected > 0) {
      this.parries += deflected;
      this.hitstopTimer = 0.068;
      this.addShake(8);
      this.screenFlash = 0.22;
      this.screenFlashColor = '#fff4c4';
      p.parryCooldown = Math.min(p.parryCooldown, 0.52);
      this.gainSunburst(18 * deflected);
      this.bumpCombo(deflected);
      this.addScore(110 * deflected);
      audio.playParry(true);
      this.addFloatingText(p.x, p.y - 34, 'صد مثالي!', PALETTE.gold, 18, true);
    } else {
      audio.playParry(false);
    }
  }

  private reflectProjectile(proj: Projectile, fallbackAngle: number, isBellParry: boolean) {
    let targetAngle = fallbackAngle;
    let bestD = Infinity;
    for (const e of this.enemies) {
      const d = dist(proj.x, proj.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        targetAngle = Math.atan2(e.y - proj.y, e.x - proj.x);
      }
    }
    const sp = Math.hypot(proj.vx, proj.vy) * 1.48;
    proj.vx = Math.cos(targetAngle) * sp;
    proj.vy = Math.sin(targetAngle) * sp;
    proj.angle = targetAngle;
    proj.fromPlayer = true;
    proj.reflected = true;
    proj.life = 0;
    proj.maxLife = 1.6;
    proj.damage = isBellParry ? 68 : 44;
    proj.color = PALETTE.gold;
    proj.explosive = this.buildStats.parryDmgBonus > 0 && isBellParry;
    proj.hitIds.clear();
    this.spawnBurst(proj.x, proj.y, PALETTE.creamGlow, 10, 170);
  }

  private executeSunburst() {
    const p = this.player;
    if (p.sunburst < 100) return;
    p.sunburst = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 1.05);

    const radius = 480 + Math.min(200, this.buildStats.sunburstDmgBonus * 0.5);
    const totalDamage = Math.round((195 + this.buildStats.sunburstDmgBonus) * (1 + (this.buildStats.damageMult - 1) * 0.45));
    const perPulse = Math.max(24, Math.round(totalDamage * 0.28));

    audio.playSunburst();
    this.hitstopTimer = 0.095;
    this.impactFrameTimer = 0.075;
    this.speedLineTimer = 0.92;
    this.domainDarkTimer = 0.88;
    this.cameraZoom = 1.15;
    this.addShake(18);
    this.screenFlash = 0.45;
    this.screenFlashColor = '#fff4cf';

    // 400+ Lofi Anime Slash Ribbons exploding across the entire courtyard!
    this.spawnSlashRibbonStorm(0, 0, 400, 470, 0.72, true);
    this.addGroundCrack(p.x, p.y, 195, '#ff5d9e');

    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 22,
      maxRadius: radius,
      age: 0,
      duration: 0.6,
      color: PALETTE.gold,
      lineWidth: 12,
    });
    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 10,
      maxRadius: radius * 0.82,
      age: 0,
      duration: 0.48,
      color: '#7ef7ff',
      lineWidth: 7,
    });
    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 6,
      maxRadius: radius * 0.64,
      age: 0,
      duration: 0.42,
      color: '#ff5d9e',
      lineWidth: 5,
    });
    this.spawnLeafBurst(p.x, p.y, 44);
    this.spawnBurst(p.x, p.y, PALETTE.creamGlow, 38, 360);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.fromPlayer && dist(p.x, p.y, proj.x, proj.y) <= radius) {
        this.spawnBurst(proj.x, proj.y, PALETTE.gold, 6, 130);
        this.projectiles.splice(i, 1);
      }
    }

    // Immediate opening blast + 4 cascading barrage pulses!
    for (const e of this.enemies) {
      if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= radius + e.radius) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        this.damageEnemy(e, perPulse * 2, ang, 380, true);
      }
    }
    this.barrageQueue.push(
      { timer: 0.12, damage: perPulse, radius },
      { timer: 0.25, damage: perPulse, radius },
      { timer: 0.38, damage: perPulse, radius },
      { timer: 0.52, damage: Math.round(perPulse * 1.5), radius }
    );

    this.addFloatingText(p.x, p.y - 44, 'عاصفة الـ400 ضربة!', '#ffe88a', 22, true);
  }

  private triggerChainLightning(origin: Enemy, damage: number, maxJumps: number) {
    audio.playLightning();
    const hit = new Set<number>([origin.id]);
    let curX = origin.x;
    let curY = origin.y;

    for (let j = 0; j < maxJumps; j++) {
      let next: Enemy | null = null;
      let bestD = 210;
      for (const e of this.enemies) {
        if (hit.has(e.id) || e.hp <= 0) continue;
        const d = dist(curX, curY, e.x, e.y);
        if (d < bestD) {
          bestD = d;
          next = e;
        }
      }
      if (!next) break;
      hit.add(next.id);

      const pts = [{ x: curX, y: curY }];
      const steps = 4;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        pts.push({
          x: lerp(curX, next.x, t) + (Math.random() - 0.5) * 26,
          y: lerp(curY, next.y, t) + (Math.random() - 0.5) * 26,
        });
      }
      pts.push({ x: next.x, y: next.y });
      this.lightningBolts.push({ points: pts, age: 0, duration: 0.2 });

      const ang = Math.atan2(next.y - curY, next.x - curX);
      this.damageEnemy(next, damage, ang, 120, false);
      curX = next.x;
      curY = next.y;
    }
  }

  private damageEnemy(e: Enemy, amount: number, hitAngle: number, knockForce: number, isCrit: boolean) {
    if (e.hp <= 0) return;
    let dmg = Math.max(1, Math.round(amount));

    // Tactical guard armor softens OP burst until shattered!
    if (e.armorHp > 0 && e.state !== 'stagger') {
      const absorbed = Math.min(e.armorHp, Math.round(dmg * 0.58));
      e.armorHp = Math.max(0, e.armorHp - absorbed);
      dmg = Math.max(1, Math.round(dmg * 0.48));
      if (e.armorHp === 0) {
        this.spawnBurst(e.x, e.y, '#7ef7ff', 14, 210);
        this.addFloatingText(e.x, e.y - e.radius - 22, 'كُسر الدرع!', '#7ef7ff', 14, true);
        e.state = 'stagger';
        e.stateTimer = 0.55;
      }
    }

    e.hp -= dmg;
    e.hitFlash = 1;
    e.adaptHits += 1;
    if (e.brain === 'berserker' && e.hp > 0 && e.hp / e.maxHp < 0.48 && !e.enraged) {
      e.enraged = true;
      this.addFloatingText(e.x, e.y - e.radius - 20, 'غضب!', '#ff5d47', 13, true);
      this.spawnBurst(e.x, e.y, '#ff5d47', 10, 170);
    }

    const resist = e.kind === 'warden' ? 0.24 : e.kind === 'brute' ? 0.48 : 1;
    e.knockVx += Math.cos(hitAngle) * knockForce * resist;
    e.knockVy += Math.sin(hitAngle) * knockForce * resist;

    this.bumpCombo(1);
    this.gainSunburst(isCrit ? 5.2 : 3.2);

    this.spawnBurst(e.x, e.y, isCrit ? PALETTE.gold : e.armorHp > 0 ? '#7ef7ff' : '#f2ede2', isCrit ? 9 : 6, 175);
    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 14,
      e.y - e.radius - 8,
      `${dmg}`,
      isCrit ? PALETTE.gold : e.armorHp > 0 ? '#a8f8ff' : PALETTE.ivory,
      isCrit ? 16 : 13,
      false
    );

    if (e.hp <= 0) {
      audio.playHit(e.kind === 'brute' || e.kind === 'warden', true);
      this.handleEnemyDeath(e);
    } else {
      audio.playHit(isCrit, false);
    }
  }

  private handleEnemyDeath(e: Enemy) {
    this.kills += 1;
    this.addScore(e.scoreValue);
    this.gainSunburst(e.kind === 'warden' ? 35 : 8);

    this.spawnBurst(e.x, e.y, e.kind === 'warden' ? PALETTE.gold : PALETTE.vermilion, e.kind === 'warden' ? 30 : 12, 220);
    this.spawnLeafBurst(e.x, e.y, e.kind === 'warden' ? 22 : 7);

    const emberCount = e.kind === 'warden' ? 12 : e.kind === 'brute' ? 4 : 2;
    for (let i = 0; i < emberCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 110;
      this.pickups.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        value: e.kind === 'warden' ? 45 : 25,
        kind: 'ember',
        age: 0,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }

    const needHeart = this.player.hp < this.player.maxHp;
    if (e.kind === 'warden' || (needHeart && Math.random() < (e.kind === 'brute' ? 0.34 : 0.08))) {
      this.pickups.push({
        x: e.x,
        y: e.y,
        vx: (Math.random() - 0.5) * 60,
        vy: -40,
        value: 1,
        kind: 'heart',
        age: 0,
        bobOffset: 0,
      });
    }

    if (e.id === this.activeBossId) {
      this.activeBossId = null;
      this.screenFlash = 0.35;
      this.screenFlashColor = '#ffefca';
      this.addShake(14);
      this.hitstopTimer = 0.12;
      this.addFloatingText(e.x, e.y - 26, 'سقط الحارس!', PALETTE.gold, 21, true);
    }

    // Ember Nova explosion on kill
    if (this.buildStats.emberNovaDmg > 0) {
      const nr = 110 + this.buildStats.emberNovaRadius;
      const ndmg = Math.round(this.buildStats.emberNovaDmg);
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 14,
        maxRadius: nr,
        age: 0,
        duration: 0.32,
        color: '#ff6b2c',
        lineWidth: 6,
      });
      this.spawnBurst(e.x, e.y, '#ff9c38', 12, 210);
      for (const other of this.enemies) {
        if (other.id !== e.id && other.hp > 0 && dist(e.x, e.y, other.x, other.y) <= nr + other.radius) {
          const ang = Math.atan2(other.y - e.y, other.x - e.x);
          this.damageEnemy(other, ndmg, ang, 240, true);
        }
      }
    }
  }

  private updateOrbitBlades(dt: number) {
    const count = this.buildStats.orbitBlades;
    if (count <= 0) return;
    this.orbitAngle += dt * 3.8;
    const radius = 56;
    const dmg = Math.round(24 * this.buildStats.damageMult);

    for (const [id, t] of this.orbitHitCooldown.entries()) {
      if (t - dt <= 0) this.orbitHitCooldown.delete(id);
      else this.orbitHitCooldown.set(id, t - dt);
    }

    for (let i = 0; i < count; i++) {
      const a = this.orbitAngle + (i * Math.PI * 2) / count;
      const bx = this.player.x + Math.cos(a) * radius;
      const by = this.player.y + Math.sin(a) * radius;
      for (const e of this.enemies) {
        if (e.hp <= 0 || this.orbitHitCooldown.has(e.id)) continue;
        if (dist(bx, by, e.x, e.y) <= e.radius + 16) {
          this.orbitHitCooldown.set(e.id, 0.32);
          const ang = Math.atan2(e.y - this.player.y, e.x - this.player.x);
          this.damageEnemy(e, dmg, ang, 160, false);
          this.spawnBurst(bx, by, '#ffe07d', 5, 110);
        }
      }
    }
  }

  private updateClones(dt: number) {
    const cloneDmg = Math.round(38 * this.buildStats.cloneDmgMult * (1 + (this.buildStats.damageMult - 1) * 0.6));
    const livingEnemies = this.enemies.filter((e) => e.hp > 0);
    const enemyById = new Map<number, Enemy>();
    for (const e of livingEnemies) enemyById.set(e.id, e);

    // Track how many ghosts already claim each enemy so every ghost picks a DIFFERENT bot!
    const claimedCounts = new Map<number, number>();
    for (const c of this.clones) {
      if (c.targetId !== null && enemyById.has(c.targetId)) {
        claimedCounts.set(c.targetId, (claimedCounts.get(c.targetId) ?? 0) + 1);
      }
    }

    const pickUniqueTarget = (c: CloneEntity): Enemy | null => {
      if (livingEnemies.length === 0) return null;
      let best: Enemy | null = null;
      let bestScore = Infinity;

      for (const e of livingEnemies) {
        const claims = claimedCounts.get(e.id) ?? 0;
        const dToClone = dist(c.x, c.y, e.x, e.y);
        const dToPlayer = dist(this.player.x, this.player.y, e.x, e.y);

        // Huge penalty if another ghost is already fighting this bot -> forces spread!
        let score = dToClone + claims * 10000;

        // Avoid crowding the exact enemy the player is currently locked onto
        if (this.lockedTarget && this.lockedTarget.id === e.id && livingEnemies.length > 1) {
          score += 220;
        }

        // Distinct brain personality per ghost role!
        if (c.role === 'assassin') {
          if (e.kind === 'archer' || e.kind === 'wisp') score -= 340;
          score -= dToPlayer * 0.15; // Loves diving backline bots
        } else if (c.role === 'warden_slayer') {
          if (e.kind === 'warden') score -= 420;
          else if (e.kind === 'brute') score -= 280;
          score -= (e.hp / Math.max(1, e.maxHp)) * 60;
        } else if (c.role === 'flanker') {
          score -= dToPlayer * 0.25; // Prefers enemies farther from player to surround the wave
        } else {
          // hunter: fast balanced interceptor of unclaimed threats
          if (e.kind === 'raider') score -= 80;
        }

        if (score < bestScore) {
          bestScore = score;
          best = e;
        }
      }
      return best;
    };

    const roleDashColors: Record<CloneBrainRole, string> = {
      hunter: '#4de8cb',
      assassin: '#b48cff',
      flanker: '#5cc8ff',
      warden_slayer: '#f5be4f',
    };

    for (let i = this.clones.length - 1; i >= 0; i--) {
      const c = this.clones[i];
      c.life -= dt;
      if (c.life <= 0) {
        if (c.targetId !== null) {
          const prev = claimedCounts.get(c.targetId) ?? 0;
          if (prev > 1) claimedCounts.set(c.targetId, prev - 1);
          else claimedCounts.delete(c.targetId);
        }
        this.spawnBurst(c.x, c.y, roleDashColors[c.role], 14, 150);
        this.clones.splice(i, 1);
        continue;
      }

      c.slashCooldown = Math.max(0, c.slashCooldown - dt);
      c.dashCooldown = Math.max(0, c.dashCooldown - dt);
      c.weaponSwingTimer = Math.max(0, c.weaponSwingTimer - dt);
      c.retargetTimer = Math.max(0, c.retargetTimer - dt);

      // Re-evaluate target if dead, missing, shared with another ghost while free bots exist, or timer elapsed
      let target: Enemy | null = c.targetId !== null ? (enemyById.get(c.targetId) ?? null) : null;
      const shareCount = target ? (claimedCounts.get(target.id) ?? 0) : 0;
      const hasUnclaimed = livingEnemies.some((e) => (claimedCounts.get(e.id) ?? 0) === 0);

      if (!target || (shareCount > 1 && hasUnclaimed) || c.retargetTimer <= 0) {
        // Release old claim first
        if (target) {
          const prev = claimedCounts.get(target.id) ?? 0;
          if (prev > 1) claimedCounts.set(target.id, prev - 1);
          else claimedCounts.delete(target.id);
        }
        target = pickUniqueTarget(c);
        c.targetId = target ? target.id : null;
        if (target) {
          claimedCounts.set(target.id, (claimedCounts.get(target.id) ?? 0) + 1);
        }
        // Keep current unique target locked stably for ~1.1s before checking for better role matches
        c.retargetTimer = 0.85 + Math.random() * 0.55;
      }

      // Soft separation force so ghosts never overlap visually on the same pixel
      let sepX = 0;
      let sepY = 0;
      for (const other of this.clones) {
        if (other.id === c.id) continue;
        const dx = c.x - other.x;
        const dy = c.y - other.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < 84) {
          const push = (1 - d / 84) * 260;
          sepX += (dx / d) * push;
          sepY += (dy / d) * push;
        }
      }

      if (target) {
        const dToTarget = dist(c.x, c.y, target.x, target.y);
        const toAng = Math.atan2(target.y - c.y, target.x - c.x);
        c.angle = toAng;

        const moveSpeed = (c.role === 'assassin' ? 395 : c.role === 'flanker' ? 375 : 358) * c.speedMult;

        // Dash rapidly to close large gaps to own target!
        if (dToTarget > 155 && c.dashCooldown <= 0) {
          c.dashCooldown = c.role === 'assassin' ? 0.88 : 1.05;
          c.vx = Math.cos(toAng) * 740 * c.speedMult;
          c.vy = Math.sin(toAng) * 740 * c.speedMult;
          this.afterimages.push({
            x: c.x,
            y: c.y,
            angle: c.angle,
            age: 0,
            duration: 0.22,
            color: roleDashColors[c.role],
          });
        } else if (dToTarget > 62) {
          // Slight flank curve angle so ghosts circle from unique directions instead of straight lines
          const flankOffset = c.role === 'flanker' ? 0.42 * c.strafeDir : 0.14 * c.strafeDir;
          const moveAng = dToTarget > 120 ? toAng + flankOffset : toAng;
          c.vx = lerp(c.vx, Math.cos(moveAng) * moveSpeed + sepX, Math.min(1, 12 * dt));
          c.vy = lerp(c.vy, Math.sin(moveAng) * moveSpeed + sepY, Math.min(1, 12 * dt));
        } else {
          // Active strafe orbiting around its own target!
          const orbitAng = toAng + (Math.PI / 2) * c.strafeDir;
          c.vx = lerp(c.vx, Math.cos(orbitAng) * 145 + sepX, Math.min(1, 10 * dt));
          c.vy = lerp(c.vy, Math.sin(orbitAng) * 145 + sepY, Math.min(1, 10 * dt));
        }

        // Slash relentlessly when within blade range!
        if (dToTarget <= 110 && c.slashCooldown <= 0) {
          const slashId = this.nextId++;
          c.slashCooldown = c.role === 'assassin' ? 0.3 : 0.34;
          c.weaponSwingDir = c.comboStep % 2 === 0 ? 1 : -1;
          c.weaponSwingDuration = 0.18;
          c.weaponSwingTimer = 0.18;
          c.comboStep = (c.comboStep + 1) % 3;

          this.slashArcs.push({
            x: c.x,
            y: c.y,
            angle: c.angle,
            radius: 92,
            spread: 2.1,
            comboStep: c.comboStep,
            age: 0,
            duration: 0.18,
            dir: c.weaponSwingDir,
            isDashStrike: false,
            isSpin: false,
            isThrust: false,
            streakTier: 0,
          });
          audio.playSlash(c.comboStep);

          // Deflect projectiles caught in clone's slash
          for (const proj of this.projectiles) {
            if (!proj.fromPlayer && dist(c.x, c.y, proj.x, proj.y) <= 100 + proj.radius) {
              this.reflectProjectile(proj, c.angle, false);
            }
          }

          for (const e of this.enemies) {
            if (e.hp <= 0 || e.hitBySlashId === slashId) continue;
            if (dist(c.x, c.y, e.x, e.y) <= 98 + e.radius) {
              e.hitBySlashId = slashId;
              const hitAng = Math.atan2(e.y - c.y, e.x - c.x);
              const bonusMult = c.role === 'warden_slayer' && (e.kind === 'warden' || e.kind === 'brute') ? 1.25 : 1;
              this.damageEnemy(e, Math.round(cloneDmg * bonusMult), hitAng, 220, c.comboStep === 2);
            }
          }
        }
      } else {
        // Orbit gracefully beside the player when no enemies remain
        const orbAng = this.clock * 2.2 + i * ((Math.PI * 2) / Math.max(1, this.clones.length));
        const gx = this.player.x + Math.cos(orbAng) * 68;
        const gy = this.player.y + Math.sin(orbAng) * 68;
        c.vx = lerp(c.vx, (gx - c.x) * 4.5 + sepX * 0.5, Math.min(1, 10 * dt));
        c.vy = lerp(c.vy, (gy - c.y) * 4.5 + sepY * 0.5, Math.min(1, 10 * dt));
        c.angle = Math.atan2(c.vy, c.vx || 1);
      }

      c.x += c.vx * dt;
      c.y += c.vy * dt;
      this.constrainToArena(c);
      this.resolvePillarCollisions(c);

      const sp = Math.hypot(c.vx, c.vy);
      if (sp > 30) c.walkCycle += dt * sp * 0.04;

      // Update clone scarf Verlet trail
      c.scarf[0].x = c.x - Math.cos(c.angle) * 7;
      c.scarf[0].y = c.y - Math.sin(c.angle) * 7;
      for (let s = 1; s < c.scarf.length; s++) {
        const prev = c.scarf[s - 1];
        const cur = c.scarf[s];
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy) || 0.001;
        cur.x = prev.x + (dx / d) * 4.8;
        cur.y = prev.y + (dy / d) * 4.8;
      }
    }
  }

  private damagePlayer(fromX: number, fromY: number) {
    const p = this.player;
    if (p.invulnTimer > 0 || this.state !== 'PLAYING') return;

    // Spirit Shield absorbs a hit completely!
    if (this.shield > 0) {
      this.shield -= 1;
      this.shieldRegenTimer = 0;
      p.invulnTimer = 0.85;
      audio.playParry(true);
      this.addShake(6);
      this.spawnBurst(p.x, p.y, '#6ef5d8', 16, 190);
      this.addFloatingText(p.x, p.y - 34, 'صدّ الدرع!', '#6ef5d8', 16, true);
      this.emitHud();
      return;
    }

    p.hp -= 1;
    p.invulnTimer = 1.05;
    p.hitFlash = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.lastAnnouncedRank = 'NONE';
    this.hitstopTimer = 0.08;
    this.addShake(11);
    this.screenFlash = 0.28;
    this.screenFlashColor = '#e53935';
    audio.playPlayerHurt();

    const ang = Math.atan2(p.y - fromY, p.x - fromX);
    p.vx = Math.cos(ang) * 320;
    p.vy = Math.sin(ang) * 320;
    this.spawnBurst(p.x, p.y, PALETTE.vermilion, 14, 190);

    if (p.hp <= 0) {
      this.endGame();
    } else {
      this.emitHud();
    }
  }

  private endGame() {
    this.state = 'GAME_OVER';
    this.mouseDownLeft = false;
    const isNewBest = this.score >= this.bestScore && this.score > 0;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      saveValue(STORAGE_BEST_SCORE, String(this.bestScore));
    }
    if (this.wave > this.bestWave) {
      this.bestWave = this.wave;
      saveValue(STORAGE_BEST_WAVE, String(this.bestWave));
    }
    this.runStats = {
      score: this.score,
      bestScore: this.bestScore,
      wave: this.wave,
      bestWave: this.bestWave,
      kills: this.kills,
      parries: this.parries,
      perfectDodges: this.perfectDodges,
      maxCombo: this.maxCombo,
      bestStreakRank: this.bestStreakRank,
      timeSeconds: Math.round(this.runTime),
      isNewBest,
    };
    this.emitHud();
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const scaling = this.getWaveScaling(this.wave);
    const playerAttacking =
      p.weaponSwingTimer > 0.04 ||
      p.spinTimer > 0 ||
      p.thrustTimer > 0 ||
      this.barrageQueue.length > 0;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }

      e.animPhase += dt * (e.enraged ? 6.2 : 4.2);
      e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
      e.spawnAnim = Math.max(0, e.spawnAnim - dt * 3);
      e.actionCooldown = Math.max(0, e.actionCooldown - dt);
      e.dodgeCooldown = Math.max(0, e.dodgeCooldown - dt);
      e.dodgeTimer = Math.max(0, e.dodgeTimer - dt);
      e.retreatTimer = Math.max(0, e.retreatTimer - dt);
      e.brainTimer -= dt;
      e.shieldPulseCd = Math.max(0, e.shieldPulseCd - dt);
      e.knockVx *= Math.exp(-10 * dt);
      e.knockVy *= Math.exp(-10 * dt);

      // Periodic brain decision update: swap flank direction, reconsider clone targets
      if (e.brainTimer <= 0) {
        e.brainTimer = 1.0 + Math.random() * 1.4;
        if (Math.random() < 0.45) e.strafeDir *= -1;
        e.adaptHits = Math.max(0, e.adaptHits - 1);
        // Protector/flanker may peel toward nearby shadow clones
        if (this.clones.length > 0 && (e.brain === 'protector' || e.brain === 'flanker')) {
          let bestClone: CloneEntity | null = null;
          let bestD = e.brain === 'protector' ? 280 : 185;
          for (const c of this.clones) {
            const cd = dist(e.x, e.y, c.x, c.y);
            if (cd < bestD) {
              bestD = cd;
              bestClone = c;
            }
          }
          e.targetCloneId = bestClone ? bestClone.id : null;
        } else {
          e.targetCloneId = null;
        }
      }

      // Protector brain periodically grants tactical guard armor to nearby wounded allies
      if (e.brain === 'protector' && e.shieldPulseCd <= 0 && e.state !== 'stagger') {
        e.shieldPulseCd = Math.max(3.6, 5.8 * scaling.aggressionScale);
        let shieldedCount = 0;
        for (const ally of this.enemies) {
          if (ally.hp <= 0 || ally.id === e.id) continue;
          if (dist(e.x, e.y, ally.x, ally.y) < 220 && ally.armorHp < Math.round(ally.maxHp * 0.25)) {
            const grant = Math.round(ally.maxHp * 0.22);
            ally.armorHp = Math.min(Math.round(ally.maxHp * 0.5), ally.armorHp + grant);
            ally.maxArmorHp = Math.max(ally.maxArmorHp, ally.armorHp);
            this.spawnBurst(ally.x, ally.y, '#64d8ff', 6, 95);
            shieldedCount += 1;
          }
        }
        if (shieldedCount > 0) {
          this.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 14,
            maxRadius: 190,
            age: 0,
            duration: 0.42,
            color: '#64d8ff',
            lineWidth: 3.5,
          });
        }
      }

      // Resolve this bot's chosen target (player or assigned shadow clone)
      let targetX = p.x;
      let targetY = p.y;
      let targetVx = p.vx;
      let targetVy = p.vy;
      if (e.targetCloneId !== null) {
        const clone = this.clones.find((c) => c.id === e.targetCloneId);
        if (clone) {
          targetX = clone.x;
          targetY = clone.y;
          targetVx = clone.vx;
          targetVy = clone.vy;
        } else {
          e.targetCloneId = null;
        }
      }

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const toTargetAngle = Math.atan2(dy, dx);

      // Lead prediction angle for ranged/smart shots
      const leadFactor =
        e.brain === 'tactician' ? 0.42 : e.brain === 'ambusher' ? 0.34 : 0.18;
      const leadX = targetX + targetVx * leadFactor;
      const leadY = targetY + targetVy * leadFactor;
      const leadAngle = Math.atan2(leadY - e.y, leadX - e.x);

      // Active reactive dodge when player swings/thrusts/spins/barrages nearby!
      const playerDist = dist(e.x, e.y, p.x, p.y);
      const canDodge =
        e.state === 'chase' &&
        e.dodgeCooldown <= 0 &&
        e.kind !== 'brute' &&
        playerAttacking &&
        playerDist < 230;
      const dodgeChance =
        scaling.smartDodgeChance *
        (e.brain === 'tactician' || e.brain === 'flanker' ? 1.15 : e.brain === 'duelist' ? 1.0 : 0.72) *
        (e.adaptHits >= 2 ? 1.25 : 1);

      if (canDodge && Math.random() < Math.min(0.95, dodgeChance * dt * 8)) {
        const perp = toTargetAngle + (Math.PI / 2) * e.strafeDir;
        const backMix = e.hp / e.maxHp < 0.4 ? -0.55 : 0.1;
        const ang = perp + backMix * e.strafeDir;
        e.dodgeDirX = Math.cos(ang);
        e.dodgeDirY = Math.sin(ang);
        e.dodgeTimer = 0.22;
        e.dodgeCooldown = Math.max(1.15, (2.7 - this.wave * 0.08) * (e.kind === 'warden' ? 0.8 : 1));
        this.afterimages.push({
          x: e.x,
          y: e.y,
          angle: e.angle,
          age: 0,
          duration: 0.22,
          color: e.brain === 'tactician' ? '#7ef7ff' : '#c792ff',
        });
      }

      if (e.state === 'stagger') {
        e.stateTimer -= dt;
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.actionCooldown = 0.52 * scaling.aggressionScale;
        }
      } else if (e.dodgeTimer > 0) {
        const dodgeSpeed = e.speed * (e.kind === 'warden' ? 2.5 : 2.35);
        e.vx = e.dodgeDirX * dodgeSpeed;
        e.vy = e.dodgeDirY * dodgeSpeed;
        e.angle = toTargetAngle;
        if (Math.random() < 0.45) {
          this.afterimages.push({
            x: e.x,
            y: e.y,
            angle: e.angle,
            age: 0,
            duration: 0.16,
            color: '#6ce8ff',
          });
        }
      } else if (e.kind === 'raider') {
        this.updateRaiderAI(e, dt, d, toTargetAngle, leadAngle, scaling.aggressionScale);
      } else if (e.kind === 'archer') {
        this.updateArcherAI(e, dt, d, toTargetAngle, leadAngle, scaling.aggressionScale);
      } else if (e.kind === 'brute') {
        this.updateBruteAI(e, dt, d, toTargetAngle, scaling.aggressionScale);
      } else if (e.kind === 'wisp') {
        this.updateWispAI(e, dt, d, toTargetAngle, leadAngle, scaling.aggressionScale);
      } else if (e.kind === 'warden') {
        this.updateWardenAI(e, dt, d, toTargetAngle, leadAngle, scaling.aggressionScale);
      }

      for (let j = i - 1; j >= 0; j--) {
        const o = this.enemies[j];
        const sdx = e.x - o.x;
        const sdy = e.y - o.y;
        const sd = Math.hypot(sdx, sdy) || 0.001;
        const minD = e.radius + o.radius + 10;
        if (sd < minD) {
          const push = (minD - sd) * 4.4 * dt;
          const nx = sdx / sd;
          const ny = sdy / sd;
          e.x += nx * push;
          e.y += ny * push;
          o.x -= nx * push;
          o.y -= ny * push;
        }
      }

      e.x += (e.vx + e.knockVx) * dt;
      e.y += (e.vy + e.knockVy) * dt;
      this.constrainToArena(e);
      this.resolvePillarCollisions(e);

      if (e.state !== 'stagger' && dist(e.x, e.y, p.x, p.y) < e.radius + p.radius - 3) {
        this.damagePlayer(e.x, e.y);
      }
    }
  }

  private updateRaiderAI(
    e: Enemy,
    dt: number,
    d: number,
    toPlayer: number,
    leadAngle: number,
    aggression: number
  ) {
    const rageMult = e.enraged ? 1.32 : 1;
    if (e.state === 'chase') {
      e.angle = toPlayer;
      // Distinct steering per brain: flankers circle wide, ambushers weave, duelists press hard
      let moveAngle = toPlayer;
      if (e.brain === 'flanker' && d < 270 && d > 95) {
        moveAngle = toPlayer + e.strafeDir * 0.72;
      } else if (e.brain === 'ambusher' && d < 300 && d > 140) {
        moveAngle = toPlayer + Math.sin(this.clock * 4 + e.id) * 0.65;
      } else if (e.brain === 'tactician' && e.hp / e.maxHp < 0.35 && d < 165) {
        moveAngle = toPlayer + Math.PI * 0.85 * e.strafeDir;
      }
      e.vx = Math.cos(moveAngle) * e.speed * rageMult;
      e.vy = Math.sin(moveAngle) * e.speed * rageMult;
      if (d < 230 && e.actionCooldown <= 0) {
        e.state = 'windup';
        e.windupDuration = 0.38 * aggression;
        e.stateTimer = e.windupDuration;
        e.telegraphAngle = e.brain === 'tactician' || e.brain === 'ambusher' ? leadAngle : toPlayer;
        e.dashTargetX = e.x + Math.cos(e.telegraphAngle) * 225;
        e.dashTargetY = e.y + Math.sin(e.telegraphAngle) * 225;
        e.vx = 0;
        e.vy = 0;
      }
    } else if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer > e.windupDuration * 0.45) {
        e.telegraphAngle = e.brain === 'tactician' ? leadAngle : toPlayer;
        e.angle = e.telegraphAngle;
      }
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.24;
        const lungeSpd = 545 * rageMult;
        e.vx = Math.cos(e.telegraphAngle) * lungeSpd;
        e.vy = Math.sin(e.telegraphAngle) * lungeSpd;
        e.angle = e.telegraphAngle;
      }
    } else if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recover';
        e.stateTimer = 0.3 * aggression;
        e.vx *= 0.2;
        e.vy *= 0.2;
      }
    } else if (e.state === 'recover') {
      e.stateTimer -= dt;
      e.vx *= Math.exp(-8 * dt);
      e.vy *= Math.exp(-8 * dt);
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.actionCooldown = (0.78 + Math.random() * 0.5) * aggression;
      }
    }
  }

  private updateArcherAI(
    e: Enemy,
    dt: number,
    d: number,
    toPlayer: number,
    leadAngle: number,
    aggression: number
  ) {
    if (e.state === 'chase') {
      e.angle = leadAngle;
      if (d < 225) {
        // Smart kite backward + diagonal strafe away from player
        const backAng = toPlayer + Math.PI + e.strafeDir * 0.4;
        e.vx = Math.cos(backAng) * e.speed * 1.1;
        e.vy = Math.sin(backAng) * e.speed * 1.1;
      } else if (d > 400) {
        e.vx = Math.cos(toPlayer) * e.speed;
        e.vy = Math.sin(toPlayer) * e.speed;
      } else {
        const strafe = toPlayer + (Math.PI / 2) * e.strafeDir;
        e.vx = Math.cos(strafe) * e.speed * 0.78;
        e.vy = Math.sin(strafe) * e.speed * 0.78;
      }
      if (e.actionCooldown <= 0 && d < 590) {
        e.state = 'windup';
        e.windupDuration = 0.58 * aggression;
        e.stateTimer = e.windupDuration;
        e.telegraphAngle = leadAngle;
        e.vx = 0;
        e.vy = 0;
      }
    } else if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer > e.windupDuration * 0.25) {
        e.telegraphAngle = leadAngle;
        e.angle = leadAngle;
      }
      if (e.stateTimer <= 0) {
        const sp = 425 + Math.min(110, this.wave * 10);
        // Tactician/higher-wave archers fire a smart 2- or 3-bolt spread!
        const shots = this.wave >= 5 || e.brain === 'tactician' ? 3 : 1;
        for (let s = 0; s < shots; s++) {
          const spread = shots === 1 ? 0 : (s - (shots - 1) / 2) * 0.14;
          const a = e.telegraphAngle + spread;
          this.projectiles.push({
            id: this.nextId++,
            x: e.x + Math.cos(a) * 20,
            y: e.y + Math.sin(a) * 20,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            radius: 7,
            damage: 1,
            fromPlayer: false,
            reflected: false,
            kind: 'bolt',
            life: 0,
            maxLife: 2.7,
            angle: a,
            color: e.brain === 'tactician' ? '#7ef7ff' : '#f5b041',
            explosive: false,
            hitIds: new Set(),
          });
        }
        e.state = 'recover';
        e.stateTimer = 0.42 * aggression;
      }
    } else if (e.state === 'recover') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.actionCooldown = (1.1 + Math.random() * 0.55) * aggression;
      }
    }
  }

  private updateBruteAI(
    e: Enemy,
    dt: number,
    d: number,
    toPlayer: number,
    aggression: number
  ) {
    const rageMult = e.enraged ? 1.38 : 1;
    if (e.state === 'chase') {
      e.angle = toPlayer;
      e.vx = Math.cos(toPlayer) * e.speed * rageMult;
      e.vy = Math.sin(toPlayer) * e.speed * rageMult;
      if (d < 138 && e.actionCooldown <= 0) {
        e.state = 'windup';
        e.windupDuration = 0.62 * aggression;
        e.stateTimer = e.windupDuration;
        e.telegraphX = e.x;
        e.telegraphY = e.y;
        e.telegraphRadius = 124 + Math.min(28, this.wave * 3);
        e.vx = 0;
        e.vy = 0;
      }
    } else if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        this.addShake(6.5);
        this.shockwaves.push({
          x: e.x,
          y: e.y,
          radius: 18,
          maxRadius: e.telegraphRadius,
          age: 0,
          duration: 0.34,
          color: e.enraged ? '#ff4230' : '#d9534f',
          lineWidth: 6.5,
        });
        this.spawnBurst(e.x, e.y, '#cfc3ab', 14, 180);
        if (this.wave >= 3 || e.enraged) {
          const bolts = 6;
          for (let b = 0; b < bolts; b++) {
            const a = toPlayer + (b * Math.PI * 2) / bolts;
            this.projectiles.push({
              id: this.nextId++,
              x: e.x + Math.cos(a) * 24,
              y: e.y + Math.sin(a) * 24,
              vx: Math.cos(a) * 215,
              vy: Math.sin(a) * 215,
              radius: 7,
              damage: 1,
              fromPlayer: false,
              reflected: false,
              kind: 'ember',
              life: 0,
              maxLife: 2.0,
              angle: a,
              color: '#e85d3c',
              explosive: false,
              hitIds: new Set(),
            });
          }
        }
        if (dist(e.x, e.y, this.player.x, this.player.y) <= e.telegraphRadius + this.player.radius - 6) {
          this.damagePlayer(e.x, e.y);
        }
        e.state = 'recover';
        e.stateTimer = 0.52 * aggression;
      }
    } else if (e.state === 'recover') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.actionCooldown = 1.12 * aggression;
      }
    }
  }

  private updateWispAI(
    e: Enemy,
    dt: number,
    d: number,
    toPlayer: number,
    leadAngle: number,
    aggression: number
  ) {
    if (e.state === 'chase') {
      e.angle = leadAngle;
      const orbitAngle = toPlayer + (d < 250 ? Math.PI * 0.62 * e.strafeDir : Math.PI * 0.25 * e.strafeDir);
      e.vx = Math.cos(orbitAngle) * e.speed * 1.1;
      e.vy = Math.sin(orbitAngle) * e.speed * 1.1;
      if (e.actionCooldown <= 0) {
        e.state = 'windup';
        e.windupDuration = 0.48 * aggression;
        e.stateTimer = e.windupDuration;
        e.vx = 0;
        e.vy = 0;
      }
    } else if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const count = 6 + Math.min(4, Math.floor(this.wave / 3));
        const sp = 250 + Math.min(85, this.wave * 8);
        for (let i = 0; i < count; i++) {
          const a = leadAngle + (i * Math.PI * 2) / count;
          this.projectiles.push({
            id: this.nextId++,
            x: e.x + Math.cos(a) * 18,
            y: e.y + Math.sin(a) * 18,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            radius: 8,
            damage: 1,
            fromPlayer: false,
            reflected: false,
            kind: 'ember',
            life: 0,
            maxLife: 3.1,
            angle: a,
            color: '#e86f33',
            explosive: false,
            hitIds: new Set(),
          });
        }
        e.state = 'recover';
        e.stateTimer = 0.42 * aggression;
      }
    } else if (e.state === 'recover') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.actionCooldown = (1.55 + Math.random() * 0.5) * aggression;
      }
    }
  }

  private updateWardenAI(
    e: Enemy,
    dt: number,
    d: number,
    toPlayer: number,
    leadAngle: number,
    aggression: number
  ) {
    const phase2 = e.hp / e.maxHp < 0.5;
    const speedBoost = phase2 ? 1.24 : 1;
    if (e.state === 'chase') {
      e.angle = toPlayer;
      const steer = e.brain === 'tactician' && d < 180 ? toPlayer + e.strafeDir * 0.55 : toPlayer;
      e.vx = Math.cos(steer) * e.speed * speedBoost;
      e.vy = Math.sin(steer) * e.speed * speedBoost;
      if (e.actionCooldown <= 0) {
        const pattern = e.attackPattern % 3;
        e.attackPattern += 1;
        e.vx = 0;
        e.vy = 0;
        if (pattern === 0) {
          e.state = 'windup';
          e.windupDuration = 0.62 * aggression * (phase2 ? 0.82 : 1);
          e.stateTimer = e.windupDuration;
          e.telegraphAngle = leadAngle;
          e.dashTargetX = e.x + Math.cos(leadAngle) * 410;
          e.dashTargetY = e.y + Math.sin(leadAngle) * 410;
        } else if (pattern === 1) {
          e.state = 'windup';
          e.windupDuration = 0.5 * aggression * (phase2 ? 0.85 : 1);
          e.stateTimer = e.windupDuration;
          e.telegraphAngle = leadAngle;
        } else {
          e.state = 'windup';
          e.windupDuration = 0.68 * aggression * (phase2 ? 0.85 : 1);
          e.stateTimer = e.windupDuration;
          e.telegraphRadius = phase2 ? 185 : 165;
          e.telegraphX = e.x;
          e.telegraphY = e.y;
        }
        e.shielded = pattern === 2;
      }
    } else if (e.state === 'windup') {
      const currentPattern = (e.attackPattern - 1) % 3;
      if (currentPattern === 0 && e.stateTimer > e.windupDuration * 0.3) {
        e.telegraphAngle = leadAngle;
        e.angle = leadAngle;
      }
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        if (currentPattern === 0) {
          e.state = 'attack';
          e.stateTimer = 0.36;
          e.vx = Math.cos(e.telegraphAngle) * 700 * speedBoost;
          e.vy = Math.sin(e.telegraphAngle) * 700 * speedBoost;
        } else if (currentPattern === 1) {
          const fan = phase2 ? 9 : 7;
          for (let i = 0; i < fan; i++) {
            const off = (i - (fan - 1) / 2) * (phase2 ? 0.17 : 0.2);
            const a = leadAngle + off;
            this.projectiles.push({
              id: this.nextId++,
              x: e.x + Math.cos(a) * 28,
              y: e.y + Math.sin(a) * 28,
              vx: Math.cos(a) * (340 + Math.min(90, this.wave * 6)),
              vy: Math.sin(a) * (340 + Math.min(90, this.wave * 6)),
              radius: 9,
              damage: 1,
              fromPlayer: false,
              reflected: false,
              kind: 'ember',
              life: 0,
              maxLife: 2.8,
              angle: a,
              color: phase2 ? '#ff3c5a' : '#e6502d',
              explosive: false,
              hitIds: new Set(),
            });
          }
          e.state = 'recover';
          e.stateTimer = 0.48 * aggression;
        } else {
          this.addShake(10);
          this.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 24,
            maxRadius: e.telegraphRadius,
            age: 0,
            duration: 0.4,
            color: PALETTE.danger,
            lineWidth: 8,
          });
          const ringCount = phase2 ? 12 : 9;
          for (let i = 0; i < ringCount; i++) {
            const a = (i * Math.PI * 2) / ringCount + this.clock;
            this.projectiles.push({
              id: this.nextId++,
              x: e.x + Math.cos(a) * 26,
              y: e.y + Math.sin(a) * 26,
              vx: Math.cos(a) * 275,
              vy: Math.sin(a) * 275,
              radius: 8,
              damage: 1,
              fromPlayer: false,
              reflected: false,
              kind: 'ember',
              life: 0,
              maxLife: 2.6,
              angle: a,
              color: '#f29a32',
              explosive: false,
              hitIds: new Set(),
            });
          }
          if (d <= e.telegraphRadius + this.player.radius - 8) {
            this.damagePlayer(e.x, e.y);
          }
          e.state = 'recover';
          e.stateTimer = 0.58 * aggression;
        }
      }
    } else if (e.state === 'attack') {
      e.stateTimer -= dt;
      this.afterimages.push({
        x: e.x,
        y: e.y,
        angle: e.telegraphAngle,
        age: 0,
        duration: 0.2,
        color: '#a82a2a',
      });
      if (e.stateTimer <= 0) {
        e.state = 'recover';
        e.stateTimer = 0.44 * aggression;
        e.vx *= 0.2;
        e.vy *= 0.2;
      }
    } else if (e.state === 'recover') {
      e.stateTimer -= dt;
      e.vx *= Math.exp(-8 * dt);
      e.vy *= Math.exp(-8 * dt);
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.actionCooldown = (phase2 ? 0.72 : 0.96) * aggression;
      }
    }
  }

  private updateProjectiles(dt: number) {
    const halfW = ARENA_WIDTH / 2;
    const halfH = ARENA_HEIGHT / 2;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life += dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      if (proj.kind === 'petal') proj.angle += dt * 4;

      if (
        proj.life >= proj.maxLife ||
        proj.x < -halfW - 20 ||
        proj.x > halfW + 20 ||
        proj.y < -halfH - 20 ||
        proj.y > halfH + 20
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.kind !== 'crescent' && proj.kind !== 'petal') {
        let hitPillar = false;
        for (const pil of ARENA_PILLARS) {
          if (dist(proj.x, proj.y, pil.x, pil.y) < pil.radius + proj.radius) {
            this.spawnBurst(proj.x, proj.y, PALETTE.gold, 5, 100);
            hitPillar = true;
            break;
          }
        }
        if (hitPillar) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (proj.fromPlayer) {
        let consumed = false;
        for (const e of this.enemies) {
          if (proj.hitIds.has(e.id)) continue;
          if (dist(proj.x, proj.y, e.x, e.y) < proj.radius + e.radius) {
            proj.hitIds.add(e.id);
            this.damageEnemy(e, proj.damage, proj.angle, proj.reflected ? 340 : 180, proj.reflected);
            if (proj.explosive) {
              this.shockwaves.push({
                x: proj.x,
                y: proj.y,
                radius: 10,
                maxRadius: 82,
                age: 0,
                duration: 0.28,
                color: PALETTE.gold,
                lineWidth: 4,
              });
              for (const other of this.enemies) {
                if (other.id !== e.id && dist(proj.x, proj.y, other.x, other.y) <= 82 + other.radius) {
                  this.damageEnemy(other, Math.round(proj.damage * 0.55), proj.angle, 160, false);
                }
              }
            }
            if (proj.kind !== 'crescent') {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) this.projectiles.splice(i, 1);
      } else {
        if (dist(proj.x, proj.y, this.player.x, this.player.y) < proj.radius + this.player.radius - 2) {
          if (this.player.invulnTimer <= 0) {
            this.damagePlayer(proj.x, proj.y);
            this.projectiles.splice(i, 1);
          }
        }
      }
    }
  }

  private updatePickups(dt: number) {
    const p = this.player;
    const pullRadius = 126 * this.buildStats.magnetMult;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      pk.vx *= Math.exp(-5 * dt);
      pk.vy *= Math.exp(-5 * dt);
      const d = dist(pk.x, pk.y, p.x, p.y);
      if (d < pullRadius) {
        const pull = (1 - d / pullRadius) * 620 + 180;
        const a = Math.atan2(p.y - pk.y, p.x - pk.x);
        pk.vx += Math.cos(a) * pull * dt * 8;
        pk.vy += Math.sin(a) * pull * dt * 8;
      }
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      this.constrainToArena(pk);

      if (d < p.radius + 14) {
        if (pk.kind === 'heart') {
          if (p.hp < p.maxHp) {
            p.hp += 1;
            this.addFloatingText(p.x, p.y - 26, '+١ قلب', '#4fb38a', 14, true);
          } else {
            this.addScore(150);
          }
          audio.playPickup(this.combo, true);
        } else {
          this.addScore(pk.value);
          this.gainSunburst(3);
          audio.playPickup(this.combo, false);
        }
        this.spawnBurst(pk.x, pk.y, pk.kind === 'heart' ? '#65d1a6' : PALETTE.gold, 5, 90);
        this.pickups.splice(i, 1);
      } else if (pk.age > 16) {
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number) {
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].age += dt;
      if (this.slashArcs[i].age >= this.slashArcs[i].duration) this.slashArcs.splice(i, 1);
    }
    for (let i = this.slashRibbons.length - 1; i >= 0; i--) {
      const r = this.slashRibbons[i];
      if (r.delay > 0) {
        r.delay -= dt;
        continue;
      }
      r.age += dt;
      if (r.age >= r.duration) this.slashRibbons.splice(i, 1);
    }
    for (let i = this.groundCracks.length - 1; i >= 0; i--) {
      this.groundCracks[i].age += dt;
      if (this.groundCracks[i].age >= this.groundCracks[i].duration) this.groundCracks.splice(i, 1);
    }
    for (let i = this.parryRings.length - 1; i >= 0; i--) {
      const r = this.parryRings[i];
      r.age += dt;
      r.radius = lerp(18, r.maxRadius, 1 - Math.pow(1 - r.age / r.duration, 3));
      if (r.age >= r.duration) this.parryRings.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.age += dt;
      s.radius = lerp(14, s.maxRadius, 1 - Math.pow(1 - s.age / s.duration, 3));
      if (s.age >= s.duration) this.shockwaves.splice(i, 1);
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].age += dt;
      if (this.lightningBolts[i].age >= this.lightningBolts[i].duration) this.lightningBolts.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].age += dt;
      if (this.afterimages[i].age >= this.afterimages[i].duration) this.afterimages.splice(i, 1);
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vx *= Math.exp(-pt.drag * dt);
      pt.vy = pt.vy * Math.exp(-pt.drag * dt) + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.angle += pt.spin * dt;
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.exp(-3.5 * dt);
      if (ft.age >= ft.duration) this.floatingTexts.splice(i, 1);
    }
  }

  private updateAmbientLeaves(dt: number) {
    const limitX = ARENA_WIDTH / 2 + 240;
    const limitY = ARENA_HEIGHT / 2 + 180;
    for (const lf of this.ambientLeaves) {
      lf.swayPhase += dt * 1.8;
      lf.x += (lf.vx + Math.sin(lf.swayPhase) * 18) * dt;
      lf.y += (lf.vy + Math.cos(lf.swayPhase * 0.8) * 10) * dt;
      lf.angle += lf.spin * dt;
      if (lf.x > limitX || lf.y > limitY) {
        lf.x = -limitX + Math.random() * 200;
        lf.y = (Math.random() - 0.65) * ARENA_HEIGHT;
      }
    }
  }

  private constrainToArena(entity: { x: number; y: number; radius?: number }) {
    const r = (entity.radius ?? 14) + 12;
    const halfW = ARENA_WIDTH / 2 - r;
    const halfH = ARENA_HEIGHT / 2 - r;
    entity.x = clamp(entity.x, -halfW, halfW);
    entity.y = clamp(entity.y, -halfH, halfH);
  }

  private resolvePillarCollisions(entity: { x: number; y: number; radius: number }) {
    for (const pil of ARENA_PILLARS) {
      const dx = entity.x - pil.x;
      const dy = entity.y - pil.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const minD = entity.radius + pil.radius;
      if (d < minD) {
        const push = minD - d;
        entity.x += (dx / d) * push;
        entity.y += (dy / d) * push;
      }
    }
  }

  private isInPond(x: number, y: number): boolean {
    for (const pond of ARENA_PONDS) {
      const dx = (x - pond.x) / pond.rx;
      const dy = (y - pond.y) / pond.ry;
      if (dx * dx + dy * dy < 0.96) return true;
    }
    return false;
  }

  // Rendering pipeline
  private render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawValleyBackdrop(ctx);

    ctx.save();
    ctx.translate(this.viewWidth / 2 + this.shakeX, this.viewHeight / 2 + this.shakeY);
    ctx.scale(this.scale * this.cameraZoom, this.scale * this.cameraZoom);

    const cache = this.arenaCache;
    ctx.drawImage(
      cache.canvas,
      -ARENA_WIDTH / 2 - cache.padding,
      -ARENA_HEIGHT / 2 - cache.padding
    );

    this.drawPonds(ctx);
    this.drawGroundCracks(ctx);
    this.drawSpawnIndicators(ctx);
    this.drawEnemyTelegraphs(ctx);
    this.drawShockwaves(ctx);
    this.drawAfterimages(ctx);
    this.drawPickups(ctx);

    // Subtle dramatic lofi domain tint during Omni-Barrage & 400-Cut Domain
    if (this.domainDarkTimer > 0) {
      const dAlpha = Math.min(0.46, this.domainDarkTimer * 0.72);
      ctx.fillStyle = `rgba(14, 12, 32, ${dAlpha})`;
      ctx.fillRect(-ARENA_WIDTH, -ARENA_HEIGHT, ARENA_WIDTH * 2, ARENA_HEIGHT * 2);
    }

    // Easy-to-read aim assist directional cone & target lock-on ring
    if (this.state === 'PLAYING') {
      drawAimAssistCone(ctx, this.player, this.player.aimAngle, this.lockedTarget, this.clock);
      if (this.lockedTarget && this.lockedTarget.hp > 0) {
        drawLockOnRing(ctx, this.lockedTarget, this.clock);
      }
    }

    const drawList: Array<{ y: number; draw: () => void }> = [];
    for (const pil of ARENA_PILLARS) {
      drawList.push({ y: pil.y, draw: () => this.drawPillar(ctx, pil) });
    }
    for (const e of this.enemies) {
      drawList.push({ y: e.y, draw: () => drawDetailedEnemy(ctx, e, this.clock) });
    }
    for (const c of this.clones) {
      drawList.push({ y: c.y, draw: () => drawDetailedClone(ctx, c, this.clock) });
    }
    drawList.push({
      y: this.player.y,
      draw: () => {
        drawDetailedPlayer(ctx, this.player, this.clock, this.combo);
        drawOrbitBlades(ctx, this.player, this.buildStats.orbitBlades, this.orbitAngle, this.clock);
        drawSpiritShield(ctx, this.player, this.shield, this.clock);
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    this.drawSlashArcs(ctx);
    this.drawSlashRibbons(ctx);
    this.drawParryRings(ctx);
    this.drawLightningBolts(ctx);
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);
    this.drawSunbeams(ctx);
    this.drawAmbientLeaves(ctx);

    ctx.restore();

    // Anime radial speed lines during Omni-Barrage, 400-Cut Domain & Finishers!
    if (this.speedLineTimer > 0) {
      this.drawSpeedLines(ctx);
    }

    // Crisp Battlegrounds impact flash frame!
    if (this.impactFrameTimer > 0) {
      const f = this.impactFrameTimer / 0.075;
      ctx.save();
      ctx.fillStyle = Math.floor(this.impactFrameTimer * 80) % 2 === 0
        ? `rgba(255, 248, 224, ${Math.min(0.65, f * 0.65)})`
        : `rgba(18, 12, 34, ${Math.min(0.55, f * 0.55)})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      ctx.restore();
    }

    if (this.screenFlash > 0) {
      ctx.fillStyle = this.screenFlashColor;
      ctx.globalAlpha = this.screenFlash;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      ctx.globalAlpha = 1;
    }

    const vig = ctx.createRadialGradient(
      this.viewWidth / 2,
      this.viewHeight / 2,
      Math.min(this.viewWidth, this.viewHeight) * 0.34,
      this.viewWidth / 2,
      this.viewHeight / 2,
      Math.max(this.viewWidth, this.viewHeight) * 0.75
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18, 22, 24, 0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // Custom ultra-visible aiming reticle during active mouse play
    if (this.state === 'PLAYING' && this.mouseMoved) {
      drawCustomReticle(
        ctx,
        this.mouseScreenX,
        this.mouseScreenY,
        this.player.aimAngle,
        this.clock,
        this.mouseDownLeft,
        this.lockedTarget !== null
      );
    }

    ctx.restore();
  }

  private drawValleyBackdrop(ctx: CanvasRenderingContext2D) {
    const w = this.viewWidth;
    const h = this.viewHeight;
    const sky = ctx.createLinearGradient(0, 0, w * 0.3, h);
    sky.addColorStop(0, '#364d56');
    sky.addColorStop(0.5, '#4b6366');
    sky.addColorStop(1, '#26353a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sunGlow = ctx.createRadialGradient(w * 0.14, h * 0.12, 20, w * 0.14, h * 0.12, Math.max(w, h) * 0.52);
    sunGlow.addColorStop(0, 'rgba(244, 208, 134, 0.32)');
    sunGlow.addColorStop(0.5, 'rgba(218, 174, 112, 0.08)');
    sunGlow.addColorStop(1, 'rgba(218, 174, 112, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = 'rgba(41, 56, 60, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.quadraticCurveTo(w * 0.18, h * 0.46, w * 0.38, h * 0.64);
    ctx.quadraticCurveTo(w * 0.65, h * 0.44, w * 0.85, h * 0.62);
    ctx.lineTo(w, h * 0.54);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      const mx = ((this.clock * (8 + i * 3) + i * 320) % (w + 480)) - 240;
      const my = h * (0.24 + i * 0.28);
      const mist = ctx.createRadialGradient(mx, my, 10, mx, my, 240);
      mist.addColorStop(0, 'rgba(220, 224, 206, 0.08)');
      mist.addColorStop(1, 'rgba(220, 224, 206, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(mx - 240, my - 120, 480, 240);
    }
    ctx.restore();
  }

  private drawPonds(ctx: CanvasRenderingContext2D) {
    for (let pi = 0; pi < ARENA_PONDS.length; pi++) {
      const pond = ARENA_PONDS[pi];
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
      ctx.clip();

      // 1. Multi-layered realistic alpine depth gradient (shallow sunlit edge -> deep jade-teal basin)
      const water = ctx.createRadialGradient(
        pond.x - 16,
        pond.y - 12,
        6,
        pond.x,
        pond.y,
        pond.rx * 1.05
      );
      water.addColorStop(0, '#5fb0ad');
      water.addColorStop(0.35, '#3b8c8e');
      water.addColorStop(0.72, '#21616b');
      water.addColorStop(1, '#123e47');
      ctx.fillStyle = water;
      ctx.fillRect(pond.x - pond.rx, pond.y - pond.ry, pond.rx * 2, pond.ry * 2);

      // 2. Smooth submerged river stones resting on the sandy pond floor
      const pebbles = [
        { ox: -48, oy: -20, rx: 14, ry: 9, c: 'rgba(142, 134, 114, 0.32)' },
        { ox: -18, oy: 26, rx: 17, ry: 11, c: 'rgba(122, 132, 112, 0.28)' },
        { ox: 28, oy: 18, rx: 12, ry: 8, c: 'rgba(150, 140, 118, 0.3)' },
        { ox: 46, oy: -18, rx: 15, ry: 10, c: 'rgba(108, 124, 108, 0.28)' },
        { ox: 4, oy: -34, rx: 11, ry: 7, c: 'rgba(138, 132, 116, 0.28)' },
        { ox: -60, oy: 14, rx: 10, ry: 7, c: 'rgba(116, 120, 104, 0.32)' },
      ];
      pebbles.forEach((pb) => {
        ctx.fillStyle = pb.c;
        ctx.beginPath();
        ctx.ellipse(pond.x + pb.ox, pond.y + pb.oy, pb.rx, pb.ry, pb.ox * 0.04, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. Animated sunlit water caustics shimmering organically on the pond bed
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let c = 0; c < 6; c++) {
        const phase = this.clock * (0.7 + c * 0.14) + c * 1.3 + pi * 2;
        const cx = pond.x + Math.cos(phase * 0.8) * (pond.rx * 0.56);
        const cy = pond.y + Math.sin(phase * 1.1) * (pond.ry * 0.5);
        const r = 18 + Math.sin(phase * 1.6) * 8;
        ctx.strokeStyle = 'rgba(182, 245, 238, 0.14)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.62, phase * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Two articulated realistic swimming koi fish per pond (S-wave body + fins + cast bed shadows!)
      const koiSpecs = [
        { phaseOff: 0, speedMult: 1, scale: 1.08, body: '#ea642c', spot: '#fff6e8', accent: '#1e1c1a' },
        { phaseOff: Math.PI * 0.92, speedMult: -0.78, scale: 0.86, body: '#f7f1e3', spot: '#d94c2c', accent: '#f2b749' },
      ];
      koiSpecs.forEach((fish) => {
        const kp = this.clock * pond.koiSpeed * fish.speedMult + pond.koiPhase + fish.phaseOff;
        const kx = pond.x + Math.cos(kp) * (pond.rx * 0.44);
        const ky = pond.y + Math.sin(kp * 1.35) * (pond.ry * 0.36);
        const vx = -Math.sin(kp) * pond.rx * 0.44 * pond.koiSpeed * fish.speedMult;
        const vy = Math.cos(kp * 1.35) * pond.ry * 0.36 * 1.35 * pond.koiSpeed * fish.speedMult;
        const kang = Math.atan2(vy, vx);
        const wag = Math.sin(this.clock * 8.5 + fish.phaseOff) * 4.5;

        // Cast underwater shadow projected onto pond bed below the fish
        ctx.save();
        ctx.translate(kx + 5, ky + 8);
        ctx.rotate(kang);
        ctx.scale(fish.scale, fish.scale);
        ctx.fillStyle = 'rgba(10, 34, 38, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Articulated koi body
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(kang);
        ctx.scale(fish.scale, fish.scale);

        // Translucent sweeping pectoral fins
        ctx.fillStyle = 'rgba(255, 248, 235, 0.65)';
        ctx.beginPath();
        ctx.ellipse(2, -7.5, 6.5, 2.8, -0.55, 0, Math.PI * 2);
        ctx.ellipse(2, 7.5, 6.5, 2.8, 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Flowing bifurcated caudal tail fin wagging with S-wave
        ctx.fillStyle = 'rgba(255, 238, 214, 0.78)';
        ctx.beginPath();
        ctx.moveTo(-10, wag * 0.25);
        ctx.quadraticCurveTo(-18, -7 + wag, -22, -6 + wag * 1.2);
        ctx.lineTo(-17, wag * 0.75);
        ctx.lineTo(-22, 6 + wag * 1.2);
        ctx.quadraticCurveTo(-18, 7 + wag, -10, wag * 0.25);
        ctx.closePath();
        ctx.fill();

        // Main tapered S-curve torso
        ctx.fillStyle = fish.body;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.quadraticCurveTo(6, -6.2, -3, -4.5 + wag * 0.15);
        ctx.quadraticCurveTo(-9, -2.5 + wag * 0.25, -13, wag * 0.3);
        ctx.quadraticCurveTo(-9, 2.5 + wag * 0.25, -3, 4.5 + wag * 0.15);
        ctx.quadraticCurveTo(6, 6.2, 14, 0);
        ctx.closePath();
        ctx.fill();

        // Calico koi markings
        ctx.fillStyle = fish.spot;
        ctx.beginPath();
        ctx.ellipse(3, -1, 5.2, 3, 0.2, 0, Math.PI * 2);
        ctx.ellipse(-5, 0.8 + wag * 0.12, 3.5, 2.2, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = fish.accent;
        ctx.beginPath();
        ctx.arc(8, 1.2, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Tiny glossy dorsal highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-4, wag * 0.12);
        ctx.lineTo(7, -0.4);
        ctx.stroke();

        ctx.restore();
      });

      // 5. Layered glistening concentric water ripples
      for (let r = 0; r < 2; r++) {
        const rip = (this.clock * 0.55 + pond.koiPhase + r * 0.5) % 1;
        ctx.strokeStyle = `rgba(224, 252, 248, ${(1 - rip) * 0.36})`;
        ctx.lineWidth = 1.6 * (1 - rip * 0.4);
        const rx = pond.x + (r === 0 ? 12 : -28);
        const ry = pond.y + (r === 0 ? -8 : 16);
        ctx.beginPath();
        ctx.ellipse(rx, ry, 7 + rip * 48, 5 + rip * 32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Surface sky reflection sheen gliding gently across water
      const skyGrad = ctx.createLinearGradient(
        pond.x - pond.rx,
        pond.y - pond.ry,
        pond.x + pond.rx * 0.4,
        pond.y + pond.ry * 0.4
      );
      skyGrad.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
      skyGrad.addColorStop(0.32, 'rgba(182, 234, 232, 0.08)');
      skyGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(pond.x - pond.rx, pond.y - pond.ry, pond.rx * 2, pond.ry * 2);

      // 7. Detailed floating lily pads with soft underwater shadows + blooming lotus flower!
      const pads = [
        { ox: -38, oy: 20, r: 14, rot: 0.4, flower: true },
        { ox: 44, oy: -20, r: 11, rot: 1.9, flower: false },
        { ox: 26, oy: 28, r: 9, rot: 3.1, flower: false },
      ];
      pads.forEach((pad) => {
        const px = pond.x + pad.ox + Math.sin(this.clock * 1.1 + pad.rot) * 1.5;
        const py = pond.y + pad.oy + Math.cos(this.clock * 0.9 + pad.rot) * 1.2;
        // Shadow
        ctx.fillStyle = 'rgba(12, 34, 38, 0.36)';
        ctx.beginPath();
        ctx.arc(px + 2.5, py + 4, pad.r, 0, Math.PI * 2);
        ctx.fill();
        // Pad body
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pad.rot);
        const padGrad = ctx.createRadialGradient(-3, -3, 1, 0, 0, pad.r);
        padGrad.addColorStop(0, '#78ab72');
        padGrad.addColorStop(1, '#3c6e46');
        ctx.fillStyle = padGrad;
        ctx.beginPath();
        ctx.arc(0, 0, pad.r, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(28, 56, 34, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Blooming pink & ivory lotus blossom on the hero pad!
        if (pad.flower) {
          ctx.fillStyle = '#f5a8b8';
          for (let p = 0; p < 6; p++) {
            const pa = (p * Math.PI) / 3 + 0.2;
            ctx.beginPath();
            ctx.ellipse(Math.cos(pa) * 4.5, Math.sin(pa) * 4.5, 4.5, 2.5, pa, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#fff3f6';
          for (let p = 0; p < 5; p++) {
            const pa = (p * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.ellipse(Math.cos(pa) * 2.5, Math.sin(pa) * 2.5, 3, 1.8, pa, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = PALETTE.gold;
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Soft inner stone bank rim shadow for realistic recessed water depth
      ctx.strokeStyle = 'rgba(10, 28, 32, 0.48)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawPillar(ctx: CanvasRenderingContext2D, pil: (typeof ARENA_PILLARS)[number]) {
    ctx.save();
    ctx.fillStyle = 'rgba(32, 26, 20, 0.28)';
    ctx.beginPath();
    ctx.ellipse(pil.x + 10, pil.y + 14, pil.radius + 8, pil.radius * 0.72, 0.15, 0, Math.PI * 2);
    ctx.fill();

    if (pil.kind === 'torii') {
      ctx.fillStyle = '#7b7061';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y + 2, pil.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.woodDeep;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y - 6, pil.radius - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.woodVermilion;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y - 14, pil.radius - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#c4543e';
      ctx.beginPath();
      ctx.arc(pil.x - 4, pil.y - 18, pil.radius * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const flick = Math.sin(this.clock * 11 + pil.flickerOffset) * 2.5 + Math.cos(this.clock * 17 + pil.flickerOffset) * 1.5;
      const glow = ctx.createRadialGradient(pil.x, pil.y - 6, 4, pil.x, pil.y - 6, 86 + flick * 3);
      glow.addColorStop(0, 'rgba(255, 198, 92, 0.36)');
      glow.addColorStop(0.55, 'rgba(232, 128, 48, 0.11)');
      glow.addColorStop(1, 'rgba(232, 128, 48, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y - 6, 88 + flick * 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#433c35';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#c84b28';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y - 2, pil.radius - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5b642';
      ctx.beginPath();
      ctx.arc(pil.x + flick * 0.3, pil.y - 4, 8 + flick * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(pil.x - 1, pil.y - 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSpawnIndicators(ctx: CanvasRenderingContext2D) {
    for (const ind of this.spawnIndicators) {
      const t = ind.timer / ind.duration;
      const r = ind.kind === 'warden' ? 46 : 24;
      ctx.save();
      ctx.strokeStyle = ind.kind === 'warden' ? PALETTE.danger : PALETTE.vermilion;
      ctx.globalAlpha = 0.25 + t * 0.55;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ind.x, ind.y, r * (1.3 - t * 0.3), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = ind.kind === 'warden' ? 'rgba(229, 57, 53, 0.14)' : 'rgba(224, 79, 48, 0.12)';
      ctx.beginPath();
      ctx.arc(ind.x, ind.y, r * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawEnemyTelegraphs(ctx: CanvasRenderingContext2D) {
    for (const e of this.enemies) {
      if (e.state !== 'windup') continue;
      ctx.save();
      if (e.kind === 'raider') {
        const ex = e.x + Math.cos(e.telegraphAngle) * 210;
        const ey = e.y + Math.sin(e.telegraphAngle) * 210;
        ctx.strokeStyle = 'rgba(229, 57, 53, 0.58)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (e.kind === 'archer') {
        const ex = e.x + Math.cos(e.telegraphAngle) * 520;
        const ey = e.y + Math.sin(e.telegraphAngle) * 520;
        ctx.strokeStyle = e.stateTimer < 0.22 ? 'rgba(229, 57, 53, 0.85)' : 'rgba(245, 176, 65, 0.58)';
        ctx.lineWidth = e.stateTimer < 0.22 ? 2.5 : 1.75;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else if (e.kind === 'brute' || (e.kind === 'warden' && (e.attackPattern - 1) % 3 === 2)) {
        const totalDur = e.kind === 'warden' ? 0.78 : 0.72;
        const p = clamp(1 - e.stateTimer / totalDur, 0, 1);
        ctx.fillStyle = 'rgba(229, 57, 53, 0.14)';
        ctx.beginPath();
        ctx.arc(e.telegraphX, e.telegraphY, e.telegraphRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(229, 57, 53, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(229, 57, 53, 0.22)';
        ctx.beginPath();
        ctx.arc(e.telegraphX, e.telegraphY, e.telegraphRadius * p, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'warden' && (e.attackPattern - 1) % 3 === 0) {
        const len = 360;
        ctx.translate(e.x, e.y);
        ctx.rotate(e.telegraphAngle);
        ctx.fillStyle = 'rgba(229, 57, 53, 0.18)';
        ctx.fillRect(0, -e.radius * 0.9, len, e.radius * 1.8);
        ctx.strokeStyle = 'rgba(229, 57, 53, 0.8)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(0, -e.radius * 0.9, len, e.radius * 1.8);
      }
      ctx.restore();
    }
  }

  private drawGroundCracks(ctx: CanvasRenderingContext2D) {
    for (const g of this.groundCracks) {
      const alpha = (1 - g.age / g.duration) * 0.72;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.globalAlpha = alpha;
      // Soft glowing scorch ring
      const gr = ctx.createRadialGradient(0, 0, 4, 0, 0, g.radius);
      gr.addColorStop(0, `${g.color}38`);
      gr.addColorStop(0.55, 'rgba(20, 16, 14, 0.25)');
      gr.addColorStop(1, 'rgba(20, 16, 14, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
      ctx.fill();

      // 8 jagged radiating stone fissures
      ctx.strokeStyle = '#1b1613';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 8; i++) {
        const baseA = (i * Math.PI) / 4 + (g.seed % 0.7);
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA) * 6, Math.sin(baseA) * 6);
        const midR = g.radius * (0.42 + ((i * 17 + g.seed) % 10) * 0.02);
        const midA = baseA + Math.sin(g.seed + i * 3) * 0.22;
        ctx.lineTo(Math.cos(midA) * midR, Math.sin(midA) * midR);
        ctx.lineTo(Math.cos(baseA) * g.radius * 0.92, Math.sin(baseA) * g.radius * 0.92);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawSlashRibbons(ctx: CanvasRenderingContext2D) {
    for (const r of this.slashRibbons) {
      if (r.delay > 0) continue;
      const t = r.age / r.duration;
      const alpha = Math.pow(1 - t, 1.35);
      const halfLen = r.length * (0.45 + 0.55 * Math.min(1, t * 4.5)) * 0.5;
      const w = r.width * (1 - t * 0.65);

      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);

      // Lofi neon outer painted ribbon
      ctx.globalAlpha = alpha * 0.75;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(-halfLen, 0);
      ctx.quadraticCurveTo(0, -w * 2.1, halfLen, 0);
      ctx.quadraticCurveTo(0, w * 2.1, -halfLen, 0);
      ctx.closePath();
      ctx.fill();

      // Razor white sakuga core cut line
      ctx.globalAlpha = alpha * 0.98;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-halfLen * 0.88, 0);
      ctx.quadraticCurveTo(0, -w * 0.75, halfLen * 0.88, 0);
      ctx.quadraticCurveTo(0, w * 0.75, -halfLen * 0.88, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  private drawSpeedLines(ctx: CanvasRenderingContext2D) {
    const cx = this.viewWidth / 2;
    const cy = this.viewHeight / 2;
    const maxR = Math.hypot(cx, cy) * 1.1;
    const alpha = Math.min(0.65, this.speedLineTimer * 1.2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI * 2) / 48 + Math.sin(this.clock * 28 + i * 7) * 0.04;
      const innerR = maxR * (0.44 + ((i * 13 + Math.floor(this.clock * 30)) % 9) * 0.032);
      ctx.strokeStyle = i % 3 === 0 ? '#7ef7ff' : i % 3 === 1 ? '#ffe066' : '#ffffff';
      ctx.lineWidth = i % 4 === 0 ? 3.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
      ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSlashArcs(ctx: CanvasRenderingContext2D) {
    for (const s of this.slashArcs) {
      const t = s.age / s.duration;
      const alpha = 1 - t;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);

      if (s.isThrust) {
        // Piercing flaming spear cone with lofi cyan/gold core
        ctx.globalAlpha = alpha * 0.92;
        const grad = ctx.createLinearGradient(12, 0, s.radius + 78, 0);
        grad.addColorStop(0, '#fff9db');
        grad.addColorStop(0.42, '#ff6e4a');
        grad.addColorStop(0.76, '#ff5d9e');
        grad.addColorStop(1, 'rgba(224, 79, 48, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(10, -20);
        ctx.lineTo(s.radius + 78, 0);
        ctx.lineTo(10, 20);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5 * alpha;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(s.radius + 64, 0);
        ctx.stroke();
      } else {
        const start = -s.spread / 2;
        const end = s.spread / 2;
        const outerGlow =
          s.streakTier >= 3
            ? '#7ef7ff'
            : s.streakTier >= 2 || s.comboStep >= 3
            ? '#ff5d9e'
            : '#e04f30';
        const hotColor =
          s.streakTier >= 3
            ? '#ffe875'
            : s.streakTier >= 2 || s.comboStep >= 3 || s.isDashStrike || s.isSpin
            ? PALETTE.gold
            : PALETTE.vermilion;

        // 1. Wide lofi neon bloom trail
        ctx.globalAlpha = alpha * 0.36;
        ctx.strokeStyle = outerGlow;
        ctx.lineWidth = (s.isSpin ? 38 : s.comboStep >= 3 ? 44 : 30) * (1 - t * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.93 + t * 0.14), start - 0.08, end + 0.08);
        ctx.stroke();

        // 2. Saturated painted crescent body
        ctx.globalAlpha = alpha * 0.92;
        ctx.strokeStyle = hotColor;
        ctx.lineWidth = (s.isSpin ? 24 : s.comboStep >= 3 ? 28 : 19) * (1 - t * 0.65);
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.95 + t * 0.12), start, end);
        ctx.stroke();

        // 3. Sharp pure-white inner sakuga edge
        ctx.globalAlpha = alpha * 0.98;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (s.comboStep >= 3 ? 9 : 6) * (1 - t * 0.72);
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.99 + t * 0.12), start + 0.1, end - 0.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParryRings(ctx: CanvasRenderingContext2D) {
    for (const r of this.parryRings) {
      const alpha = 1 - r.age / r.duration;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.hitCount > 0 ? PALETTE.creamGlow : PALETTE.gold;
      ctx.lineWidth = r.hitCount > 0 ? 7 * alpha + 2 : 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = r.hitCount > 0 ? 'rgba(255, 244, 196, 0.2)' : 'rgba(242, 183, 73, 0.1)';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D) {
    for (const s of this.shockwaves) {
      const alpha = 1 - s.age / s.duration;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, s.lineWidth * alpha);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLightningBolts(ctx: CanvasRenderingContext2D) {
    for (const b of this.lightningBolts) {
      const alpha = 1 - b.age / b.duration;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 6 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      b.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5 * alpha;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawAfterimages(ctx: CanvasRenderingContext2D) {
    for (const a of this.afterimages) {
      const alpha = (1 - a.age / a.duration) * 0.42;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    for (const proj of this.projectiles) {
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.rotate(proj.angle);

      if (proj.kind === 'crescent') {
        ctx.strokeStyle = proj.color;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-8, 0, 18, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.creamGlow;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else if (proj.kind === 'bolt') {
        ctx.fillStyle = proj.reflected ? PALETTE.creamGlow : proj.color;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-9, -4.5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (proj.kind === 'petal') {
        ctx.fillStyle = proj.color;
        ctx.globalAlpha = 1 - proj.life / proj.maxLife;
        ctx.beginPath();
        ctx.ellipse(0, 0, proj.radius * 0.9, proj.radius * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff0b3';
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius * 2.2);
        glow.addColorStop(0, proj.reflected ? '#fff6c8' : proj.color);
        glow.addColorStop(1, 'rgba(232, 111, 51, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = proj.reflected ? '#ffffff' : '#fff0b8';
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D) {
    for (const pk of this.pickups) {
      const bob = Math.sin(this.clock * 5 + pk.bobOffset) * 3;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      if (pk.kind === 'heart') {
        ctx.fillStyle = '#4fb38a';
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.bezierCurveTo(-11, -1, -11, -10, 0, -4);
        ctx.bezierCurveTo(11, -10, 11, -1, 0, 7);
        ctx.fill();
        ctx.stroke();
      } else {
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 12);
        glow.addColorStop(0, 'rgba(242, 183, 73, 0.75)');
        glow.addColorStop(1, 'rgba(242, 183, 73, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff0b8';
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 6);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const pt of this.particles) {
      const alpha = 1 - pt.life / pt.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'leaf') {
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'spark') {
        ctx.fillRect(-pt.size, -1.2, pt.size * 2, 2.4);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D) {
    for (const ft of this.floatingTexts) {
      const t = ft.age / ft.duration;
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = ft.isCallout
        ? `700 ${ft.size}px "Cairo", sans-serif`
        : `600 ${ft.size}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(24, 20, 16, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawSunbeams(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rays = [
      { x: -320, w: 180, a: 0.055 },
      { x: 40, w: 220, a: 0.045 },
      { x: 340, w: 140, a: 0.04 },
    ];
    rays.forEach((ray) => {
      const grad = ctx.createLinearGradient(ray.x, -ARENA_HEIGHT / 2 - 40, ray.x + 260, ARENA_HEIGHT / 2);
      grad.addColorStop(0, `rgba(255, 224, 150, ${ray.a})`);
      grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ray.x, -ARENA_HEIGHT / 2 - 40);
      ctx.lineTo(ray.x + ray.w, -ARENA_HEIGHT / 2 - 40);
      ctx.lineTo(ray.x + ray.w + 300, ARENA_HEIGHT / 2 + 40);
      ctx.lineTo(ray.x + 300, ARENA_HEIGHT / 2 + 40);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  private drawAmbientLeaves(ctx: CanvasRenderingContext2D) {
    for (const lf of this.ambientLeaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.angle);
      ctx.globalAlpha = lf.alpha;
      ctx.fillStyle = lf.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.size, lf.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private buildTutorialStatus(): TutorialStatus {
    if (this.tutorialDone && this.tutorialFinishDelay <= 0) {
      return {
        visible: false,
        step: 'done',
        stepIndex: TUTORIAL_STEPS.length,
        totalSteps: TUTORIAL_STEPS.length,
        title: '',
        keyHint: '',
        progress: 1,
      };
    }
    if (this.tutorialStep === 'done') {
      return {
        visible: this.tutorialFinishDelay > 0 && this.state === 'PLAYING',
        step: 'done',
        stepIndex: TUTORIAL_STEPS.length,
        totalSteps: TUTORIAL_STEPS.length,
        title: 'تم إتقان الأساسيات!',
        keyHint: 'استمتع بالمعركة',
        progress: 1,
      };
    }
    const idx = Math.max(0, TUTORIAL_STEPS.findIndex((s) => s.id === this.tutorialStep));
    const current = TUTORIAL_STEPS[idx];
    let progress = 0;
    if (current.id === 'move') progress = clamp(this.tutorialMoveDist / 115, 0, 1);
    if (current.id === 'slash') progress = clamp(this.tutorialSlashCount / 2, 0, 1);
    return {
      visible: this.state === 'PLAYING' && !this.tutorialSkipped,
      step: current.id,
      stepIndex: idx + 1,
      totalSteps: TUTORIAL_STEPS.length,
      title: current.title,
      keyHint: current.keyHint,
      progress,
    };
  }

  private emitHud() {
    const boss =
      this.activeBossId !== null
        ? this.enemies.find((e) => e.id === this.activeBossId) ?? null
        : null;
    const enemiesRemaining =
      this.enemies.length + this.waveQueue.length + this.spawnIndicators.length;
    const tier = getStreakTier(this.combo);

    const snapshot: HudSnapshot = {
      state: this.state,
      difficulty: this.difficulty,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shield: this.shield,
      maxShield: this.buildStats.maxShield,
      orbitBlades: this.buildStats.orbitBlades,
      score: this.score,
      bestScore: this.bestScore,
      bestWave: this.bestWave,
      wave: this.wave,
      waveDifficultyPct: this.waveDifficultyPct,
      enemiesRemaining,
      combo: this.combo,
      comboMultiplier: tier.mult,
      comboTimerRatio:
        this.combo > 0
          ? clamp(this.comboTimer / (this.comboDuration + this.buildStats.streakDurationBonus), 0, 1)
          : 0,
      streakRank: tier.rank,
      streakLabel: tier.label,
      streakColor: tier.color,
      streakDamageBonus: Math.round(tier.damageBonus * 100),
      dashReadyRatio: clamp(1 - this.player.dashCooldown / this.player.dashMaxCooldown, 0, 1),
      parryReadyRatio: clamp(1 - this.player.parryCooldown / this.player.parryMaxCooldown, 0, 1),
      spinReadyRatio: clamp(1 - this.player.spinCooldown / this.player.spinMaxCooldown, 0, 1),
      thrustReadyRatio: clamp(1 - this.player.thrustCooldown / this.player.thrustMaxCooldown, 0, 1),
      barrageReadyRatio: clamp(1 - this.barrageCooldown / this.getEffectiveBarrageMaxCd(), 0, 1),
      cloneReadyRatio: clamp(
        1 - this.cloneCooldown / Math.max(4, this.cloneMaxCooldown * this.buildStats.cloneCdMult),
        0,
        1
      ),
      cloneActiveRemaining: this.clones.length > 0 ? Math.max(...this.clones.map((c) => c.life)) : 0,
      cloneActiveCount: this.clones.length,
      cloneSpawnCount: 1 + this.buildStats.cloneExtraCount,
      sunburst: Math.round(this.player.sunburst),
      muted: this.muted,
      smartAim: this.smartAim,
      boss: boss
        ? {
            name: 'حارس المعبد القرمزي',
            hp: Math.max(0, boss.hp),
            maxHp: boss.maxHp,
          }
        : null,
      totalUpgrades: this.collectedUpgrades,
      catalogSize: ALL_UPGRADES.length,
      rerollsLeft: this.rerollsLeft,
      activeFamilies: Array.from(this.familyCounts.entries()).map(([family, meta]) => ({
        family,
        count: meta.count,
        color: meta.color,
      })),
      upgradeChoices: this.upgradeChoices,
      waveBanner: {
        title: this.waveBannerTitle,
        subtitle: this.waveBannerSubtitle,
        visible: this.waveBannerTimer > 0 && this.state === 'PLAYING',
      },
      tutorial: this.buildTutorialStatus(),
      runStats: this.runStats,
    };
    this.onHudUpdate(snapshot);
  }

  private updateMouseWorld() {
    this.mouseWorldX = (this.mouseScreenX - this.viewWidth / 2) / this.scale;
    this.mouseWorldY = (this.mouseScreenY - this.viewHeight / 2) / this.scale;
  }

  private resize = () => {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.viewWidth = Math.max(320, w);
    this.viewHeight = Math.max(320, h);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;

    const scaleX = this.viewWidth / (ARENA_WIDTH + 96);
    const scaleY = this.viewHeight / (ARENA_HEIGHT + 116);
    this.scale = Math.min(scaleX, scaleY);
    this.updateMouseWorld();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    audio.unlock();

    if (this.state === 'ROUND_SUMMARY') {
      if (code === 'Digit1' && this.upgradeChoices[0]) this.chooseUpgrade(this.upgradeChoices[0].id);
      if (code === 'Digit2' && this.upgradeChoices[1]) this.chooseUpgrade(this.upgradeChoices[1].id);
      if (code === 'Digit3' && this.upgradeChoices[2]) this.chooseUpgrade(this.upgradeChoices[2].id);
      if (code === 'KeyR') this.rerollUpgrades();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.state === 'TITLE_MENU' && (code === 'Enter' || code === 'Space')) {
      this.startGame();
      return;
    }

    if (this.state === 'GAME_OVER' && (code === 'Enter' || code === 'Space' || code === 'KeyR')) {
      this.restartGame();
      return;
    }

    this.keys.add(code);
    if (this.state !== 'PLAYING') return;

    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.player.dashBuffer = 0.16;
    } else if (code === 'KeyE' || code === 'KeyK') {
      this.player.parryBuffer = 0.18;
    } else if (code === 'KeyR') {
      this.player.spinBuffer = 0.18;
    } else if (code === 'KeyC' || code === 'KeyX') {
      this.triggerClone();
    } else if (code === 'KeyF' || code === 'KeyV') {
      this.player.thrustBuffer = 0.18;
    } else if (code === 'KeyJ' || code === 'KeyZ') {
      this.mouseMoved = false;
      this.player.slashBuffer = 0.16;
    } else if (code === 'KeyG' || code === 'KeyB') {
      this.triggerBarrage();
    } else if (code === 'KeyQ') {
      this.executeSunburst();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.mouseMoved = true;
    this.updateMouseWorld();
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.mouseMoved = true;
    this.updateMouseWorld();
    if (this.state !== 'PLAYING') return;
    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.player.slashBuffer = 0.16;
    } else if (e.button === 2) {
      this.player.parryBuffer = 0.18;
    } else if (e.button === 1) {
      e.preventDefault();
      this.player.spinBuffer = 0.18;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button === 0) this.mouseDownLeft = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onBlur = () => {
    this.keys.clear();
    this.mouseDownLeft = false;
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.emitHud();
    }
  };

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }
}

export { ARENA_CORNER_RADIUS };
