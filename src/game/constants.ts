import { BoonDef, Difficulty, DifficultyConfig, Pillar, Pond, StreakRankId } from './types';

// Logical arena dimensions (centered in viewport with generous sky margin)
export const ARENA_WIDTH = 1120;
export const ARENA_HEIGHT = 720;
export const ARENA_CORNER_RADIUS = 38;

export const STORAGE_BEST_SCORE = 'embervale_best_score_v1';
export const STORAGE_BEST_WAVE = 'embervale_best_wave_v1';
export const STORAGE_MUTED = 'embervale_muted_v1';
export const STORAGE_DIFFICULTY = 'embervale_difficulty_v1';
export const STORAGE_TUTORIAL_DONE = 'embervale_tutorial_done_v1';
export const STORAGE_SMART_AIM = 'embervale_smart_aim_v1';

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  wanderer: {
    label: 'رحّال',
    summary: 'وتيرة مريحة · ٦ قلوب',
    enemyHpMult: 0.8,
    enemySpeedMult: 0.88,
    enemyCountMult: 0.85,
    playerMaxHp: 6,
    scoreMult: 0.9,
  },
  ronin: {
    label: 'مبارز',
    summary: 'تحدٍ متوازن · ٥ قلوب',
    enemyHpMult: 1,
    enemySpeedMult: 1,
    enemyCountMult: 1,
    playerMaxHp: 5,
    scoreMult: 1,
  },
  legend: {
    label: 'أسطورة',
    summary: 'فولاذ لا يرحم · ٤ قلوب',
    enemyHpMult: 1.25,
    enemySpeedMult: 1.12,
    enemyCountMult: 1.2,
    playerMaxHp: 4,
    scoreMult: 1.4,
  },
};

export const ARENA_PILLARS: Pillar[] = [
  { x: -270, y: -155, radius: 28, kind: 'torii', flickerOffset: 0 },
  { x: 270, y: -155, radius: 28, kind: 'torii', flickerOffset: 1.4 },
  { x: -270, y: 155, radius: 28, kind: 'torii', flickerOffset: 2.8 },
  { x: 270, y: 155, radius: 28, kind: 'torii', flickerOffset: 4.1 },
  { x: 0, y: -235, radius: 20, kind: 'brazier', flickerOffset: 0.7 },
  { x: 0, y: 235, radius: 20, kind: 'brazier', flickerOffset: 3.3 },
];

export const ARENA_PONDS: Pond[] = [
  { x: -425, y: -245, rx: 92, ry: 68, koiPhase: 0.4, koiSpeed: 0.55 },
  { x: 425, y: 245, rx: 92, ry: 68, koiPhase: 2.9, koiSpeed: -0.5 },
];

export const BOON_CATALOG: BoonDef[] = [
  {
    id: 'sunsteel',
    name: 'نصل الشمس',
    stat: '+٥٠٪ ضرر السيف · +٢٢٪ مدى الضربة',
    description: 'يشحن نصل سيفك بلهب شمسي خارق لضربات هائلة وواسعة المدى.',
    accent: '#e05a33',
    maxStacks: 5,
  },
  {
    id: 'gale',
    name: 'خطى الريح',
    stat: '+٢٢٪ سرعة · −٣٠٪ تهدئة الاندفاع',
    description: 'تتحرك كالعاصفة وتنزلق عبر الساحة بأقصى سرعة وخفة.',
    accent: '#2c9b8e',
    maxStacks: 3,
  },
  {
    id: 'iron_bell',
    name: 'صدى الجرس',
    stat: '+٥٥٪ مدى الصد · انفجارات ساحقة',
    description: 'كل صد ناجح يطلق انفجاراً برونزياً يمسح الأعداء والمقذوفات.',
    accent: '#d99b26',
    maxStacks: 3,
  },
  {
    id: 'twin_crescent',
    name: 'الهلال المزدوج',
    stat: 'إطلاق موجتين قاطعتين بكل ضربة ثالثة ورابعة',
    description: 'تقذف أمواجاً هلالية خارقة تخترق كل صفوف الأعداء في الساحة.',
    accent: '#c94c38',
    maxStacks: 3,
  },
  {
    id: 'maple_siphon',
    name: 'جذب القيقب',
    stat: 'شفاء قلبين · +٨٠٪ مدى جذب الجمر',
    description: 'يجذب الجمر من أرجاء الساحة كاملة ويعيد إليك عافية قلبين فوراً.',
    accent: '#b8424d',
    maxStacks: 4,
  },
  {
    id: 'ghost_step',
    name: 'خطوة الطيف',
    stat: 'الاندفاع ينثر ٣ بتلات متفجرة',
    description: 'كل اندفاع يخلّف سلسلة انفجارات جمرية تدمّر كل من يطاردك.',
    accent: '#d96b27',
    maxStacks: 3,
  },
  {
    id: 'thunder_ring',
    name: 'خاتم الرعد',
    stat: 'صاعقة كل ٣ ضربات تقفز بين ٤ خصوم',
    description: 'صواعق ذهبية عاصفة تنفجر من سيفك وتصعق الحشود بسرعة مذهلة.',
    accent: '#e5a928',
    maxStacks: 4,
  },
  {
    id: 'lotus_heart',
    name: 'قلب اللوتس',
    stat: '+٢ قلب أقصى · شفاء كامل',
    description: 'يضاعف صمودك بقلبين إضافيين ويعيد جميع قلوبك ممتلئة فوراً.',
    accent: '#3e8c6e',
    maxStacks: 3,
  },
  {
    id: 'tempest_soul',
    name: 'روح العاصفة',
    stat: '+٧٠٪ شحن العاصفة · ضرر مضاعف',
    description: 'تشحن عاصفة الخريف بسرعة جنونية وتمزّق كل خصم في مداها.',
    accent: '#c48324',
    maxStacks: 3,
  },
  {
    id: 'ember_nova',
    name: 'انفجار الجمر',
    stat: 'كل خصم يُهزم ينفجر بضرر محيطي ضخم',
    description: 'تحوّل كل ضربة قاضية إلى سلسلة انفجارات نارية تلتهم المجموعات!',
    accent: '#ff6b2c',
    maxStacks: 3,
  },
  {
    id: 'crimson_siphon',
    name: 'نصل الحياة',
    stat: '+٢٥٪ سرعة ضرب · +١ قلب كل ١٦ ضربة',
    description: 'يمنحك وتيرة قتال خاطفة ويمدّك بالشفاء المستمر أثناء الهجوم.',
    accent: '#e04f5e',
    maxStacks: 3,
  },
  {
    id: 'shadow_lord',
    name: 'سيد الظلال',
    stat: '+١ نسخة إضافية · +٤ ثوانٍ · +٤٥٪ ضرر',
    description: 'يضاعف قوة وعدد نسخ الظل لتجتاح الساحة وتفتك بجميع الخصوم!',
    accent: '#3fd4b8',
    maxStacks: 3,
  },
];

