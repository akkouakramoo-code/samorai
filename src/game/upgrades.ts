export type UpgradeRarity = 'common' | 'rare' | 'epic' | 'mythic' | 'divine';

export type UpgradeFamily =
  | 'blade'
  | 'crescent'
  | 'lightning'
  | 'ember'
  | 'shadow'
  | 'gale'
  | 'bell'
  | 'vitality'
  | 'tempest'
  | 'orbit'
  | 'crit'
  | 'fortune';

export interface UpgradeEffect {
  damagePct?: number;        // +X% all melee damage
  reachPct?: number;         // +X% slash reach
  attackSpeedPct?: number;   // +X% faster swing speed
  moveSpeedPct?: number;     // +X% move speed
  dashCdPct?: number;        // -X% dash cooldown
  parryRadiusPct?: number;   // +X% parry radius
  parryDmgBonus?: number;    // +flat parry stagger damage
  maxHpBonus?: number;       // +flat max hearts
  healNow?: number;          // restore hearts immediately
  shieldCharge?: number;     // +spirit shield hits absorbed
  sunburstChargePct?: number;// +X% sunburst charge speed
  sunburstDmgBonus?: number; // +flat sunburst damage
  cloneDuration?: number;    // +seconds clone lasts
  cloneDmgPct?: number;      // +X% clone damage
  cloneExtra?: number;       // +extra clone spawned
  cloneCdPct?: number;       // -X% clone cooldown
  lightningDmg?: number;     // +chain lightning damage
  lightningJumps?: number;   // +chain lightning jumps
  crescentCount?: number;    // +crescent waves launched
  emberNovaDmg?: number;     // +explosion damage on kill
  emberNovaRadius?: number;  // +explosion radius
  lifestealDrop?: boolean;   // improves hit-to-heal siphon
  critChancePct?: number;    // +X% crit chance
  critMultBonus?: number;    // +X% crit damage multiplier
  orbitBlades?: number;      // +orbiting spirit blades around player
  petalBurst?: number;       // +explosive petals left on dash
  magnetPct?: number;        // +X% ember pull radius
  scorePct?: number;         // +X% score multiplier
  spinDmgPct?: number;       // +X% Whirlwind spin damage
  thrustDmgPct?: number;     // +X% Ember Thrust damage
  barrageCdPct?: number;     // -X% Omni-Barrage (G) cooldown
  barrageHitsBonus?: number; // +extra flurry pulses on Omni-Barrage (G)
  streakDurationBonus?: number; // +seconds streak timer lasts
  streakGainBonus?: number;  // +extra streak count per hit
  streakStormProc?: boolean; // auto mini slash storm on streak rank-up / every 20 hits
}

export interface UpgradeDef {
  id: string;
  name: string;
  family: UpgradeFamily;
  rarity: UpgradeRarity;
  statLine: string;
  description: string;
  accent: string;
  effects: UpgradeEffect;
}

export interface RarityMeta {
  label: string;
  color: string;
  glow: string;
  cardBg: string;
  border: string;
  badgeBg: string;
  weight: number;
}

