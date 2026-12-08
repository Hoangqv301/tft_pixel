import { CHAMPIONS } from '../data/champions';
import { ITEMS } from '../data/items';
import { ActiveTraitStatus, CombatUnit, ItemId, SpecialTraitState } from '../types/game';
import { getTraitTierLevel, getUnitEffectiveTraits } from './traitsEngine';

export interface StatLine {
  base: number;
  itemBonus: number;
  traitBonus: number;
  combatBonus: number;
  total: number;
}

export interface ComputedUnitStats {
  maxHp: StatLine;
  ad: StatLine;
  ap: StatLine;
  armor: StatLine;
  mr: StatLine;
  attackSpeed: StatLine;
  critChance: StatLine; // percentage 0..100
  critMult: StatLine;   // percentage e.g. 140
  omnivamp: StatLine;   // percentage 0..100
  dmgAmp: StatLine;     // percentage e.g. 12
  dmgReduction: StatLine; // percentage
  range: StatLine;
  startMana: number;
  maxMana: number;
  manaBonus: number;
  shieldPreview: number;
}

/**
 * Computes an exact, transparent breakdown of Base (star-scaled) + Item + Trait + Live Combat stats
 * so BOTH UnitInspector and CombatEngine use identical, authentic TFT math!
 */
export function computeUnitStatBreakdown(opts: {
  champId: string;
  stars: 1 | 2 | 3;
  items: ItemId[];
  activeTraits?: ActiveTraitStatus[];
  specialTraits?: SpecialTraitState;
  playerLevel?: number;
  liveUnit?: CombatUnit | null;
}): ComputedUnitStats | null {
  const def = CHAMPIONS[opts.champId];
  if (!def) return null;

  const hpMult = opts.stars === 1 ? 1 : opts.stars === 2 ? 1.8 : 3.2;
  const adMult = opts.stars === 1 ? 1 : opts.stars === 2 ? 1.65 : 2.8;

  const baseHp = Math.round(def.maxHp * hpMult);
  const baseAd = Math.round(def.ad * adMult);
  const baseAp = def.ap;
  const baseArmor = def.armor;
  const baseMr = def.mr;
  const baseAs = def.attackSpeed;
  const baseCritChance = Math.round(def.critChance * 100);
  const baseCritMult = Math.round(def.critMult * 100);
  const baseRange = def.range;

  // 1. Item bonuses (flat + % scaling on base stats!)
  let itemHp = 0;
  let itemHpPct = 0;
  let itemAd = 0;
  let itemAdPct = 0;
  let itemAp = 0;
  let itemAsPct = 0;
  let itemArmor = 0;
  let itemMr = 0;
  let itemMana = 0;
  let itemMaxManaDelta = 0;
  let itemCritChance = 0;
  let itemCritDmg = 0;
  let itemOmnivamp = 0;
  let itemDmgAmp = 0;
  let itemDmgRed = 0;
  let itemRange = 0;
  let shieldPreview = 0;

  for (const itemId of opts.items) {
    const it = ITEMS[itemId];
    if (!it) continue;
    const st = it.stats;
    if (st.hp) itemHp += st.hp;
    if (st.hpPct) itemHpPct += st.hpPct;
    if (st.ad) itemAd += st.ad;
    if (st.adPct) itemAdPct += st.adPct;
    if (st.ap) itemAp += st.ap;
    if (st.as) itemAsPct += st.as;
    if (st.armor) itemArmor += st.armor;
    if (st.mr) itemMr += st.mr;
    if (st.mana) itemMana += st.mana;
    if (st.critChance) itemCritChance += Math.round(st.critChance * 100);
    if (st.critDamage) itemCritDmg += Math.round(st.critDamage * 100);
    if (st.omnivamp) itemOmnivamp += Math.round(st.omnivamp * 100);
    if (st.dmgAmp) itemDmgAmp += Math.round(st.dmgAmp * 100);
    if (st.dmgReduction) itemDmgRed += Math.round(st.dmgReduction * 100);
    if (st.range) itemRange += st.range;

    if (itemId === 'blue_buff') itemMaxManaDelta -= 10;
    if (itemId === 'crownguard') shieldPreview += Math.round((baseHp + itemHp) * 0.25);
  }

  const totalItemHp = Math.round(itemHp + (baseHp + itemHp) * itemHpPct);
  const totalItemAd = Math.round(itemAd + baseAd * itemAdPct);
  const totalItemAs = Number((baseAs * itemAsPct).toFixed(3));

  // 2. Trait preview bonuses (only when activeTraits are passed)
  const traits = opts.activeTraits || [];
  const unitTraits = getUnitEffectiveTraits(opts.champId, opts.stars, opts.items, opts.specialTraits);
  const effLevel = opts.playerLevel ?? 5;
  const activeNonSoloCount = traits.filter((t) => t.activeBreakpoint !== null && t.trait.kind !== 'solo').length;

  let traitHp = 0;
  let traitAd = 0;
  let traitAp = 0;
  let traitArmor = 0;
  let traitMr = 0;
  let traitAsPct = 0;
  let traitDmgAmp = 0;
  let traitDmgRed = 0;

  const pentaLvl = getTraitTierLevel(traits, 'pentakill');
  if (pentaLvl > 0) {
    traitAp += [0, 20, 45, 90][pentaLvl] || 20;
    if (unitTraits.includes('pentakill')) {
      traitDmgAmp += Math.round(([0, 16, 36, 78][pentaLvl] || 16));
      traitDmgRed += Math.round(([0, 10, 20, 32][pentaLvl] || 10));
    }
  }
  const kdaLvl = getTraitTierLevel(traits, 'kda');
  if (kdaLvl > 0 && unitTraits.includes('kda')) {
    const pct = [0, 0.14, 0.24, 0.35, 0.5, 0.7, 0.95, 1.8][kdaLvl] || 0.24;
    traitHp += [0, 140, 240, 360, 520, 720, 950, 1600][kdaLvl] || 240;
    traitAd += Math.round((baseAd + totalItemAd) * pct);
    traitAp += Math.round(pct * 100);
  }
  const hsLvl = getTraitTierLevel(traits, 'heartsteel');
  if (hsLvl > 0 && unitTraits.includes('heartsteel')) {
    traitHp += [0, 80, 220, 420, 750, 1200][hsLvl] || 220;
  }
  const rockLvl = getTraitTierLevel(traits, 'rock');
  if (rockLvl > 0 && unitTraits.includes('rock')) {
    traitHp += [0, 240, 420, 650, 1200][rockLvl] || 240;
  }
  const edmLvl = getTraitTierLevel(traits, 'edm');
  if (edmLvl > 0 && unitTraits.includes('edm')) {
    traitAp += 8 * effLevel;
  }
  const gufengLvl = getTraitTierLevel(traits, 'gufeng');
  if (gufengLvl > 0 && unitTraits.includes('gufeng')) {
    traitHp += ([0, 45, 85, 140][gufengLvl] || 45) * effLevel;
    const stPer = [0, 4, 7, 12][gufengLvl] || 4;
    traitAd += stPer * effLevel;
    traitArmor += stPer * effLevel;
    traitMr += stPer * effLevel;
  }
  const hyperLvl = getTraitTierLevel(traits, 'hyperpop');
  if (hyperLvl > 0 && unitTraits.includes('hyperpop')) {
    traitAsPct += [0, 0.18, 0.32, 0.52, 0.85][hyperLvl] || 0.18;
  }
  const beachLvl = getTraitTierLevel(traits, 'beachpop');
  if (beachLvl > 0 && unitTraits.includes('beachpop')) {
    traitAsPct += [0, 0.18, 0.38, 0.7][beachLvl] || 0.18;
  }
  const illLvl = getTraitTierLevel(traits, 'illbeats');
  if (illLvl > 0) {
    traitHp += [0, 120, 240, 420][illLvl] || 120;
    traitDmgAmp += [0, 12, 24, 40][illLvl] || 12;
    traitAsPct += [0, 0.12, 0.24, 0.4][illLvl] || 0.12;
  }
  const jazzLvl = getTraitTierLevel(traits, 'jazz');
  if (jazzLvl > 0) {
    traitHp += ([0, 45, 90, 160][jazzLvl] || 45) * activeNonSoloCount;
    traitDmgAmp += Math.round(([0, 3.5, 7, 12][jazzLvl] || 3.5) * activeNonSoloCount);
  }
  const bodyLvl = getTraitTierLevel(traits, 'bodyguard');
  if (bodyLvl > 0) {
    const base = [0, 22, 50, 95][bodyLvl] || 22;
    const extra = unitTraits.includes('bodyguard') ? ([0, 23, 50, 95][bodyLvl] || 23) : 0;
    traitArmor += base + extra;
    traitMr += base + extra;
    if (unitTraits.includes('bodyguard')) shieldPreview += [0, 240, 560, 1100][bodyLvl] || 240;
  }
  const juggLvl = getTraitTierLevel(traits, 'juggernaut');
  if (juggLvl > 0) {
    traitHp += [0, 120, 260, 460][juggLvl] || 120;
    if (unitTraits.includes('juggernaut')) {
      traitHp += [0, 200, 490, 890][juggLvl] || 200;
      traitDmgRed += [0, 12, 24, 36][juggLvl] || 12;
    }
  }
  const frontLvl = getTraitTierLevel(traits, 'frontman');
  if (frontLvl > 0 && unitTraits.includes('frontman')) {
    traitHp += [0, 240, 560, 1100][frontLvl] || 240;
    traitArmor += [0, 15, 35, 70][frontLvl] || 15;
    traitMr += [0, 15, 35, 70][frontLvl] || 15;
  }

  const totalTraitAs = Number((baseAs * traitAsPct).toFixed(3));

  // 3. If live CombatUnit is provided, reflect real-time combat stacks (Guinsoo, Titan, Archangel, Gargoyle, Nashor, etc.)!
  const live = opts.liveUnit;
  const makeLine = (base: number, itemB: number, traitB: number, liveTotal?: number, decimals = 0): StatLine => {
    const preCombatTotal = base + itemB + traitB;
    const finalTotal = liveTotal !== undefined ? liveTotal : preCombatTotal;
    const combatB = liveTotal !== undefined ? finalTotal - preCombatTotal : 0;
    const roundFn = (v: number) => (decimals > 0 ? Number(v.toFixed(decimals)) : Math.round(v));
    return {
      base: roundFn(base),
      itemBonus: roundFn(itemB),
      traitBonus: roundFn(traitB),
      combatBonus: roundFn(combatB),
      total: roundFn(finalTotal),
    };
  };

  const maxMana = Math.max(20, def.maxMana + itemMaxManaDelta);
  const startMana = Math.min(maxMana, def.startMana + itemMana);

  return {
    maxHp: makeLine(baseHp, totalItemHp, traitHp, live?.maxHp),
    ad: makeLine(baseAd, totalItemAd, traitAd, live?.ad),
    ap: makeLine(baseAp, itemAp, traitAp, live?.ap),
    armor: makeLine(baseArmor, itemArmor, traitArmor, live?.armor),
    mr: makeLine(baseMr, itemMr, traitMr, live?.mr),
    attackSpeed: makeLine(baseAs, totalItemAs, totalTraitAs, live ? Math.min(5, live.attackSpeed) : undefined, 2),
    critChance: makeLine(baseCritChance, itemCritChance, 0, live ? Math.min(100, Math.round(live.critChance * 100)) : undefined),
    critMult: makeLine(baseCritMult, itemCritDmg, 0, live ? Math.round(live.critMult * 100) : undefined),
    omnivamp: makeLine(0, itemOmnivamp, 0, live ? Math.round(live.omnivamp * 100) : undefined),
    dmgAmp: makeLine(0, itemDmgAmp, traitDmgAmp, live ? Math.round((live.dmgAmp - 1) * 100) : undefined),
    dmgReduction: makeLine(0, itemDmgRed, traitDmgRed, live ? Math.round(live.dmgReduction * 100) : undefined),
    range: makeLine(baseRange, itemRange, 0, live?.range),
    startMana: live ? Math.round(live.mana) : startMana,
    maxMana: live ? live.maxMana : maxMana,
    manaBonus: itemMana,
    shieldPreview: live ? Math.round(live.shield) : shieldPreview,
  };
}