export const PALETTE = {
  valleyTop: '#33464f',
  valleyMid: '#4f6468',
  valleyMist: '#9ca89d',
  stoneBase: '#cfc3ab',
  stoneLight: '#ded4bf',
  stoneDark: '#b2a48c',
  stoneMortar: '#8c7e6a',
  cliffTop: '#7a6f5f',
  cliffDeep: '#4a4339',
  moss: '#677c52',
  mossLight: '#819664',
  ink: '#201e1c',
  inkSoft: '#3b3530',
  ivory: '#f6efe2',
  woodVermilion: '#a63e2e',
  woodDeep: '#6c261c',
  brass: '#b88b3a',
  brassLight: '#e0b865',
  pondDeep: '#2b676e',
  pondLight: '#498b8d',
  vermilion: '#e04f30',
  gold: '#f2b749',
  creamGlow: '#fff4d6',
  enemyIndigo: '#384664',
  enemyCrimson: '#9c2d39',
  danger: '#e53935',
  leafColors: ['#c8432c', '#df6b2a', '#e9a23b', '#9f2f2b', '#d95734'],
};

export interface StreakTier {
  min: number;
  rank: StreakRankId;
  label: string;
  color: string;
  mult: number;
  damageBonus: number;
  visualTier: number;
}

export const STREAK_TIERS: StreakTier[] = [
  { min: 0, rank: 'NONE', label: '', color: '#f6efe2', mult: 1, damageBonus: 0, visualTier: 0 },
  { min: 2, rank: 'D', label: 'متسلسل', color: '#dfd4be', mult: 1, damageBonus: 0, visualTier: 0 },
  { min: 5, rank: 'C', label: 'ماهر', color: '#7cc6a7', mult: 2, damageBonus: 0.06, visualTier: 1 },
  { min: 9, rank: 'B', label: 'بارع', color: '#f2b749', mult: 3, damageBonus: 0.12, visualTier: 1 },
  { min: 15, rank: 'A', label: 'مذهل', color: '#ef7b35', mult: 5, damageBonus: 0.2, visualTier: 2 },
  { min: 24, rank: 'S', label: 'أسطوري', color: '#e84838', mult: 7, damageBonus: 0.3, visualTier: 3 },
  { min: 36, rank: 'SS', label: 'لا يُقهر', color: '#ffe88a', mult: 10, damageBonus: 0.42, visualTier: 3 },
];

export function getStreakTier(combo: number): StreakTier {
  let current = STREAK_TIERS[0];
  for (let i = 0; i < STREAK_TIERS.length; i++) {
    if (combo >= STREAK_TIERS[i].min) {
      current = STREAK_TIERS[i];
    }
  }
  return current;
}

export function getComboMultiplier(combo: number): number {
  return getStreakTier(combo).mult;
}

export const RANK_ORDER: Record<StreakRankId, number> = {
  NONE: 0,
  D: 1,
  C: 2,
  B: 3,
  A: 4,
  S: 5,
  SS: 6,
};