export const RARITY_META: Record<UpgradeRarity, RarityMeta> = {
  common: {
    label: 'شائع',
    color: '#e6dcc8',
    glow: 'rgba(230, 220, 200, 0.25)',
    cardBg: 'linear-gradient(155deg, #2b2926 0%, #1d1c1a 100%)',
    border: 'rgba(230, 220, 200, 0.28)',
    badgeBg: 'rgba(230, 220, 200, 0.14)',
    weight: 46,
  },
  rare: {
    label: 'نادر',
    color: '#5be6bc',
    glow: 'rgba(91, 230, 188, 0.35)',
    cardBg: 'linear-gradient(155deg, #173534 0%, #122022 100%)',
    border: 'rgba(91, 230, 188, 0.52)',
    badgeBg: 'rgba(91, 230, 188, 0.16)',
    weight: 30,
  },
  epic: {
    label: 'ملحمي',
    color: '#f5be4f',
    glow: 'rgba(245, 190, 79, 0.42)',
    cardBg: 'linear-gradient(155deg, #3b2a14 0%, #1f1710 100%)',
    border: 'rgba(245, 190, 79, 0.68)',
    badgeBg: 'rgba(245, 190, 79, 0.2)',
    weight: 17,
  },
  mythic: {
    label: 'أسطوري',
    color: '#ff6e4a',
    glow: 'rgba(255, 110, 74, 0.55)',
    cardBg: 'linear-gradient(155deg, #4a1919 0%, #261015 58%, #361e0c 100%)',
    border: 'rgba(255, 194, 88, 0.92)',
    badgeBg: 'rgba(255, 110, 74, 0.26)',
    weight: 9,
  },
  divine: {
    label: 'سماوي',
    color: '#7ef7ff',
    glow: 'rgba(126, 247, 255, 0.65)',
    cardBg: 'linear-gradient(145deg, #1b1742 0%, #3d1847 48%, #103c42 100%)',
    border: 'rgba(148, 250, 255, 0.96)',
    badgeBg: 'rgba(126, 247, 255, 0.24)',
    weight: 4,
  },
};

export interface PlayerBuildStats {
  damageMult: number;
  reachMult: number;
  attackSpeedMult: number;
  moveSpeedMult: number;
  dashCdMult: number;
  parryRadiusMult: number;
  parryDmgBonus: number;
  sunburstChargeMult: number;
  sunburstDmgBonus: number;
  cloneDurationBonus: number;
  cloneDmgMult: number;
  cloneExtraCount: number;
  cloneCdMult: number;
  lightningDmg: number;
  lightningJumps: number;
  crescentCount: number;
  emberNovaDmg: number;
  emberNovaRadius: number;
  lifestealLevel: number;
  critChance: number;
  critMult: number;
  orbitBlades: number;
  petalBurst: number;
  magnetMult: number;
  scoreMult: number;
  spinDmgMult: number;
  thrustDmgMult: number;
  maxShield: number;
  barrageCdMult: number;
  barrageHitsBonus: number;
  streakDurationBonus: number;
  streakGainBonus: number;
  streakStormLevel: number;
}

export function createBaseBuildStats(): PlayerBuildStats {
  return {
    damageMult: 1,
    reachMult: 1,
    attackSpeedMult: 1,
    moveSpeedMult: 1,
    dashCdMult: 1,
    parryRadiusMult: 1,
    parryDmgBonus: 0,
    sunburstChargeMult: 1,
    sunburstDmgBonus: 0,
    cloneDurationBonus: 0,
    cloneDmgMult: 1,
    cloneExtraCount: 0,
    cloneCdMult: 1,
    lightningDmg: 0,
    lightningJumps: 0,
    crescentCount: 0,
    emberNovaDmg: 0,
    emberNovaRadius: 0,
    lifestealLevel: 0,
    critChance: 0.08,
    critMult: 1.65,
    orbitBlades: 0,
    petalBurst: 0,
    magnetMult: 1,
    scoreMult: 1,
    spinDmgMult: 1,
    thrustDmgMult: 1,
    maxShield: 0,
    barrageCdMult: 1,
    barrageHitsBonus: 0,
    streakDurationBonus: 0,
    streakGainBonus: 0,
    streakStormLevel: 0,
  };
}

