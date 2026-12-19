import { UpgradeDef, UpgradeFamily } from './upgrades';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type Difficulty = 'wanderer' | 'ronin' | 'legend';

export type TutorialStepId = 'move' | 'slash' | 'dash' | 'parry' | 'special' | 'done';

export type StreakRankId = 'NONE' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

export type BoonId =
  | 'sunsteel'
  | 'gale'
  | 'iron_bell'
  | 'twin_crescent'
  | 'maple_siphon'
  | 'ghost_step'
  | 'thunder_ring'
  | 'lotus_heart'
  | 'tempest_soul'
  | 'ember_nova'
  | 'crimson_siphon'
  | 'shadow_lord';

export interface BoonDef {
  id: BoonId;
  name: string;
  stat: string;
  description: string;
  accent: string;
  maxStacks: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Pillar {
  x: number;
  y: number;
  radius: number;
  kind: 'torii' | 'brazier';
  flickerOffset: number;
}

export interface Pond {
  x: number;
  y: number;
  rx: number;
  ry: number;
  koiPhase: number;
  koiSpeed: number;
}

export interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  spread: number;
  comboStep: number; // 0, 1, 2, 3 (4-hit combo!)
  age: number;
  duration: number;
  dir: number; // +1 or -1 swing direction
  isDashStrike: boolean;
  isSpin: boolean;
  isThrust: boolean;
  streakTier: number; // 0..3 visual intensity
}

export interface ParryRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  age: number;
  duration: number;
  hitCount: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  age: number;
  duration: number;
  color: string;
  lineWidth: number;
}

export interface LightningBolt {
  points: Vec2[];
  age: number;
  duration: number;
}

export interface Afterimage {
  x: number;
  y: number;
  angle: number;
  age: number;
  duration: number;
  color: string;
}

export interface SlashRibbon {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  color: string;
  age: number;
  duration: number;
  delay: number;
}

export interface GroundCrack {
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
  seed: number;
  color: string;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  aimAngle: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  hitFlash: number;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashDirX: number;
  dashDirY: number;
  slashCooldown: number;
  comboStep: number; // 0..3 (4-hit sequence)
  comboResetTimer: number;
  attackMoveBoost: number;
  parryTimer: number;
  parryCooldown: number;
  parryMaxCooldown: number;
  // Whirlwind Spin (R)
  spinTimer: number;
  spinCooldown: number;
  spinMaxCooldown: number;
  spinAngleOffset: number;
  // Ember Lunge Thrust (F)
  thrustTimer: number;
  thrustCooldown: number;
  thrustMaxCooldown: number;
  thrustDirX: number;
  thrustDirY: number;
  thrustHitIds: Set<number>;
  // Animated sword pose
  weaponSwingTimer: number;
  weaponSwingDuration: number;
  weaponSwingDir: number;
  weaponKind: 'idle' | 'slash' | 'thrust' | 'spin';
  sunburst: number; // 0..100
  hitCounter: number;
  scarf: Vec2[];
  walkCycle: number;
  perfectDodgeCooldown: number;
  // Buffered inputs
  slashBuffer: number;
  dashBuffer: number;
  parryBuffer: number;
  spinBuffer: number;
  thrustBuffer: number;
  dashStrikeArmed: number;
}

export type EnemyKind = 'raider' | 'archer' | 'brute' | 'wisp' | 'warden';

export type EnemyState = 'chase' | 'windup' | 'attack' | 'recover' | 'stagger';

export type EnemyBrainRole =
  | 'duelist'
  | 'flanker'
  | 'ambusher'
  | 'tactician'
  | 'berserker'
  | 'protector';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  angle: number;
  state: EnemyState;
  stateTimer: number;
  actionCooldown: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  animPhase: number;
  telegraphX: number;
  telegraphY: number;
  telegraphAngle: number;
  telegraphRadius: number;
  attackPattern: number;
  spawnAnim: number;
  scoreValue: number;
  dashTargetX: number;
  dashTargetY: number;
  hitBySlashId: number;
  shielded: boolean;
  windupDuration: number;
  // Independent tactical AI brain fields
  brain: EnemyBrainRole;
  strafeDir: number;
  dodgeCooldown: number;
  dodgeTimer: number;
  dodgeDirX: number;
  dodgeDirY: number;
  brainTimer: number;
  targetCloneId: number | null;
  retreatTimer: number;
  adaptHits: number;
  armorHp: number;
  maxArmorHp: number;
  shieldPulseCd: number;
  enraged: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  reflected: boolean;
  kind: 'bolt' | 'ember' | 'crescent' | 'petal';
  life: number;
  maxLife: number;
  angle: number;
  color: string;
  explosive: boolean;
  hitIds: Set<number>;
}

export interface Pickup {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  kind: 'ember' | 'heart';
  age: number;
  bobOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  drag: number;
  shape: 'circle' | 'leaf' | 'spark' | 'ring';
  angle: number;
  spin: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  age: number;
  duration: number;
  isCallout: boolean;
}

export interface AmbientLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  swayPhase: number;
  color: string;
  alpha: number;
}

export interface SpawnIndicator {
  x: number;
  y: number;
  kind: EnemyKind;
  timer: number;
  duration: number;
}

export interface RunStats {
  score: number;
  bestScore: number;
  wave: number;
  bestWave: number;
  kills: number;
  parries: number;
  perfectDodges: number;
  maxCombo: number;
  bestStreakRank: StreakRankId;
  timeSeconds: number;
  isNewBest: boolean;
}

export interface TutorialStatus {
  visible: boolean;
  step: TutorialStepId;
  stepIndex: number;
  totalSteps: number;
  title: string;
  keyHint: string;
  progress: number; // 0..1
}

export type CloneBrainRole = 'hunter' | 'assassin' | 'flanker' | 'warden_slayer';

export interface CloneEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  life: number;
  maxLife: number;
  slashCooldown: number;
  dashCooldown: number;
  comboStep: number;
  walkCycle: number;
  weaponSwingTimer: number;
  weaponSwingDuration: number;
  weaponSwingDir: number;
  scarf: Vec2[];
  targetId: number | null;
  role: CloneBrainRole;
  strafeDir: number;
  retargetTimer: number;
  speedMult: number;
}

export interface HudSnapshot {
  state: GameState;
  difficulty: Difficulty;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  orbitBlades: number;
  score: number;
  bestScore: number;
  bestWave: number;
  wave: number;
  waveDifficultyPct: number;
  enemiesRemaining: number;
  combo: number;
  comboMultiplier: number;
  comboTimerRatio: number;
  streakRank: StreakRankId;
  streakLabel: string;
  streakColor: string;
  streakDamageBonus: number;
  dashReadyRatio: number;
  parryReadyRatio: number;
  spinReadyRatio: number;
  thrustReadyRatio: number;
  barrageReadyRatio: number;
  cloneReadyRatio: number;
  cloneActiveRemaining: number;
  cloneActiveCount: number;
  cloneSpawnCount: number;
  sunburst: number;
  muted: boolean;
  smartAim: boolean;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
  } | null;
  totalUpgrades: number;
  catalogSize: number;
  rerollsLeft: number;
  activeFamilies: Array<{ family: UpgradeFamily; count: number; color: string }>;
  upgradeChoices: UpgradeDef[];
  waveBanner: {
    title: string;
    subtitle: string;
    visible: boolean;
  };
  tutorial: TutorialStatus;
  runStats: RunStats | null;
}

export interface DifficultyConfig {
  label: string;
  summary: string;
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyCountMult: number;
  playerMaxHp: number;
  scoreMult: number;
}