export function applyUpgradeEffects(stats: PlayerBuildStats, e: UpgradeEffect) {
  if (e.damagePct) stats.damageMult += e.damagePct / 100;
  if (e.reachPct) stats.reachMult = Math.min(2.35, stats.reachMult + e.reachPct / 100);
  if (e.attackSpeedPct) stats.attackSpeedMult = Math.min(2.75, stats.attackSpeedMult + e.attackSpeedPct / 100);
  if (e.moveSpeedPct) stats.moveSpeedMult = Math.min(2.05, stats.moveSpeedMult + e.moveSpeedPct / 100);
  if (e.dashCdPct) stats.dashCdMult = Math.max(0.28, stats.dashCdMult * (1 - e.dashCdPct / 100));
  if (e.parryRadiusPct) stats.parryRadiusMult = Math.min(2.8, stats.parryRadiusMult + e.parryRadiusPct / 100);
  if (e.parryDmgBonus) stats.parryDmgBonus += e.parryDmgBonus;
  if (e.sunburstChargePct) stats.sunburstChargeMult += e.sunburstChargePct / 100;
  if (e.sunburstDmgBonus) stats.sunburstDmgBonus += e.sunburstDmgBonus;
  if (e.cloneDuration) stats.cloneDurationBonus += e.cloneDuration;
  if (e.cloneDmgPct) stats.cloneDmgMult += e.cloneDmgPct / 100;
  if (e.cloneExtra) stats.cloneExtraCount = Math.min(12, stats.cloneExtraCount + e.cloneExtra);
  if (e.cloneCdPct) stats.cloneCdMult = Math.max(0.32, stats.cloneCdMult * (1 - e.cloneCdPct / 100));
  if (e.lightningDmg) stats.lightningDmg += e.lightningDmg;
  if (e.lightningJumps) stats.lightningJumps = Math.min(9, stats.lightningJumps + e.lightningJumps);
  if (e.crescentCount) stats.crescentCount = Math.min(7, stats.crescentCount + e.crescentCount);
  if (e.emberNovaDmg) stats.emberNovaDmg += e.emberNovaDmg;
  if (e.emberNovaRadius) stats.emberNovaRadius = Math.min(280, stats.emberNovaRadius + e.emberNovaRadius);
  if (e.lifestealDrop) stats.lifestealLevel += 1;
  if (e.critChancePct) stats.critChance = Math.min(0.85, stats.critChance + e.critChancePct / 100);
  if (e.critMultBonus) stats.critMult += e.critMultBonus / 100;
  if (e.orbitBlades) stats.orbitBlades = Math.min(8, stats.orbitBlades + e.orbitBlades);
  if (e.petalBurst) stats.petalBurst = Math.min(8, stats.petalBurst + e.petalBurst);
  if (e.magnetPct) stats.magnetMult = Math.min(4.0, stats.magnetMult + e.magnetPct / 100);
  if (e.scorePct) stats.scoreMult += e.scorePct / 100;
  if (e.spinDmgPct) stats.spinDmgMult += e.spinDmgPct / 100;
  if (e.thrustDmgPct) stats.thrustDmgMult += e.thrustDmgPct / 100;
  if (e.shieldCharge) stats.maxShield = Math.min(6, stats.maxShield + e.shieldCharge);
  if (e.barrageCdPct) stats.barrageCdMult = Math.max(0.55, stats.barrageCdMult * (1 - e.barrageCdPct / 100));
  if (e.barrageHitsBonus) stats.barrageHitsBonus = Math.min(6, stats.barrageHitsBonus + e.barrageHitsBonus);
  if (e.streakDurationBonus) stats.streakDurationBonus = Math.min(5, stats.streakDurationBonus + e.streakDurationBonus);
  if (e.streakGainBonus) stats.streakGainBonus = Math.min(4, stats.streakGainBonus + e.streakGainBonus);
  if (e.streakStormProc) stats.streakStormLevel = Math.min(5, stats.streakStormLevel + 1);
}

const FAMILY_ACCENTS: Record<UpgradeFamily, string> = {
  blade: '#e85b3a',
  crescent: '#d9483b',
  lightning: '#f5be4f',
  ember: '#ff7033',
  shadow: '#3fd4b8',
  gale: '#4cc9b0',
  bell: '#e6b23e',
  vitality: '#4bc48a',
  tempest: '#ff9d3b',
  orbit: '#ffe07d',
  crit: '#ff4e6a',
  fortune: '#f2c15a',
};

const FAMILY_TITLES: Record<UpgradeFamily, string[]> = {
  blade: ['نصل الشمس', 'حدّ الفولاذ', 'سيف العاصفة', 'قاطع الحديد', 'مقصلة الغسق', 'نصل المعبد', 'شفرة السحاب', 'سيف الساموراي', 'حدّ التنين', 'نصل الفجر', 'قاطع الصخر', 'فولاذ الوادي'],
  crescent: ['الهلال القاطع', 'موجة الفجر', 'نصل القمر', 'قوس الرماد', 'هلال القيقب', 'طيف الشفرة', 'هلال الليل', 'قوس النجم', 'موجة الكسوف', 'هلال الدم', 'قوس الريح', 'شفرة الأفق'],
  lightning: ['صاعقة السماء', 'خاتم الرعد', 'شرارة الفجر', 'برق القمم', 'رعد المعبد', 'وميض الفولاذ', 'عاصفة البرق', 'شرارة الكون', 'قوس الكهرباء', 'رعد القيقب', 'صاعقة الظل', 'وميض السحاب'],
  ember: ['انفجار الجمر', 'رماد البركان', 'لهب الخريف', 'نيزك الساحة', 'شظايا الجحيم', 'قلب النار', 'جمرة التنين', 'لهيب الشروق', 'نار المعبد', 'رماد النجم', 'شعلة القمر', 'جحيم الريح'],
  shadow: ['سيد الظلال', 'طيف المبارز', 'مرآة الروح', 'جيش الأطياف', 'ظل الكاتانا', 'صدى الخيال', 'شبح الليل', 'روح السراب', 'خيال النصل', 'وهم الغسق', 'جيش الأشباح', 'حارس الظل'],
  gale: ['خطى الريح', 'عصف السراب', 'اندفاع النسيم', 'برق الخطوة', 'سرعة الصقر', 'أجنحة الوادي', 'عاصفة الخريف', 'ريح السيف', 'زوبعة الخطى', 'نسيم المعبد', 'طيف الريح', 'جناح البرق'],
  bell: ['صدى الجرس', 'درع البرونز', 'رنين الحسم', 'صدقة الحارس', 'هالة الرنين', 'مطرقة الصدى', 'جرس الفجر', 'حاجز النحاس', 'رنين الروح', 'درع المعبد', 'صدى الفولاذ', 'نغمة القمر'],
  vitality: ['قلب اللوتس', 'ندى الحياة', 'دم التنين', 'رحيق المعبد', 'حصن الروح', 'شفاء القيقب', 'زهرة الخلود', 'نبض الفجر', 'عافية الوادي', 'إكسير الكوي', 'نور الحياة', 'قلب الشمس'],
  tempest: ['روح العاصفة', 'غضب الخريف', 'شمس الغروب', 'إعصار النصل', 'ذروة السماء', 'وهج الفجر', 'طوفان السيوف', 'ألف ضربة', 'عاصفة القمر', 'غضب التنين', 'إعصار الجمر', 'سماء الغسق'],
  orbit: ['الشفرات الطائفة', 'هالة السيوف', 'مدار الفولاذ', 'نجوم النصل', 'حرس السيف', 'حلقة القاطع', 'فلك الشفرات', 'دائرة البرق', 'أجنحة الفولاذ', 'سيوف القمر', 'مدار الشمس', 'حارس الروح'],
  crit: ['عين النسر', 'الضربة القاضية', 'دقة الساموراي', 'طعنة القدر', 'غريزة الحسم', 'ثغرة الدرع', 'بصيرة الظل', 'نصل الإعدام', 'لحظة الصفر', 'طعنة البرق', 'حسم السماء', 'حدّ القدر'],
  fortune: ['بركة الكوي', 'بريق الذهب', 'حظ المعبد', 'كنز الوديان', 'فيض الجمر', 'وفرة النصر', 'جوهرة النهر', 'كنز القيقب', 'نعمة السحاب', 'ثروة الغسق', 'بريق القمر', 'ذهب الشمس'],
};

const TIER_PREFIXES: Record<UpgradeRarity, string[]> = {
  common: ['المصقول', 'المتين', 'الأصيل', 'الهادئ', 'السلس', 'الصلب', 'البسيط'],
  rare: ['المتوهّج', 'العتيق', 'المتقَن', 'اللازوردي', 'الحادّ', 'الرنان', 'الفريد'],
  epic: ['الملكي', 'المهيب', 'العاصف', 'المهيمن', 'المشتعل', 'اللامع', 'الجبار'],
  mythic: ['الخارق', 'الأسطوري', 'الإمبراطوري', 'المدمّر', 'الساحق', 'المطلق', 'الخالد'],
  divine: ['السماوي', 'الأزلي', 'الكوني', 'المقدّس', 'الإعجازي', 'السرمدي', 'الفائق'],
};

const SYNERGY_TAGS: Array<{ label: string; apply: (e: UpgradeEffect, scale: number) => void }> = [
  { label: '· +سرعة ضرب', apply: (e, s) => { e.attackSpeedPct = (e.attackSpeedPct ?? 0) + Math.round(7 * s); } },
  { label: '· +مدى السيف', apply: (e, s) => { e.reachPct = (e.reachPct ?? 0) + Math.round(6 * s); } },
  { label: '· +حاسمة', apply: (e, s) => { e.critChancePct = (e.critChancePct ?? 0) + Math.round(5 * s); } },
  { label: '· +ضرر الدوّامة', apply: (e, s) => { e.spinDmgPct = (e.spinDmgPct ?? 0) + Math.round(14 * s); } },
  { label: '· +طعنة الجمر', apply: (e, s) => { e.thrustDmgPct = (e.thrustDmgPct ?? 0) + Math.round(16 * s); } },
  { label: '· +عاصفة السلسلة', apply: (e) => { e.streakStormProc = true; e.streakDurationBonus = (e.streakDurationBonus ?? 0) + 0.8; } },
  { label: '· +ضربة وابل إضافية', apply: (e) => { e.barrageHitsBonus = (e.barrageHitsBonus ?? 0) + 1; e.barrageCdPct = (e.barrageCdPct ?? 0) + 8; } },
  { label: '· +١ نسخة شبح', apply: (e) => { e.cloneExtra = (e.cloneExtra ?? 0) + 1; } },
  { label: '· +تسريع السلسلة', apply: (e) => { e.streakGainBonus = (e.streakGainBonus ?? 0) + 1; e.streakDurationBonus = (e.streakDurationBonus ?? 0) + 0.6; } },
  { label: '· +نقاط', apply: (e, s) => { e.scorePct = (e.scorePct ?? 0) + Math.round(14 * s); } },
];

// Build exactly 1,008 unique, stat-backed upgrades (12 families × 84 crafted variants each!)
function buildUpgradeCatalog(): UpgradeDef[] {
  const list: UpgradeDef[] = [];
  const families = Object.keys(FAMILY_TITLES) as UpgradeFamily[];

  // 84 variants per family (12 titles × 7 distinct prefix/synergy slots = 84) -> 12 * 84 = 1,008 unique upgrades!
  const rarityBySlot = (slot: number): UpgradeRarity => {
    if (slot < 24) return 'common';
    if (slot < 46) return 'rare';
    if (slot < 64) return 'epic';
    if (slot < 76) return 'mythic';
    return 'divine';
  };

  families.forEach((family) => {
    const names = FAMILY_TITLES[family];
    for (let idx = 0; idx < 84; idx++) {
      const rarity = rarityBySlot(idx);
      const tierScale =
        rarity === 'common' ? 1
        : rarity === 'rare' ? 1.45
        : rarity === 'epic' ? 2.05
        : rarity === 'mythic' ? 2.85
        : 3.85;

      const titleIdx = idx % names.length;
      const prefixIdx = Math.floor(idx / names.length) % TIER_PREFIXES[rarity].length;
      const synergyIdx = (idx + prefixIdx * 2) % SYNERGY_TAGS.length;
      const fullName = `${names[titleIdx]} ${TIER_PREFIXES[rarity][prefixIdx]}`;

      let statLine = '';
      let description = '';
      const effects: UpgradeEffect = {};

      switch (family) {
        case 'blade': {
          const dmg = Math.round(14 * tierScale);
          const reach = Math.round(6 * tierScale);
          const spd = rarity === 'divine' || rarity === 'mythic' || rarity === 'epic' ? Math.round(7 * tierScale) : 0;
          effects.damagePct = dmg;
          effects.reachPct = reach;
          if (spd) effects.attackSpeedPct = spd;
          statLine = `+${dmg}٪ ضرر السيف · +${reach}٪ مدى${spd ? ` · +${spd}٪ سرعة` : ''}`;
          description = 'يعزّز حدّة نصل الكاتانا ليقطع صفوف الأعداء بضربات متتابعة خارقة.';
          break;
        }
        case 'crescent': {
          const waves = rarity === 'divine' ? 3 : rarity === 'mythic' ? 2 : 1;
          const dmg = Math.round(11 * tierScale);
          effects.crescentCount = waves;
          effects.damagePct = dmg;
          statLine = `+${waves} موجة هلالية قاطعة · +${dmg}٪ ضرر`;
          description = 'تطلق ضرباتك المتتالية أمواج طاقة قاطعة تخترق جميع الخصوم في الساحة.';
          break;
        }
        case 'lightning': {
          const lDmg = Math.round(26 * tierScale);
          const jumps = rarity === 'divine' ? 5 : rarity === 'mythic' ? 3 : rarity === 'epic' ? 2 : 1;
          effects.lightningDmg = lDmg;
          effects.lightningJumps = jumps;
          statLine = `صاعقة +${lDmg} ضرر · تقفز إلى +${jumps} خصوم`;
          description = 'تشتعل كل ٣ ضربات ببرق ذهبي يقفز بين الأعداء ويصعقهم بسرعة خاطفة.';
          break;
        }
        case 'ember': {
          const nDmg = Math.round(30 * tierScale);
          const nRad = Math.round(22 * tierScale);
          effects.emberNovaDmg = nDmg;
          effects.emberNovaRadius = nRad;
          if (rarity === 'mythic' || rarity === 'divine') effects.thrustDmgPct = rarity === 'divine' ? 85 : 55;
          statLine = `انفجار +${nDmg} ضرر عند الهزيمة · مدى +${nRad}`;
          description = 'كل عدو يُهزم ينفجر في كرة لهب تشعل كل من يقف بجواره فوراً.';
          break;
        }
        case 'shadow': {
          const dur = rarity === 'divine' ? 10 : rarity === 'mythic' ? 7 : rarity === 'epic' ? 5 : rarity === 'rare' ? 3 : 2;
          const cDmg = Math.round(22 * tierScale);
          const extra =
            rarity === 'divine' ? 4
            : rarity === 'mythic' ? 3
            : rarity === 'epic' ? 2
            : rarity === 'rare' ? 1
            : idx % 2 === 0 ? 1 : 0;
          const cd = Math.round(10 * Math.min(2.6, tierScale));
          effects.cloneDuration = dur;
          effects.cloneDmgPct = cDmg;
          effects.cloneCdPct = cd;
          if (extra) effects.cloneExtra = extra;
          statLine = `${extra ? `+${extra} ${extra >= 2 ? 'نسخ شبح' : 'نسخة شبح'} · ` : ''}+${dur} ثوانٍ · +${cDmg}٪ ضرر النسخة`;
          description = 'يزيد عدد أشباحك فوراً ويمنح كل شبح عقلاً مستقلاً لمطاردة أعداء مختلفين.';
          break;
        }
        case 'gale': {
          const mSpd = Math.round(8 * tierScale);
          const dCd = Math.round(10 * Math.min(2.4, tierScale));
          const petals = rarity === 'divine' ? 4 : rarity === 'mythic' ? 3 : rarity === 'epic' ? 2 : rarity === 'rare' ? 1 : 0;
          effects.moveSpeedPct = mSpd;
          effects.dashCdPct = dCd;
          if (petals) effects.petalBurst = petals;
          statLine = `+${mSpd}٪ سرعة حركة · −${dCd}٪ تهدئة الاندفاع${petals ? ` · +${petals} بتلات` : ''}`;
          description = 'يحرّر خطواتك لتنزلق بين المقذوفات وتهاجم من كل زاوية كالعاصفة.';
          break;
        }
        case 'bell': {
          const rad = Math.round(16 * tierScale);
          const pDmg = Math.round(22 * tierScale);
          const shield = rarity === 'divine' ? 2 : rarity === 'mythic' || rarity === 'epic' ? 1 : 0;
          effects.parryRadiusPct = rad;
          effects.parryDmgBonus = pDmg;
          if (shield) effects.shieldCharge = shield;
          statLine = `+${rad}٪ مدى الصد · +${pDmg} ضرر الصد${shield ? ` · +${shield} درع روح` : ''}`;
          description = 'يوسّع موجة الجرس البرونزي ويحوّل الصدّ إلى هجمة ساحقة.';
          break;
        }
        case 'vitality': {
          const hp = rarity === 'divine' ? 3 : rarity === 'mythic' ? 2 : rarity === 'epic' || rarity === 'rare' ? 1 : 0;
          const heal = rarity === 'divine' || rarity === 'mythic' ? 8 : 2;
          const shield = rarity === 'divine' ? 2 : rarity === 'mythic' ? 1 : 0;
          if (hp) effects.maxHpBonus = hp;
          effects.healNow = heal;
          if (shield) effects.shieldCharge = shield;
          if (rarity !== 'common') effects.lifestealDrop = true;
          statLine = `${hp ? `+${hp} قلب أقصى · ` : ''}شفاء ${heal}${shield ? ` · +${shield} درع` : ''}${rarity !== 'common' ? ' · مصّ حياة' : ''}`;
          description = 'يملأ روحك بعافية المعبد ويمنحك صموداً أسطورياً ضد الحراس.';
          break;
        }
        case 'tempest': {
          const chg = Math.round(18 * tierScale);
          const dmg = Math.round(48 * tierScale);
          const spin = Math.round(18 * tierScale);
          const bHits = rarity === 'divine' ? 3 : rarity === 'mythic' ? 2 : rarity === 'epic' ? 1 : 0;
          const bCd = Math.round(6 * Math.min(2.2, tierScale));
          effects.sunburstChargePct = chg;
          effects.sunburstDmgBonus = dmg;
          effects.spinDmgPct = spin;
          effects.barrageCdPct = bCd;
          effects.streakDurationBonus = rarity === 'divine' ? 2.2 : rarity === 'mythic' ? 1.5 : 0.8;
          if (bHits) effects.barrageHitsBonus = bHits;
          if (rarity !== 'common') effects.streakStormProc = true;
          if (rarity === 'mythic' || rarity === 'divine') effects.streakGainBonus = 1;
          statLine = `${bHits ? `+${bHits} ضربات وابل · ` : ''}+${chg}٪ شحن العاصفة · −${bCd}٪ انتظار الوابل${rarity !== 'common' ? ' · عاصفة سلسلة تلقائية' : ''}`;
          description = 'يعزّز هجمات السلسلة والوابل ويطلق عاصفة ضربات تلقائية عند ارتفاع رتبتك!';
          break;
        }
        case 'orbit': {
          const blades = rarity === 'divine' ? 3 : rarity === 'mythic' ? 2 : 1;
          const dmg = Math.round(10 * tierScale);
          effects.orbitBlades = blades;
          effects.damagePct = dmg;
          statLine = `+${blades} شفرة طائفة حولك · +${dmg}٪ ضرر`;
          description = 'تدور سيوف روحية لامعة حول جسدك وتقطّع كل عدو يقترب منك.';
          break;
        }
        case 'crit': {
          const cc = Math.round(7 * tierScale);
          const cm = Math.round(20 * tierScale);
          const thrust = Math.round(18 * tierScale);
          effects.critChancePct = cc;
          effects.critMultBonus = cm;
          effects.thrustDmgPct = thrust;
          statLine = `+${cc}٪ فرصة ضربة حاسمة · +${cm}٪ ضرر حاسم`;
          description = 'يجعل ضربات سيفك وطعنة الجمر تصيب نقاط الضعف بضرر هائل.';
          break;
        }
        case 'fortune': {
          const mag = Math.round(26 * tierScale);
          const sc = Math.round(16 * tierScale);
          const heal = rarity === 'divine' ? 4 : rarity === 'epic' || rarity === 'mythic' ? 2 : 1;
          effects.magnetPct = mag;
          effects.scorePct = sc;
          effects.healNow = heal;
          statLine = `+${sc}٪ نقاط مضاعفة · +${mag}٪ جذب · شفاء ${heal}`;
          description = 'يجذب الجمر الذهبي من بعيد ويضاعف غنيمتك في كل موجة.';
          break;
        }
      }

      // Layer a unique secondary synergy modifier on Rare+ upgrades so every card plays differently!
      if (rarity !== 'common') {
        const syn = SYNERGY_TAGS[synergyIdx];
        syn.apply(effects, Math.min(2.2, tierScale * 0.65));
        statLine += ` ${syn.label}`;
      }

      list.push({
        id: `${family}_${rarity}_${idx}`,
        name: fullName,
        family,
        rarity,
        statLine,
        description,
        accent:
          rarity === 'divine' ? '#7ef7ff'
          : rarity === 'mythic' ? '#ff6e4a'
          : rarity === 'epic' ? '#f5be4f'
          : FAMILY_ACCENTS[family],
        effects,
      });
    }
  });

  return list;
}

export const ALL_UPGRADES: UpgradeDef[] = buildUpgradeCatalog();

export function rollUpgrades(
  count: number,
  wave: number,
  excludeIds?: Set<string>
): UpgradeDef[] {
  // Higher waves boost chance of Epic, Mythic & Divine upgrades!
  const waveLuck = Math.min(1.95, 1 + (wave - 1) * 0.14);
  const picked: UpgradeDef[] = [];
  const usedIds = new Set<string>(excludeIds ?? []);
  const usedFamilies = new Set<UpgradeFamily>();

  for (let i = 0; i < count; i++) {
    const r = Math.random() * 100;
    let rarity: UpgradeRarity = 'common';
    const divineChance = Math.min(15, 4.5 * waveLuck);
    const mythicChance = Math.min(25, 11 * waveLuck);
    const epicChance = Math.min(32, 23 * waveLuck);
    const rareChance = 26;

    if (r < divineChance) rarity = 'divine';
    else if (r < divineChance + mythicChance) rarity = 'mythic';
    else if (r < divineChance + mythicChance + epicChance) rarity = 'epic';
    else if (r < divineChance + mythicChance + epicChance + rareChance) rarity = 'rare';
    else rarity = 'common';

    // Always prefer completely unseen IDs AND distinct families so every single round feels unique!
    let pool = ALL_UPGRADES.filter(
      (u) => u.rarity === rarity && !usedIds.has(u.id) && !usedFamilies.has(u.family)
    );
    if (pool.length === 0) {
      pool = ALL_UPGRADES.filter((u) => !usedIds.has(u.id) && !usedFamilies.has(u.family));
    }
    if (pool.length === 0) {
      pool = ALL_UPGRADES.filter((u) => !usedIds.has(u.id));
    }
    if (pool.length === 0) {
      pool = ALL_UPGRADES.filter((u) => !picked.some((p) => p.id === u.id));
    }

    // Surface exciting streak-attack or ghost-spawning upgrades reliably on slot 3
    if (i === count - 1) {
      const hasStreak = picked.some(
        (u) =>
          u.effects.streakStormProc ||
          (u.effects.barrageHitsBonus ?? 0) > 0 ||
          (u.effects.streakGainBonus ?? 0) > 0
      );
      const hasGhost = picked.some((u) => (u.effects.cloneExtra ?? 0) > 0);
      if (!hasStreak && Math.random() < 0.45) {
        const streakPool = pool.filter(
          (u) =>
            u.effects.streakStormProc ||
            (u.effects.barrageHitsBonus ?? 0) > 0 ||
            (u.effects.streakGainBonus ?? 0) > 0
        );
        if (streakPool.length > 0) pool = streakPool;
      } else if (!hasGhost && Math.random() < 0.42) {
        const ghostPool = pool.filter((u) => (u.effects.cloneExtra ?? 0) > 0);
        if (ghostPool.length > 0) pool = ghostPool;
      }
    }

    if (pool.length === 0) continue;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(chosen.id);
    usedFamilies.add(chosen.family);
    picked.push(chosen);
  }

  return picked;
}
