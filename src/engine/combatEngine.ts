import { CHAMPIONS, PLAYABLE_CHAMPIONS } from '../data/champions';
import { COMPLETED_ITEMS, COMPONENT_IDS, ITEMS } from '../data/items';
import {
  ActiveTraitStatus,
  CombatUnit,
  DamageRecord,
  DamageType,
  FloatingText,
  ItemId,
  LootOrb,
  OwnedUnit,
  Projectile,
  SpecialTraitState,
  SpellVfxKind,
  VisualEffect,
} from '../types/game';
import { sfx } from './audio';
import { BoardLayout, findNextHexStep, hexDistance, hexToPixel } from './hexGrid';
import { EnemySpawn } from './lobbyBots';
import { PlannedOrbDrop } from './lootSystem';
import { computeActiveTraits, getTraitTierLevel, getUnitEffectiveTraits } from './traitsEngine';

let uidCounter = 1;
function nextId(prefix: string): string {
  return `${prefix}_${uidCounter++}`;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class CombatSimulation {
  public units: CombatUnit[] = [];
  public projectiles: Projectile[] = [];
  public effects: VisualEffect[] = [];
  public floatingTexts: FloatingText[] = [];
  public lootOrbs: LootOrb[] = [];
  public damageMap: Record<string, DamageRecord> = {};
  public elapsed = 0;
  public isOvertime = false;
  public finished = false;
  public winner: 'player' | 'enemy' | 'draw' | null = null;
  public playerTraits: ActiveTraitStatus[] = [];
  public enemyTraits: ActiveTraitStatus[] = [];
  public heartsEarned = 0;
  public hyperpopCasts = 0;
  public hyperpopKills = 0;
  public hyperpopHypeEarned = 0;
  public ionicCheers = 0;
  public trueDamageBling = 0;
  public malzaharDmg = 0;
  public xayahTeamDmg = 0;
  public eightBitDamageEarned = 0;
  public zeriGothStolenAd = 0;
  public classicalCaptivateSec = 0;

  private playerAugments: Set<string>;
  private enemyAugments: Set<string>;
  private playerSpecial?: SpecialTraitState;
  private playerLevel: number;
  private rng: () => number;
  private isPvE: boolean;
  private stage: number;
  private layout: BoardLayout;
  private redemptionTimer = 0;
  private beachBreezeTimer = 0;
  private jannaGaleFired = false;
  private tangoPartnerUids = new Set<string>();
  private zeriStoleSet = new Set<string>();
  private garenAccumMap = new Map<string, number>();
  private garenSynthDone = new Set<string>();
  private pentakillExecutedCount = { player: 0, enemy: 0 };
  private plannedPvEDrops: PlannedOrbDrop[] = [];

  constructor(
    playerUnits: OwnedUnit[],
    enemySpawns: EnemySpawn[],
    playerAugments: string[],
    isPvE: boolean,
    stage: number,
    layout: BoardLayout,
    enemyAugments: string[] = [],
    combatSeed?: number,
    playerLevel = 5,
    playerSpecial?: SpecialTraitState,
    plannedPvEDrops: PlannedOrbDrop[] = []
  ) {
    this.playerAugments = new Set(playerAugments);
    this.enemyAugments = new Set(enemyAugments);
    this.playerSpecial = playerSpecial;
    this.playerLevel = playerLevel;
    this.rng = mulberry32(combatSeed ?? Math.floor(Math.random() * 2147483647));
    this.isPvE = isPvE;
    this.stage = stage;
    this.layout = layout;
    this.plannedPvEDrops = [...plannedPvEDrops];

    this.playerTraits = computeActiveTraits(playerUnits, playerSpecial);
    this.enemyTraits = computeActiveTraits(enemySpawns);

    for (const u of playerUnits) {
      if (u.location.type !== 'board') continue;
      const cu = this.buildCombatUnit(
        u.uid,
        u.champId,
        u.stars,
        u.items,
        u.location.col,
        u.location.row,
        'player',
        this.playerTraits
      );
      this.units.push(cu);
      this.initDamageRecord(cu);
    }

    for (let i = 0; i < enemySpawns.length; i++) {
      const e = enemySpawns[i];
      const cu = this.buildCombatUnit(
        `enemy_${i}_${e.champId}`,
        e.champId,
        e.stars,
        e.items,
        e.col,
        e.row,
        'enemy',
        this.enemyTraits
      );
      this.units.push(cu);
      this.initDamageRecord(cu);
    }

    this.applyStartOfCombatSpecialMechanics();
    this.performSlayerLeaps();
  }

  public updateLayout(layout: BoardLayout) {
    this.layout = layout;
    for (const u of this.units) {
      const pos = hexToPixel(u.col, u.row, layout);
      u.targetX = pos.x;
      u.targetY = pos.y;
    }
  }

  /**
   * Immediately applies a newly equipped or combined item onto a living player unit MID-COMBAT!
   * Updates u.items (so icon & combat passives like Guinsoo/Shojin/BT/Warmog activate right away)
   * and immediately grants all flat & percentage stats to the moving champion!
   */
  public applyLiveItemEquip(
    unitUid: string,
    addedItemId: ItemId,
    replacedComponentId?: ItemId
  ): boolean {
    const u = this.units.find((cu) => cu.uid === unitUid && cu.alive && cu.team === 'player');
    if (!u) return false;
    const def = CHAMPIONS[u.champId];
    if (!def) return false;

    const hpMult = u.stars === 1 ? 1 : u.stars === 2 ? 1.8 : 3.2;
    const adMult = u.stars === 1 ? 1 : u.stars === 2 ? 1.65 : 2.8;
    const baseStarHp = Math.round(def.maxHp * hpMult);
    const baseStarAd = Math.round(def.ad * adMult);
    const baseChampAs = def.attackSpeed;

    const applyItemDelta = (iid: ItemId, sign: 1 | -1) => {
      const it = ITEMS[iid];
      if (!it) return;
      const st = it.stats;
      let hpDelta = 0;
      if (st.hp) hpDelta += st.hp;
      if (st.hpPct) hpDelta += Math.round(baseStarHp * st.hpPct);
      if (hpDelta !== 0) {
        u.maxHp = Math.max(100, u.maxHp + sign * hpDelta);
        if (sign > 0) u.hp = Math.min(u.maxHp, u.hp + hpDelta);
        else u.hp = Math.min(u.maxHp, Math.max(1, u.hp));
      }
      let adDelta = 0;
      if (st.ad) adDelta += st.ad;
      if (st.adPct) adDelta += Math.round(baseStarAd * st.adPct);
      if (adDelta !== 0) u.ad = Math.max(10, u.ad + sign * adDelta);
      if (st.ap) u.ap = Math.max(0, u.ap + sign * st.ap);
      if (st.as) {
        const asDelta = baseChampAs * st.as;
        u.baseAttackSpeed = Math.max(0.25, u.baseAttackSpeed + sign * asDelta);
        u.attackSpeed = Math.min(5.0, Math.max(0.25, u.attackSpeed + sign * asDelta));
      }
      if (st.armor) {
        u.armor = Math.max(0, u.armor + sign * st.armor);
        u.baseArmor = Math.max(0, u.baseArmor + sign * st.armor);
      }
      if (st.mr) {
        u.mr = Math.max(0, u.mr + sign * st.mr);
        u.baseMr = Math.max(0, u.baseMr + sign * st.mr);
      }
      if (st.mana && sign > 0) {
        u.mana = Math.min(u.maxMana, u.mana + st.mana);
      }
      if (st.critChance) u.critChance = Math.min(1, Math.max(0, u.critChance + sign * st.critChance));
      if (st.critDamage) u.critMult = Math.max(1.2, u.critMult + sign * st.critDamage);
      if (st.omnivamp) u.omnivamp = Math.max(0, u.omnivamp + sign * st.omnivamp);
      if (st.dmgAmp) u.dmgAmp = Math.max(0.5, u.dmgAmp + sign * st.dmgAmp);
      if (st.dmgReduction) u.dmgReduction = Math.min(0.65, Math.max(0, u.dmgReduction + sign * st.dmgReduction));
      if (st.range) u.range = Math.max(1, u.range + sign * st.range);

      if (sign > 0) {
        if (iid === 'infinity_edge' || iid === 'jeweled_gauntlet') {
          if (u.spellCrit) u.critMult += 0.15;
          u.spellCrit = true;
        }
        if (iid === 'blue_buff') {
          u.maxMana = Math.max(20, u.maxMana - 10);
          u.mana = Math.min(u.maxMana, u.mana);
        }
        if (iid === 'quicksilver') u.ccImmune = true;
        if (iid === 'crownguard') u.shield += Math.round(u.maxHp * 0.25);
        if (iid === 'adaptive_helm') {
          if (u.row <= 5) {
            u.armor += 40;
            u.mr += 40;
          } else {
            u.ap += 20;
          }
        }
      }
    };

    if (replacedComponentId) {
      const idx = u.items.indexOf(replacedComponentId);
      if (idx !== -1) {
        u.items.splice(idx, 1);
        applyItemDelta(replacedComponentId, -1);
      }
    }

    u.items.push(addedItemId);
    applyItemDelta(addedItemId, 1);

    // Thief's Gloves equipped mid-combat immediately grants 2 random completed items!
    if (addedItemId === 'thiefs_gloves') {
      const tgPool = COMPLETED_ITEMS.filter(
        (it) => it.id !== 'thiefs_gloves' && !it.grantsTeamSize && !it.grantsTrait
      );
      if (tgPool.length >= 2) {
        const idx1 = Math.floor(this.rng() * tgPool.length);
        const idx2 = (idx1 + 1 + Math.floor(this.rng() * (tgPool.length - 1))) % tgPool.length;
        u.items.push(tgPool[idx1].id, tgPool[idx2].id);
        applyItemDelta(tgPool[idx1].id, 1);
        applyItemDelta(tgPool[idx2].id, 1);
      }
    }

    const itDef = ITEMS[addedItemId];
    this.spawnEffect('starup', u.x, u.y, 36, itDef?.color || '#facc15', 0.5);
    this.spawnFloatText(u.x, u.y - 34, `✨ +${itDef?.shortName || addedItemId}!`, '#fef08a', 0.9);
    return true;
  }

  private initDamageRecord(u: CombatUnit) {
    this.damageMap[u.uid] = {
      uid: u.uid,
      champId: u.champId,
      name: u.name,
      stars: u.stars,
      team: u.team,
      physical: 0,
      magic: 0,
      trueDmg: 0,
      taken: 0,
      healed: 0,
      kills: 0,
    };
  }

  private buildCombatUnit(
    uid: string,
    champId: string,
    stars: 1 | 2 | 3,
    items: ItemId[],
    col: number,
    row: number,
    team: 'player' | 'enemy',
    traits: ActiveTraitStatus[]
  ): CombatUnit {
    const def = CHAMPIONS[champId];
    const hpMult = stars === 1 ? 1 : stars === 2 ? 1.8 : 3.2;
    const adMult = stars === 1 ? 1 : stars === 2 ? 1.65 : 2.8;

    let maxHp = Math.round(def.maxHp * hpMult);
    let ad = Math.round(def.ad * adMult);
    let ap = def.ap;
    let armor = def.armor;
    let mr = def.mr;
    let attackSpeed = def.attackSpeed;
    let range = def.range;
    let maxMana = def.maxMana;
    let mana = def.startMana;
    let critChance = def.critChance;
    let critMult = def.critMult;
    let omnivamp = 0;
    let shield = 0;
    let spellCrit = false;
    let dmgAmp = 1;
    let dmgReduction = 0;
    let ccImmune = champId === 'baron_nashor';
    let noBasicAttack = champId === 'sona';
    const unitTraits = getUnitEffectiveTraits(
      champId,
      stars,
      items,
      team === 'player' ? this.playerSpecial : undefined
    );

    // === AUTHENTIC TFT ITEM BONUSES (FLAT + % SCALING + THIEF'S GLOVES + ADAPTIVE HELM!) ===
    const effectiveItems: ItemId[] = [...items];
    if (effectiveItems.includes('thiefs_gloves')) {
      const tgPool = COMPLETED_ITEMS.filter(
        (it) => it.id !== 'thiefs_gloves' && !it.grantsTeamSize && !it.grantsTrait
      );
      if (tgPool.length >= 2) {
        const idx1 = Math.floor(this.rng() * tgPool.length);
        const idx2 = (idx1 + 1 + Math.floor(this.rng() * (tgPool.length - 1))) % tgPool.length;
        effectiveItems.push(tgPool[idx1].id, tgPool[idx2].id);
      }
    }

    const baseStarAd = ad;
    let totalHpPct = 0;
    let totalAdPct = 0;
    let totalAsPct = 0;
    let spellCritCount = 0;

    for (const itemId of effectiveItems) {
      const item = ITEMS[itemId];
      if (!item) continue;
      const st = item.stats;
      if (st.hp) maxHp += st.hp;
      if (st.hpPct) totalHpPct += st.hpPct;
      if (st.ad) ad += st.ad;
      if (st.adPct) totalAdPct += st.adPct;
      if (st.ap) ap += st.ap;
      if (st.as) totalAsPct += st.as;
      if (st.armor) armor += st.armor;
      if (st.mr) mr += st.mr;
      if (st.mana) mana += st.mana;
      if (st.critChance) critChance += st.critChance;
      if (st.critDamage) critMult += st.critDamage;
      if (st.omnivamp) omnivamp += st.omnivamp;
      if (st.dmgAmp) dmgAmp += st.dmgAmp;
      if (st.dmgReduction) dmgReduction += st.dmgReduction;
      if (st.range) range += st.range;

      if (itemId === 'infinity_edge' || itemId === 'jeweled_gauntlet') {
        spellCrit = true;
        spellCritCount += 1;
      }
      if (itemId === 'blue_buff') maxMana = Math.max(20, maxMana - 10);
      if (itemId === 'quicksilver') ccImmune = true;
      if (itemId === 'adaptive_helm') {
        const isFrontline = team === 'player' ? row <= 5 : row >= 2;
        if (isFrontline) {
          armor += 40;
          mr += 40;
        } else {
          ap += 20;
        }
      }
    }
    if (totalHpPct > 0) maxHp = Math.round(maxHp * (1 + totalHpPct));
    if (totalAdPct > 0) ad += Math.round(baseStarAd * totalAdPct);
    if (totalAsPct > 0) attackSpeed *= 1 + totalAsPct;
    if (spellCritCount >= 2) critMult += 0.15;

    for (const itemId of effectiveItems) {
      if (itemId === 'crownguard') shield += Math.round(maxHp * 0.25);
    }

    // === SET 19 PATCH 19.1 ALL 50 OFFICIAL TRAITS (INCLUDING EMBLEMS!) ===
    const activeNonSoloCount = traits.filter(
      (t) => t.activeBreakpoint !== null && t.trait.kind !== 'solo'
    ).length;
    const activeBandCount = traits.filter(
      (t) => t.activeBreakpoint !== null && t.trait.kind === 'origin'
    ).length;
    const effLevel = team === 'player' ? this.playerLevel : Math.max(3, this.stage + 1);

    const pentakillLvl = getTraitTierLevel(traits, 'pentakill');
    if (pentakillLvl > 0) {
      // Pentakill grants team-wide AP + execution & Ghoul summons!
      ap += [0, 20, 45, 90][pentakillLvl] || 20;
      if (unitTraits.includes('pentakill')) {
        dmgAmp += pentakillLvl === 1 ? 0.16 : pentakillLvl === 2 ? 0.36 : 0.78;
        dmgReduction += pentakillLvl === 1 ? 0.1 : pentakillLvl === 2 ? 0.2 : 0.32;
      }
    }

    const kdaLvl = getTraitTierLevel(traits, 'kda');
    if (kdaLvl > 0 && unitTraits.includes('kda')) {
      const hpBonus = [0, 140, 240, 360, 520, 720, 950, 1600][kdaLvl] || 240;
      const pct = [0, 0.14, 0.24, 0.35, 0.5, 0.7, 0.95, 1.8][kdaLvl] || 0.24;
      maxHp += hpBonus;
      ad = Math.round(ad * (1 + pct));
      ap += Math.round(pct * 100);
    }

    const heartsteelLvl = getTraitTierLevel(traits, 'heartsteel');
    if (heartsteelLvl > 0 && unitTraits.includes('heartsteel')) {
      maxHp += [0, 80, 220, 420, 750, 1200][heartsteelLvl] || 220;
    }

    const rockLvl = getTraitTierLevel(traits, 'rock');
    if (rockLvl > 0 && unitTraits.includes('rock')) {
      maxHp += [0, 240, 420, 650, 1200][rockLvl] || 240;
    }

    const edmLvl = getTraitTierLevel(traits, 'edm');
    if (edmLvl > 0 && unitTraits.includes('edm')) {
      ap += 8 * effLevel;
    }

    const trueDmgLvl = getTraitTierLevel(traits, 'truedamage');
    if (trueDmgLvl > 0 && unitTraits.includes('truedamage') && trueDmgLvl >= 2) {
      attackSpeed *= 1.35;
    }

    const gufengLvl = getTraitTierLevel(traits, 'gufeng');
    if (gufengLvl > 0 && unitTraits.includes('gufeng')) {
      const hpPer = [0, 45, 85, 140][gufengLvl] || 45;
      const stPer = [0, 4, 7, 12][gufengLvl] || 4;
      maxHp += hpPer * effLevel;
      ad += stPer * effLevel;
      armor += stPer * effLevel;
      mr += stPer * effLevel;
    }

    const hyperpopLvl = getTraitTierLevel(traits, 'hyperpop');
    if (hyperpopLvl > 0 && unitTraits.includes('hyperpop')) {
      attackSpeed *= [1, 1.18, 1.32, 1.52, 1.85][hyperpopLvl] || 1.18;
    }

    const beachLvl = getTraitTierLevel(traits, 'beachpop');
    if (beachLvl > 0 && unitTraits.includes('beachpop')) {
      attackSpeed *= [1, 1.18, 1.38, 1.7][beachLvl] || 1.18;
    }

    const illbeatsLvl = getTraitTierLevel(traits, 'illbeats');
    if (illbeatsLvl > 0) {
      maxHp += [0, 120, 240, 420][illbeatsLvl] || 120;
      dmgAmp += [0, 0.12, 0.24, 0.4][illbeatsLvl] || 0.12;
      attackSpeed *= [1, 1.12, 1.24, 1.4][illbeatsLvl] || 1.12;
    }

    const classicalLvl = getTraitTierLevel(traits, 'classical');
    if (classicalLvl > 0) {
      dmgAmp += [0, 0.14, 0.32, 0.62][classicalLvl] || 0.14;
    }

    const ionicLvl = getTraitTierLevel(traits, 'ionicspark');
    if (ionicLvl > 0 && unitTraits.includes('ionicspark')) {
      maxHp += [0, 200, 420, 750, 1200][ionicLvl] || 200;
    }

    const rnbLvl = getTraitTierLevel(traits, 'rnb');
    if (rnbLvl > 0 && unitTraits.includes('rnb')) {
      shield += rnbLvl === 1 ? 220 : 500;
    }

    const jazzLvl = getTraitTierLevel(traits, 'jazz');
    if (jazzLvl > 0) {
      maxHp += ([0, 45, 90, 160][jazzLvl] || 45) * activeNonSoloCount;
      dmgAmp += ([0, 0.035, 0.07, 0.12][jazzLvl] || 0.035) * activeNonSoloCount;
    }

    // Classes
    const bodyguardLvl = getTraitTierLevel(traits, 'bodyguard');
    if (bodyguardLvl > 0) {
      const base = [0, 22, 50, 95][bodyguardLvl] || 22;
      const extra = unitTraits.includes('bodyguard') ? ([0, 23, 50, 95][bodyguardLvl] || 23) : 0;
      armor += base + extra;
      mr += base + extra;
      if (unitTraits.includes('bodyguard')) {
        shield += [0, 240, 560, 1100][bodyguardLvl] || 240;
      }
    }

    const juggernautLvl = getTraitTierLevel(traits, 'juggernaut');
    if (juggernautLvl > 0) {
      maxHp += [0, 120, 260, 460][juggernautLvl] || 120;
      if (unitTraits.includes('juggernaut')) {
        maxHp += [0, 200, 490, 890][juggernautLvl] || 200;
        dmgReduction += [0, 0.12, 0.24, 0.36][juggernautLvl] || 0.12;
      }
    }

    const frontmanLvl = getTraitTierLevel(traits, 'frontman');
    if (frontmanLvl > 0 && unitTraits.includes('frontman')) {
      maxHp += [0, 240, 560, 1100][frontmanLvl] || 240;
      armor += [0, 15, 35, 70][frontmanLvl] || 15;
      mr += [0, 15, 35, 70][frontmanLvl] || 15;
    }

    const choreoLvl = getTraitTierLevel(traits, 'choreographer');
    if (choreoLvl > 0 && unitTraits.includes('choreographer')) {
      attackSpeed *= [1, 1.18, 1.32, 1.52, 1.85][choreoLvl] || 1.18;
    }

    const hitmakerLvl = getTraitTierLevel(traits, 'hitmaker');
    if (hitmakerLvl > 0 && unitTraits.includes('hitmaker')) {
      ad = Math.round(ad * (hitmakerLvl === 1 ? 1.22 : 1.52));
      critChance += hitmakerLvl === 1 ? 0.15 : 0.35;
    }

    const managerLvl = getTraitTierLevel(traits, 'manager');
    if (managerLvl > 0) {
      dmgAmp += [0, 0.12, 0.25, 0.45][managerLvl] || 0.12;
    }

    const renegadeLvl = getTraitTierLevel(traits, 'renegade');
    if (renegadeLvl > 0 && unitTraits.includes('renegade')) {
      dmgAmp += [0, 0.18, 0.32, 0.5, 0.8][renegadeLvl] || 0.18;
    }

    const swiftLvl = getTraitTierLevel(traits, 'swiftstriker');
    if (swiftLvl > 0 && unitTraits.includes('swiftstriker')) {
      attackSpeed *= [1, 1.25, 1.45, 1.7, 2.1][swiftLvl] || 1.25;
    }

    const slayerLvl = getTraitTierLevel(traits, 'slayer');
    if (slayerLvl > 0 && unitTraits.includes('slayer')) {
      spellCrit = true;
      omnivamp += [0, 0.15, 0.28, 0.45][slayerLvl] || 0.15;
      critChance += [0, 0.2, 0.35, 0.55][slayerLvl] || 0.2;
      if (slayerLvl >= 2) critMult += slayerLvl === 2 ? 0.4 : 0.85;
    }

    const arcanistLvl = getTraitTierLevel(traits, 'arcanist');
    if (arcanistLvl > 0) {
      ap += [0, 20, 48, 95][arcanistLvl] || 20;
      if (unitTraits.includes('arcanist')) ap += [0, 15, 38, 75][arcanistLvl] || 15;
    }

    // Solo Artist & Set 19 Bonus Traits!
    if (unitTraits.includes('eightbit')) ad = Math.round(ad * 1.25);
    if (getTraitTierLevel(traits, 'composer') > 0) ap += unitTraits.includes('composer') ? 40 : 20;
    if (getTraitTierLevel(traits, 'disco') > 0) attackSpeed *= 1.15;
    if (unitTraits.includes('freestyle')) dmgAmp += 0.3;
    if (unitTraits.includes('goth')) ad += 20;
    if (unitTraits.includes('mariachi')) { omnivamp += 0.25; attackSpeed *= 1.3; }
    if (unitTraits.includes('melodicheart')) dmgReduction += 0.25;
    if (unitTraits.includes('boyband')) { maxHp = Math.round(maxHp * 1.35); dmgAmp += 0.28; }
    if (getTraitTierLevel(traits, 'recordmogul') > 0) { maxHp += 200; dmgAmp += 0.15; }
    if (unitTraits.includes('tango')) attackSpeed *= 1.3;
    if (unitTraits.includes('risingstar')) ap += 25;
    if (unitTraits.includes('superstar')) { ap += 55; dmgAmp += 0.25; }
    if (getTraitTierLevel(traits, 'mysticalinstrument') > 0) { maxHp += 150; dmgAmp += 0.15; }

    // Goth (Zeri): apply permanent AD stolen from previous rounds!
    if (champId === 'zeri' && team === 'player' && this.playerSpecial?.zeriGothBonusAd) {
      ad += this.playerSpecial.zeriGothBonusAd;
    }

    // Heartsteel Bias (Thần Tượng): selected Heartsteel units at HS 3 (1 Bias) / HS 5+ (2 Biases) gain massive buff!
    if (team === 'player' && this.playerSpecial?.heartsteelBiases.includes(champId)) {
      const hsLvl = getTraitTierLevel(traits, 'heartsteel');
      if (hsLvl >= 2) {
        const biasScale = hsLvl >= 4 ? 1.55 : 1.32;
        maxHp = Math.round(maxHp * biasScale);
        dmgAmp += hsLvl >= 4 ? 0.5 : 0.3;
        ap += hsLvl >= 4 ? 45 : 25;
      }
    }

    // Illbeats Decibel Mixer (2/3/4): player-allocated Atk vs Def Decibels (50% shared to non-Illbeats!)
    const illLvl = getTraitTierLevel(traits, 'illbeats');
    if (illLvl > 0) {
      const maxDec = illLvl === 1 ? 4 : illLvl === 2 ? 7 : 10;
      const atkDec =
        team === 'player' && this.playerSpecial
          ? Math.max(0, Math.min(maxDec, this.playerSpecial.illbeatsAtkDecibels))
          : Math.floor(maxDec / 2);
      const defDec = maxDec - atkDec;
      const share = unitTraits.includes('illbeats') ? 1 : 0.5;
      ad = Math.round(ad * (1 + atkDec * 0.06 * share));
      ap += Math.round(atkDec * 8 * share);
      maxHp += Math.round(defDec * 75 * share);
      armor += Math.round(defDec * 6 * share);
      mr += Math.round(defDec * 6 * share);
    }

    // Country (Alistar): requires +250 bonus HP to gain +25% Damage Reduction!
    if (champId === 'alistar') {
      const baseExpectedHp = Math.round(def.maxHp * hpMult);
      if (maxHp - baseExpectedHp >= 250) {
        dmgReduction += 0.25;
      }
    }

    // SONA 7-COST PRODUCER: converts bonus AD and AS into Ability Power!
    if (champId === 'sona') {
      const convertedAp = Math.round(ad * 0.8 + attackSpeed * 45);
      ap += convertedAp;
      noBasicAttack = true;
    }

    // === PATCH 19.1 AUGMENTS (HERO + PRISMATIC TOUR + COMBAT) ===
    const teamAugs = team === 'player' ? this.playerAugments : this.enemyAugments;
    if (teamAugs.size > 0) {
      // Hero Augments!
      if (teamAugs.has('hero_bite_marks') && champId === 'elise') {
        ap += 65;
        spellCrit = true;
        dmgAmp += 0.45;
      }
      if (teamAugs.has('hero_hes_electric') && champId === 'kennen') {
        ap += 55;
        dmgAmp += 0.4;
      }
      if (teamAugs.has('hero_dancin_lillia') && champId === 'lillia') {
        omnivamp += 0.25;
        ap += 50;
      }
      if (teamAugs.has('hero_axe_crescendo') && champId === 'olaf') {
        range += 3;
        attackSpeed *= 1.45;
        ad += 25;
      }
      if (teamAugs.has('hero_punch_line') && champId === 'sett') {
        ad += 35;
        dmgAmp += 0.4;
      }
      if (teamAugs.has('hero_tibbers_stage') && (champId === 'annie' || champId === 'tibbers')) {
        maxHp += 350;
        ap += 40;
      }
      if (teamAugs.has('hero_lifeguard') && champId === 'renekton') {
        ad += 45;
        maxHp += 300;
      }
      // Prismatic Tour & Standard Combat Augments
      if (teamAugs.has('pt_kda') && def.traits.includes('kda')) {
        maxHp = Math.round(maxHp * 1.25);
        ad += 30;
        ap += 30;
      }
      if (teamAugs.has('focused_fire')) {
        ad = Math.round(ad * 1.15);
        attackSpeed *= 1.1;
      }
      if (teamAugs.has('stand_united')) {
        ad += 4 * activeNonSoloCount;
        ap += 4 * activeNonSoloCount;
      }
      if (teamAugs.has('battle_of_the_bands') && activeBandCount >= 2) {
        ad = Math.round(ad * 1.22);
        ap += 25;
      }
      if (teamAugs.has('jeweled_lotus')) {
        spellCrit = true;
        critChance += 0.2;
      }
      if (teamAugs.has('tons_of_stats')) {
        maxHp += 120;
        ad += 12;
        ap += 15;
        attackSpeed *= 1.12;
        armor += 12;
        mr += 12;
      }
      if (teamAugs.has('plot_armor')) {
        armor += 25;
        mr += 25;
      }
      if (teamAugs.has('celestial_blessing_1')) omnivamp += 0.12;
      if (teamAugs.has('celestial_blessing_3')) {
        omnivamp += 0.25;
        maxHp += 240;
      }
      if (teamAugs.has('giant_and_mighty')) {
        maxHp += 350;
        dmgAmp += 0.18;
      }
      if (teamAugs.has('soul_awakening')) {
        ad += 28;
        ap += 35;
        attackSpeed *= 1.25;
        spellCrit = true;
      }
    }

    const pos = hexToPixel(col, row, this.layout);
    const clampedStartAS = Math.min(5.0, attackSpeed);
    return {
      uid,
      champId,
      name: def.name,
      team,
      stars,
      items: effectiveItems,
      traits: unitTraits,
      isMonster: def.isMonster,
      ccImmune,
      noBasicAttack,
      col,
      row,
      x: pos.x,
      y: pos.y,
      targetX: pos.x,
      targetY: pos.y,
      facing: team === 'player' ? 1 : -1,
      maxHp,
      hp: maxHp,
      shield,
      ad,
      ap,
      armor,
      mr,
      attackSpeed: clampedStartAS,
      range,
      maxMana,
      mana: Math.min(maxMana, mana),
      critChance: Math.min(1, critChance),
      critMult,
      omnivamp,
      spellCrit,
      dmgAmp,
      dmgReduction: Math.min(0.65, dmgReduction),
      alive: true,
      attackCooldown: 0.25 + this.rng() * 0.25,
      moveCooldown: 0,
      stunTimer: 0,
      attackAnimTimer: 0,
      castAnimTimer: 0,
      hitFlashTimer: 0,
      guinsooStacks: 0,
      guinsooTimer: 0,
      krakenStacks: 0,
      titanStacks: 0,
      archangelTimer: 0,
      sunfireTimer: 0,
      warmogTimer: 0,
      dragonClawTimer: 0,
      adaptiveTimer: 0,
      qssTimer: 0,
      nashorTimer: 0,
      nashorActive: false,
      crownguardTriggered: false,
      edgeOfNightUsed: false,
      sterakUsed: false,
      brambleCooldown: 0,
      shredArmorTimer: 0,
      shredMrTimer: 0,
      baseAttackSpeed: clampedStartAS,
      baseArmor: armor,
      baseMr: mr,
      gargoyleBonus: 0,
      burnTimer: 0,
      killStacks: 0,
      castCount: 0,
      leaped: false,
      btShieldUsed: false,
      frozenShieldUsed: false,
      kdaEncoreDone: false,
      periodicTimer: 0,
      hitCounter: 0,
      ascended: false,
      secondWindDone: false,
      targetUid: null,
    };
  }

  private findOpenHexNear(col: number, row: number, preferredRows: number[]): { col: number; row: number } | null {
    const occupied = new Set(this.units.filter((u) => u.alive).map((u) => `${u.col},${u.row}`));
    for (let dist = 0; dist <= 5; dist++) {
      for (const r of preferredRows) {
        for (let c = 0; c < 7; c++) {
          if (Math.abs(c - col) + Math.abs(r - row) === dist && !occupied.has(`${c},${r}`)) {
            return { col: c, row: r };
          }
        }
      }
    }
    return null;
  }

  private applyStartOfCombatSpecialMechanics() {
    for (const team of ['player', 'enemy'] as const) {
      const teamUnits = this.units.filter((u) => u.team === team && u.alive);
      const traits = team === 'player' ? this.playerTraits : this.enemyTraits;

      // 1. HEARTSTEEL MEMBER-SPECIFIC TEAM CONTRIBUTIONS (+120% amp at Heartsteel 7!)
      const hsLvl = getTraitTierLevel(traits, 'heartsteel');
      if (hsLvl > 0) {
        const mult = hsLvl >= 4 ? 2.2 : 1; // 7-piece amplifies all member bonuses by +120%!
        const has = (id: string) => teamUnits.some((u) => u.champId === id);
        for (const u of teamUnits) {
          if (has('sett')) { u.maxHp += Math.round(180 * mult); u.hp = u.maxHp; }
          if (has('kayn')) u.ad = Math.round(u.ad * (1 + 0.14 * mult));
          if (has('ezreal')) { u.ad = Math.round(u.ad * (1 + 0.1 * mult)); u.attackSpeed *= 1 + 0.12 * mult; }
          if (has('ksante')) { u.armor += Math.round(20 * mult); u.mr += Math.round(20 * mult); }
          if (has('yone')) u.omnivamp += 0.12 * mult;
          if (has('alune')) u.ap += Math.round(24 * mult);
          if (has('aphelios')) { u.critChance = Math.min(1, u.critChance + 0.18 * mult); u.attackSpeed *= 1 + 0.12 * mult; }
        }
      }

      // 2. EMO (AMUMU): Isolated (zero adjacent ally hexes) -> +55 Armor & +55 Magic Resist!
      for (const amumu of teamUnits.filter((u) => u.champId === 'amumu')) {
        const hasAdjacentAlly = teamUnits.some(
          (other) => other.uid !== amumu.uid && hexDistance(amumu, other) === 1
        );
        if (!hasAdjacentAlly) {
          amumu.armor += 55;
          amumu.mr += 55;
          this.spawnFloatText(amumu.x, amumu.y - 34, 'EMO CÔ LẬP +55⚡', '#818cf8', 0.8);
        }
      }

      // 3. TANGO (TWISTED FATE): Auto-link nearest ally as Tango Dance Partner (+35% AS + Burn!)
      for (const tf of teamUnits.filter((u) => u.champId === 'twisted_fate')) {
        const partner = teamUnits
          .filter((other) => other.uid !== tf.uid)
          .sort((a, b) => hexDistance(tf, a) - hexDistance(tf, b))[0];
        this.tangoPartnerUids.add(tf.uid);
        if (partner) {
          this.tangoPartnerUids.add(partner.uid);
          partner.attackSpeed *= 1.35;
          this.spawnEffect('beam', tf.x, tf.y, 4, '#ef4444', 0.65, partner.x, partner.y);
          this.spawnFloatText(partner.x, partner.y - 32, '🌹 BẠN NHẢY TANGO', '#fb7185', 0.8);
        }
      }

      // 4. BOY BAND (RAKAN): Summon Rakan Clone scaling with Rakan's stars & copying ALL Completed Items!
      for (const rakan of teamUnits.filter((u) => u.champId === 'rakan')) {
        const spot = this.findOpenHexNear(
          rakan.col,
          rakan.row,
          team === 'player' ? [4, 5, 6, 7] : [3, 2, 1, 0]
        );
        if (spot) {
          const completedOnly = rakan.items.filter((it) => !ITEMS[it]?.isComponent && !ITEMS[it]?.isConsumable);
          const clone = this.buildCombatUnit(
            nextId(`${team}_rakan_clone`),
            'rakan_clone',
            rakan.stars,
            completedOnly,
            spot.col,
            spot.row,
            team,
            traits
          );
          clone.isMonster = false;
          this.units.push(clone);
          this.initDamageRecord(clone);
          this.spawnEffect('starup', clone.x, clone.y, 34, '#f472b6', 0.55);
          this.spawnFloatText(clone.x, clone.y - 32, 'BẢN SAO BOY BAND!', '#f472b6', 0.85);
        }
      }

      // 5. ROCK (3/4/5/7): Summon Infernal Idol (Thần Tượng Hỏa Ngục) scaling with Rock total stars!
      const rockLvl = getTraitTierLevel(traits, 'rock');
      if (rockLvl > 0) {
        const rockStars = teamUnits
          .filter((u) => u.traits.includes('rock'))
          .reduce((sum, u) => sum + u.stars, 0);
        const idolStar: 1 | 2 | 3 = rockStars >= 11 ? 3 : rockStars >= 6 ? 2 : 1;
        const spot = this.findOpenHexNear(
          3,
          team === 'player' ? 4 : 3,
          team === 'player' ? [4, 5, 6, 7] : [3, 2, 1, 0]
        );
        if (spot) {
          const idol = this.buildCombatUnit(
            nextId(`${team}_rock_idol`),
            'rock_idol',
            idolStar,
            [],
            spot.col,
            spot.row,
            team,
            traits
          );
          idol.isMonster = false;
          idol.maxHp = Math.round(idol.maxHp * (1 + rockStars * 0.08 + (rockLvl - 1) * 0.25));
          idol.hp = idol.maxHp;
          idol.ad = Math.round(idol.ad * (1 + rockLvl * 0.18));
          this.units.push(idol);
          this.initDamageRecord(idol);
          this.spawnEffect('explosion', idol.x, idol.y, 44, '#f97316', 0.6);
          this.spawnFloatText(idol.x, idol.y - 34, `🤘 THẦN TƯỢNG HỎA NGỤC (${rockStars}★)`, '#fb923c', 0.88);
        }
      }
    }
  }

  private performSlayerLeaps() {
    const occupied = new Set(this.units.map((u) => `${u.col},${u.row}`));
    for (const u of this.units) {
      const isMurkWolf = u.champId === 'pve_wolf';
      if (!isMurkWolf && !u.traits.includes('slayer')) continue;
      // Only agile assassins/slayers + 3-7 Murk Wolves leap to backline!
      if (
        !isMurkWolf &&
        !['katarina', 'akali_kda', 'akali_td', 'kayn', 'viego', 'yone', 'briar', 'locke', 'rakan'].includes(
          u.champId
        ) &&
        !(u.champId === 'elise' && this.playerAugments.has('hero_bite_marks')) &&
        !(u.champId === 'kennen' && this.playerAugments.has('hero_hes_electric'))
      ) {
        continue;
      }
      const candidateRows = u.team === 'player' ? [0, 1] : [7, 6];
      let bestCol = u.col;
      let bestRow = candidateRows[0];
      let found = false;
      for (const targetRow of candidateRows) {
        for (let d = 0; d < 7; d++) {
          for (const c of [u.col + d, u.col - d]) {
            if (c >= 0 && c < 7 && !occupied.has(`${c},${targetRow}`)) {
              bestCol = c;
              bestRow = targetRow;
              found = true;
              break;
            }
          }
          if (found) break;
        }
        if (found) break;
      }
      if (found) {
        occupied.delete(`${u.col},${u.row}`);
        u.col = bestCol;
        u.row = bestRow;
        occupied.add(`${u.col},${u.row}`);
        const pos = hexToPixel(u.col, u.row, this.layout);
        u.targetX = pos.x;
        u.targetY = pos.y;
        u.leaped = true;
        this.spawnEffect('shadow_cross', pos.x, pos.y, 28, isMurkWolf ? '#a855f7' : '#fb7185', 0.42);
        if (isMurkWolf) {
          this.spawnFloatText(pos.x, pos.y - 30, '🐺 TÀNG HÌNH!', '#c084fc', 0.8);
        }
      }
    }
  }

  public step(rawDt: number) {
    if (this.finished) {
      this.updateVFX(rawDt);
      return;
    }

    // Authentic TFT Combat Pacing:
    // - 0s..30s: smooth, readable combat pace (0.64x action speed)
    // - 30s..40s: 10-SECOND OVERTIME (⚡ HIỆP PHỤ — 2.35x speed surge if units still stand on both sides!)
    this.elapsed += rawDt;
    if (!this.isOvertime && this.elapsed >= 30) {
      this.isOvertime = true;
      for (const u of this.units) {
        if (u.alive) {
          this.spawnEffect('starup', u.x, u.y, 34, '#f97316', 0.6);
        }
      }
    }

    const paceMult = this.isOvertime ? 2.35 : 0.64;
    const dt = rawDt * paceMult;
    this.redemptionTimer += dt;
    this.beachBreezeTimer += rawDt;

    // Windblessed (Janna): at t >= 0.2s, launch straight-line Howling Gale Tornado knocking up enemies 1.8s!
    if (!this.jannaGaleFired && this.elapsed >= 0.2) {
      this.jannaGaleFired = true;
      for (const janna of this.units.filter((u) => u.alive && u.champId === 'janna')) {
        const dirY = janna.team === 'player' ? -240 : 240;
        this.spawnEffect('tornado', janna.x, janna.y, 38, '#67e8f9', 0.75, janna.x, janna.y + dirY);
        for (const e of this.getEnemiesOf(janna)) {
          if (Math.abs(e.col - janna.col) <= 1 && !e.ccImmune) {
            e.stunTimer = Math.max(e.stunTimer, 1.8);
            this.spawnFloatText(e.x, e.y - 30, '🌪️ HẤT TUNG!', '#67e8f9', 0.85);
          }
        }
      }
    }

    // Beach Pop 7: Every 10 seconds an Ocean Breeze sweeps the board healing +260 HP & +30 Mana!
    if (this.beachBreezeTimer >= 10) {
      this.beachBreezeTimer = 0;
      for (const team of ['player', 'enemy'] as const) {
        const traits = team === 'player' ? this.playerTraits : this.enemyTraits;
        if (getTraitTierLevel(traits, 'beachpop') >= 3) {
          for (const ally of this.units.filter((u) => u.alive && u.team === team)) {
            this.healUnit(ally, ally, 260);
            ally.mana = Math.min(ally.maxMana, ally.mana + 30);
            this.spawnEffect('heal', ally.x, ally.y, 34, '#22d3ee', 0.55);
          }
        }
      }
    }

    const occupied = new Set<string>();
    for (const u of this.units) {
      if (u.alive) occupied.add(`${u.col},${u.row}`);
    }

    if (this.redemptionTimer >= 5) {
      this.redemptionTimer = 0;
      for (const u of this.units) {
        if (!u.alive || !u.items.includes('redemption')) continue;
        for (const ally of this.units) {
          if (ally.alive && ally.team === u.team && hexDistance(u, ally) <= 2) {
            const healAmt = Math.round((ally.maxHp - ally.hp) * 0.16);
            if (healAmt > 0) this.healUnit(u, ally, healAmt);
          }
        }
        this.spawnEffect('heal', u.x, u.y, 58, '#4ade80', 0.5);
      }
    }

    for (const u of this.units) {
      if (!u.alive) continue;

      u.x += (u.targetX - u.x) * Math.min(1, dt * 11);
      u.y += (u.targetY - u.y) * Math.min(1, dt * 11);

      u.attackAnimTimer = Math.max(0, u.attackAnimTimer - dt);
      u.castAnimTimer = Math.max(0, u.castAnimTimer - dt);
      u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
      u.moveCooldown = Math.max(0, u.moveCooldown - dt);

      const traits = u.team === 'player' ? this.playerTraits : this.enemyTraits;

      // EDM passive mana surge
      const edmLvl = getTraitTierLevel(traits, 'edm');
      if (edmLvl > 0 && u.traits.includes('edm')) {
        u.mana = Math.min(u.maxMana, u.mana + 9 * dt);
      }

      // Beach Pop passive HP & Mana regen
      const beachLvl = getTraitTierLevel(traits, 'beachpop');
      if (beachLvl > 0 && u.traits.includes('beachpop')) {
        u.hp = Math.min(u.maxHp, u.hp + (beachLvl === 1 ? 45 : 105) * dt);
        u.mana = Math.min(u.maxMana, u.mana + (beachLvl === 1 ? 4 : 9) * dt);
      }

      // Prodigy & R&B & Sona passive mana regen
      const prodigyLvl = getTraitTierLevel(traits, 'prodigy');
      if (prodigyLvl > 0) {
        const baseM = [0, 3, 5, 8, 14][prodigyLvl] || 3;
        u.mana = Math.min(u.maxMana, u.mana + (u.traits.includes('prodigy') ? baseM * 2 : baseM) * dt);
      }
      if (u.noBasicAttack) {
        // Sona doesn't basic attack, charges mana rhythmically!
        u.mana = Math.min(u.maxMana, u.mana + 18 * dt);
      }
      const rnbLvl = getTraitTierLevel(traits, 'rnb');
      if (rnbLvl > 0 && u.traits.includes('rnb')) {
        u.mana = Math.min(u.maxMana, u.mana + (rnbLvl === 1 ? 5 : 12) * dt);
      }

      // Disco team heal over time
      if (getTraitTierLevel(traits, 'disco') > 0) {
        u.hp = Math.min(u.maxHp, u.hp + 35 * dt);
      }

      // Classical captivate tracking for Thresh unlock
      if (u.team === 'player' && getTraitTierLevel(this.playerTraits, 'classical') > 0) {
        this.classicalCaptivateSec += dt;
      }

      // Ionic Spark 4s fan cheer lightning burst!
      const ionicLvl = getTraitTierLevel(traits, 'ionicspark');
      if (ionicLvl > 0 && u.traits.includes('ionicspark')) {
        u.periodicTimer += dt;
        const interval = ionicLvl >= 3 ? 3 : 4;
        if (u.periodicTimer >= interval) {
          u.periodicTimer = 0;
          if (u.team === 'player') this.ionicCheers += 15;
          const near = this.findNearestEnemy(u, 3);
          if (near) {
            const zDmg = [0, 110, 220, 420, 900][ionicLvl] || 110;
            this.dealDamage(u, near, zDmg * (u.ap / 100), 'magic', false);
            this.spawnEffect('lightning_slam', near.x, near.y, 44, '#c084fc', 0.4);
          }
        }
      }

      // K/DA 8-second Encore power spike!
      const kdaLvl = getTraitTierLevel(traits, 'kda');
      if (kdaLvl > 0 && u.traits.includes('kda') && !u.kdaEncoreDone && this.elapsed >= 8) {
        u.kdaEncoreDone = true;
        u.ad = Math.round(u.ad * 1.18);
        u.ap += kdaLvl === 1 ? 20 : 40;
        u.shield += kdaLvl === 1 ? 160 : 340;
        this.spawnEffect('music_wave', u.x, u.y, 38, '#e879f9', 0.5);
        this.spawnFloatText(u.x, u.y - 30, 'K/DA ENCORE!', '#f0abfc', 0.85);
      }

      // === AUTHENTIC TFT TIME-BASED & AURA ITEM PASSIVES (UPDATED LIVE IN COMBAT!) ===
      // 1. Cuồng Đao Guinsoo: +7% stacking Attack Speed EVERY 1 SECOND (multiplies per Guinsoo equipped!)
      const guinsooCount = u.items.filter((it) => it === 'guinsoo').length;
      if (guinsooCount > 0) {
        u.guinsooTimer += rawDt;
        if (u.guinsooTimer >= 1.0) {
          u.guinsooTimer -= 1.0;
          u.guinsooStacks += guinsooCount;
          const asGain = u.baseAttackSpeed * 0.07 * guinsooCount;
          u.attackSpeed = Math.min(5.0, u.attackSpeed + asGain);
          if (u.guinsooStacks % 3 === 0) {
            this.spawnFloatText(u.x, u.y - 28, `🔥 +${u.guinsooStacks * 7}% AS`, '#fb923c', 0.72);
          }
        }
      }

      // 2. Quyền Trượng Thiên Thần (Archangel's Staff): +20 AP every 4 seconds (per copy!)
      const archCount = u.items.filter((it) => it === 'archangel').length;
      if (archCount > 0) {
        u.archangelTimer += rawDt;
        if (u.archangelTimer >= 4.0) {
          u.archangelTimer -= 4.0;
          const apGain = 20 * archCount;
          u.ap += apGain;
          this.spawnFloatText(u.x, u.y - 26, `+${apGain} SMPT`, '#60a5fa', 0.8);
        }
      }

      // 3. Giáp Máu Warmog: Heal 2.5% Max HP every 1 second!
      const warmogCount = u.items.filter((it) => it === 'warmog').length;
      if (warmogCount > 0) {
        u.warmogTimer += rawDt;
        if (u.warmogTimer >= 1.0) {
          u.warmogTimer -= 1.0;
          const regen = Math.round(u.maxHp * 0.025 * warmogCount);
          if (regen > 0 && u.hp < u.maxHp) this.healUnit(u, u, regen);
        }
      }

      // 4. Vuốt Rồng (Dragon's Claw): Heal 3% Max HP every 2 seconds!
      const dclawCount = u.items.filter((it) => it === 'dragons_claw').length;
      if (dclawCount > 0) {
        u.dragonClawTimer += rawDt;
        if (u.dragonClawTimer >= 2.0) {
          u.dragonClawTimer -= 2.0;
          const regen = Math.round(u.maxHp * 0.03 * dclawCount);
          if (regen > 0 && u.hp < u.maxHp) this.healUnit(u, u, regen);
        }
      }

      // 5. Mũ Thích Nghi (Adaptive Helm): Backline grants +10 Mana every 3 seconds!
      const adaptCount = u.items.filter((it) => it === 'adaptive_helm').length;
      if (adaptCount > 0) {
        const isBackline = u.team === 'player' ? u.row >= 6 : u.row <= 1;
        if (isBackline) {
          u.adaptiveTimer += rawDt;
          if (u.adaptiveTimer >= 3.0) {
            u.adaptiveTimer -= 3.0;
            u.mana = Math.min(u.maxMana, u.mana + 10 * adaptCount);
          }
        }
      }

      // 6. Áo Choàng Thủy Ngân (Quicksilver): +4% AS every 2 seconds & CC immunity for first 15s!
      const qssCount = u.items.filter((it) => it === 'quicksilver').length;
      if (qssCount > 0) {
        if (this.elapsed > 15 && u.champId !== 'baron_nashor' && u.titanStacks < 25) {
          u.ccImmune = false;
        }
        u.qssTimer += rawDt;
        if (u.qssTimer >= 2.0) {
          u.qssTimer -= 2.0;
          u.attackSpeed = Math.min(5.0, u.attackSpeed + u.baseAttackSpeed * 0.04 * qssCount);
        }
      }

      // 7. Nanh Nashor (Nashor's Tooth) active 5s AS burst expiry
      if (u.nashorActive) {
        u.nashorTimer -= rawDt;
        if (u.nashorTimer <= 0) {
          u.nashorActive = false;
          const nashorCount = u.items.filter((it) => it === 'rapid_firecannon').length;
          u.attackSpeed = Math.max(0.4, u.attackSpeed - u.baseAttackSpeed * 0.45 * nashorCount);
        }
      }

      // 8. Vương Miện Hoàng Gia (Crownguard): +35 AP when shield breaks or after 8s!
      const crownCount = u.items.filter((it) => it === 'crownguard').length;
      if (crownCount > 0 && !u.crownguardTriggered && (u.shield <= 0 || this.elapsed >= 8)) {
        u.crownguardTriggered = true;
        const apGain = 35 * crownCount;
        u.ap += apGain;
        this.spawnFloatText(u.x, u.y - 30, `👑 +${apGain} SMPT`, '#facc15', 0.85);
      }

      // 9. Thú Tượng Thạch Giáp (Gargoyle Stoneplate): +12 Armor & +12 MR per enemy targeting holder!
      const gargCount = u.items.filter((it) => it === 'gargoyle').length;
      if (gargCount > 0) {
        const attackers = this.units.filter(
          (e) => e.alive && e.team !== u.team && e.targetUid === u.uid
        ).length;
        const desiredBonus = attackers * 12 * gargCount;
        if (desiredBonus !== u.gargoyleBonus) {
          const delta = desiredBonus - u.gargoyleBonus;
          u.gargoyleBonus = desiredBonus;
          u.armor = Math.max(0, u.armor + delta);
          u.mr = Math.max(0, u.mr + delta);
        }
      }

      // 10. Evenshroud (-30% Armor aura) & Ionic Spark (-30% MR aura) & Shred timers
      if (u.shredArmorTimer > 0) u.shredArmorTimer = Math.max(0, u.shredArmorTimer - rawDt);
      if (u.shredMrTimer > 0) u.shredMrTimer = Math.max(0, u.shredMrTimer - rawDt);
      if (u.brambleCooldown > 0) u.brambleCooldown = Math.max(0, u.brambleCooldown - rawDt);

      if (u.items.includes('evenshroud')) {
        for (const e of this.getEnemiesOf(u)) {
          if (hexDistance(u, e) <= 2) e.shredArmorTimer = Math.max(e.shredArmorTimer, 0.5);
        }
      }
      if (u.items.includes('ionic_spark_item')) {
        for (const e of this.getEnemiesOf(u)) {
          if (hexDistance(u, e) <= 2) e.shredMrTimer = Math.max(e.shredMrTimer, 0.5);
        }
      }

      // 11. Sunfire Cape burn
      if (u.items.includes('sunfire_cape')) {
        u.sunfireTimer += rawDt;
        if (u.sunfireTimer >= 2) {
          u.sunfireTimer = 0;
          const nearby = this.findNearestEnemy(u, 2);
          if (nearby) {
            const burn = Math.round(nearby.maxHp * 0.055);
            this.dealDamage(u, nearby, burn, 'true', false);
            this.spawnEffect('flame_cone', nearby.x, nearby.y, 20, '#f97316', 0.3);
          }
        }
      }

      // Morello burn DoT
      if (u.burnTimer > 0) {
        u.burnTimer = Math.max(0, u.burnTimer - dt);
        if (this.rng() < dt * 2.5) {
          const tick = Math.max(12, Math.round(u.maxHp * 0.015));
          u.hp = Math.max(1, u.hp - tick);
          this.spawnFloatText(u.x, u.y - 18, `-${tick}`, '#fb923c', 0.72);
        }
      }

      // Timed Augments
      const teamAugs = u.team === 'player' ? this.playerAugments : this.enemyAugments;
      if (teamAugs.has('second_wind') && !u.secondWindDone && this.elapsed >= 8) {
        u.secondWindDone = true;
        const missing = u.maxHp - u.hp;
        if (missing > 0) {
          this.healUnit(u, u, Math.round(missing * 0.4));
          this.spawnEffect('heal', u.x, u.y, 26, '#4ade80', 0.45);
        }
      }
      if (teamAugs.has('ascension') && !u.ascended && this.elapsed >= 10) {
        u.ascended = true;
        this.spawnEffect('starup', u.x, u.y, 32, '#facc15', 0.55);
        this.spawnFloatText(u.x, u.y - 30, 'THĂNG HOA!', '#fde047', 0.85);
      }

      if (u.stunTimer > 0 && !u.ccImmune) {
        u.stunTimer = Math.max(0, u.stunTimer - dt);
        continue;
      }

      let target = this.getUnitByUid(u.targetUid);
      if (!target || !target.alive) {
        target = this.findNearestEnemy(u);
        u.targetUid = target ? target.uid : null;
      }
      if (!target) continue;

      u.facing = target.x >= u.x ? 1 : -1;
      const dist = hexDistance(u, target);

      const longCast = [
        'ashe', 'lux', 'ezreal', 'sona', 'ziggs', 'ahri', 'xayah', 'zoe', 'karthus',
        'lulu', 'lucian', 'kaisa', 'bard', 'jhin', 'aphelios',
      ].includes(u.champId);
      const castRange = longCast ? 9 : u.range;
      if (u.mana >= u.maxMana && (u.noBasicAttack || dist <= castRange)) {
        this.castAbility(u, target);
        continue;
      }

      if (u.noBasicAttack) continue;

      if (dist <= u.range) {
        u.attackCooldown -= dt;
        if (u.attackCooldown <= 0) {
          const effectiveAS = Math.min(5.0, Math.max(0.25, u.attackSpeed));
          u.attackCooldown = 1 / effectiveAS;
          this.performBasicAttack(u, target);
        }
      } else if (u.moveCooldown <= 0) {
        const stepHex = findNextHexStep(
          { col: u.col, row: u.row },
          { col: target.col, row: target.row },
          occupied
        );
        if (stepHex) {
          occupied.delete(`${u.col},${u.row}`);
          u.col = stepHex.col;
          u.row = stepHex.row;
          occupied.add(`${u.col},${u.row}`);
          const pos = hexToPixel(u.col, u.row, this.layout);
          u.targetX = pos.x;
          u.targetY = pos.y;
          u.moveCooldown = 0.48;
        } else {
          u.moveCooldown = 0.25;
        }
      }
    }

    this.updateVFX(dt);

    const playerAlive = this.units.some((u) => u.team === 'player' && u.alive);
    const enemyAlive = this.units.some((u) => u.team === 'enemy' && u.alive);

    if (!playerAlive && !enemyAlive) {
      this.finished = true;
      this.winner = 'draw';
    } else if (!enemyAlive) {
      this.finished = true;
      this.winner = 'player';
    } else if (!playerAlive) {
      this.finished = true;
      this.winner = 'enemy';
    } else if (this.elapsed >= 40) {
      this.finished = true;
      const pCount = this.units.filter((u) => u.team === 'player' && u.alive).length;
      const eCount = this.units.filter((u) => u.team === 'enemy' && u.alive).length;
      this.winner = pCount > eCount ? 'player' : eCount > pCount ? 'enemy' : 'draw';
    }
  }

  private performBasicAttack(attacker: CombatUnit, target: CombatUnit) {
    attacker.attackAnimTimer = 0.22;

    const shojinCount = attacker.items.filter((it) => it === 'spear_of_shojin').length;
    const manaGain = 10 + shojinCount * 6;
    attacker.mana = Math.min(attacker.maxMana, attacker.mana + manaGain);

    // Thịnh Nộ Thủy Quái (Kraken's Fury): +4% base AD per attack up to 20 stacks (+30% AS at 20!)
    const krakenCount = attacker.items.filter((it) => it === 'krakens_fury').length;
    if (krakenCount > 0 && attacker.krakenStacks < 20) {
      attacker.krakenStacks += 1;
      const baseChamp = CHAMPIONS[attacker.champId];
      const adMult = attacker.stars === 1 ? 1 : attacker.stars === 2 ? 1.65 : 2.8;
      const adGain = Math.max(2, Math.round((baseChamp?.ad || 50) * adMult * 0.04 * krakenCount));
      attacker.ad += adGain;
      if (attacker.krakenStacks === 20) {
        attacker.attackSpeed = Math.min(5.0, attacker.attackSpeed + attacker.baseAttackSpeed * 0.3 * krakenCount);
        this.spawnFloatText(attacker.x, attacker.y - 34, '🔱 THỦY QUÁI TỐI ĐA!', '#22d3ee', 0.85);
      }
    }

    // Quyền Năng Khổng Lồ (Titan's Resolve): +2% AD & +2 AP per stack up to 25 (+20 Armor/MR, +15% HP, Unstoppable!)
    const titanCount = attacker.items.filter((it) => it === 'titan_resolve').length;
    if (titanCount > 0 && attacker.titanStacks < 25) {
      attacker.titanStacks += 1;
      const baseChamp = CHAMPIONS[attacker.champId];
      const adMult = attacker.stars === 1 ? 1 : attacker.stars === 2 ? 1.65 : 2.8;
      attacker.ad += Math.max(2, Math.round((baseChamp?.ad || 50) * adMult * 0.02 * titanCount));
      attacker.ap += 2 * titanCount;
      if (attacker.titanStacks === 25) {
        attacker.armor += 20 * titanCount;
        attacker.mr += 20 * titanCount;
        const hpBonus = Math.round(attacker.maxHp * 0.15);
        attacker.maxHp += hpBonus;
        attacker.hp += hpBonus;
        attacker.ccImmune = true;
        this.spawnFloatText(attacker.x, attacker.y - 34, '🦾 QUYỀN NĂNG 25!', '#fbbf24', 0.9);
      }
    }

    const doHit = () => {
      if (!target.alive) return;
      const isCrit = this.rng() < attacker.critChance;
      let rawDmg = attacker.ad * (isCrit ? attacker.critMult : 1) * attacker.dmgAmp;
      if (attacker.ascended) rawDmg *= 1.48;
      if (attacker.items.includes('giant_slayer') && target.maxHp >= 1400) rawDmg *= 1.25;
      if (attacker.items.includes('guardbreaker') && target.shield > 0) rawDmg *= 1.25;
      if (attacker.items.includes('last_whisper')) target.shredArmorTimer = Math.max(target.shredArmorTimer, 4.0);
      if (attacker.items.includes('red_buff')) target.burnTimer = Math.max(target.burnTimer, 5.0);
      this.dealDamage(attacker, target, rawDmg, 'physical', isCrit);

      // Trickshot (Liên Xạ) ricochet bounce!
      const traits = attacker.team === 'player' ? this.playerTraits : this.enemyTraits;
      const trickLvl = getTraitTierLevel(traits, 'trickshot');
      if (trickLvl > 0 && attacker.traits.includes('trickshot')) {
        const chance = trickLvl === 1 ? 0.3 : 0.6;
        if (this.rng() < chance) {
          const bounceTarget = this.getEnemiesOf(attacker).find(
            (e) => e.uid !== target.uid && hexDistance(target, e) <= 3
          );
          if (bounceTarget) {
            const mult = trickLvl === 1 ? 0.55 : 0.75;
            this.dealDamage(attacker, bounceTarget, rawDmg * mult, 'physical', false);
            this.spawnEffect('beam', target.x, target.y - 6, 4, '#38bdf8', 0.18, bounceTarget.x, bounceTarget.y - 6);
          }
        }
      }

      attacker.hitCounter += 1;
      if (attacker.items.includes('statikk') && attacker.hitCounter % 3 === 0) {
        const chainTargets = this.getEnemiesOf(attacker)
          .sort((a, b) => hexDistance(target, a) - hexDistance(target, b))
          .slice(0, 4);
        for (const ct of chainTargets) {
          ct.shredMrTimer = Math.max(ct.shredMrTimer, 5.0);
          this.dealDamage(attacker, ct, 85 * (attacker.ap / 100), 'magic', false);
          this.spawnEffect('beam', target.x, target.y, 8, '#67e8f9', 0.22, ct.x, ct.y);
        }
      }

      if (target.alive && target.items.includes('bramble_vest') && target.brambleCooldown <= 0) {
        target.brambleCooldown = 2.0;
        for (const near of this.getEnemiesOf(target)) {
          if (hexDistance(target, near) <= 1) {
            this.dealDamage(target, near, 95, 'magic', false);
          }
        }
        this.spawnEffect('ring', target.x, target.y, 38, '#cbd5e1', 0.3);
      }
    };

    if (attacker.range <= 1) {
      doHit();
    } else {
      const style: Projectile['style'] =
        attacker.champId === 'vayne' || attacker.champId === 'ashe'
          ? 'arrow'
          : attacker.champId === 'xayah'
          ? 'feather'
          : attacker.champId === 'jinx'
          ? 'rocket'
          : attacker.champId === 'ziggs'
          ? 'bomb'
          : attacker.champId === 'sona'
          ? 'music_note'
          : attacker.champId === 'ahri'
          ? 'fox_orb'
          : 'orb';
      const color = CHAMPIONS[attacker.champId]?.accentColor || '#f8fafc';
      this.projectiles.push({
        id: nextId('proj'),
        x: attacker.x,
        y: attacker.y - 8,
        startX: attacker.x,
        startY: attacker.y - 8,
        targetX: target.x,
        targetY: target.y - 8,
        targetUid: target.uid,
        speed: 460,
        color,
        size: 6,
        style,
        onHit: doHit,
        life: 0,
        maxLife: 1.5,
      });
    }
  }

  private castAbility(caster: CombatUnit, target: CombatUnit) {
    const def = CHAMPIONS[caster.champId];
    caster.mana = 0;
    caster.castAnimTimer = 0.62;
    caster.castCount += 1;
    sfx.playCast();

    // Track Hyperpop casts for Lulu unlock!
    if (caster.team === 'player' && caster.traits.includes('hyperpop') && getTraitTierLevel(this.playerTraits, 'hyperpop') > 0) {
      this.hyperpopCasts += 1;
    }

    // Encore & Choreographer cast triggers!
    const castTraits = caster.team === 'player' ? this.playerTraits : this.enemyTraits;
    const encoreLvl = getTraitTierLevel(castTraits, 'encore');
    if (encoreLvl > 0 && caster.traits.includes('encore')) {
      caster.dmgAmp += encoreLvl === 1 ? 0.12 : 0.26;
    }
    const choreoLvl = getTraitTierLevel(castTraits, 'choreographer');
    if (choreoLvl > 0 && caster.traits.includes('choreographer')) {
      caster.mana = Math.min(caster.maxMana, caster.mana + ([0, 10, 16, 24, 36][choreoLvl] || 10));
    }

    // Blue Buff & Blue Battery mana refund + Nashor's Tooth 5s +45% AS surge + Ionic Spark enemy zap!
    const blueCount = caster.items.filter((it) => it === 'blue_buff').length;
    if (blueCount > 0) {
      caster.mana = Math.min(caster.maxMana, caster.mana + 15 * blueCount);
    }
    const nashorCount = caster.items.filter((it) => it === 'rapid_firecannon').length;
    if (nashorCount > 0) {
      if (!caster.nashorActive) {
        caster.nashorActive = true;
        caster.attackSpeed = Math.min(5.0, caster.attackSpeed + caster.baseAttackSpeed * 0.45 * nashorCount);
      }
      caster.nashorTimer = 5.0;
    }
    // Ionic Spark item: zap enemy caster within 2 hexes!
    for (const sparkHolder of this.getEnemiesOf(caster)) {
      if (sparkHolder.items.includes('ionic_spark_item') && hexDistance(sparkHolder, caster) <= 2) {
        const zapDmg = Math.round(caster.maxMana * 1.6);
        this.dealDamage(sparkHolder, caster, zapDmg, 'magic', false);
        this.spawnEffect('beam', sparkHolder.x, sparkHolder.y - 10, 6, '#c084fc', 0.25, caster.x, caster.y - 10);
      }
    }
    const casterAugs = caster.team === 'player' ? this.playerAugments : this.enemyAugments;
    if (casterAugs.has('blue_battery')) {
      caster.mana = Math.min(caster.maxMana, caster.mana + 15);
    }

    // Disco Fever (Nunu & Willump): ANY ally casting a spell triggers +12% Attack Speed for the whole team!
    if (getTraitTierLevel(castTraits, 'disco') > 0) {
      for (const ally of this.units.filter((u) => u.alive && u.team === caster.team)) {
        ally.attackSpeed = Math.min(4.2, ally.attackSpeed * 1.12);
      }
      this.spawnEffect('music_wave', caster.x, caster.y, 44, '#38bdf8', 0.35);
    }

    // Track Garen Synthwave shield accumulation from his own skill cast
    if (caster.champId === 'garen') {
      const shGain = Math.round(170 * (caster.ap / 100) * caster.stars);
      this.garenAccumMap.set(caster.uid, (this.garenAccumMap.get(caster.uid) || 0) + shGain);
    }

    // Hyperpop Hype! Casting grants Mana & speed to 2 nearest allies!
    const teamTraits = caster.team === 'player' ? this.playerTraits : this.enemyTraits;
    const hyperpopLvl = getTraitTierLevel(teamTraits, 'hyperpop');
    if (hyperpopLvl > 0 && caster.traits.includes('hyperpop')) {
      const bonusMana = hyperpopLvl === 1 ? 14 : 28;
      const allies = this.units
        .filter((u) => u.alive && u.team === caster.team && u.uid !== caster.uid)
        .sort((a, b) => hexDistance(caster, a) - hexDistance(caster, b))
        .slice(0, 2);
      for (const ally of allies) {
        ally.mana = Math.min(ally.maxMana, ally.mana + bonusMana);
        this.spawnEffect('beam', caster.x, caster.y - 6, 4, '#f472b6', 0.28, ally.x, ally.y - 6);
      }
    }

    const baseVal = def.skillValues[caster.stars - 1];
    const apScale = caster.ap / 100;
    const dmgScale = (caster.ascended ? 1.48 : 1) * caster.dmgAmp;
    const computeSkillDmg = (mult = 1) => {
      const isCrit = caster.spellCrit && this.rng() < caster.critChance;
      let val = baseVal * apScale * mult * dmgScale * (isCrit ? caster.critMult : 1);
      if (caster.items.includes('giant_slayer') && target.maxHp >= 1200) val *= 1.25;
      return { val, isCrit };
    };

    const applySpellHit = (enemy: CombatUnit, val: number, dmgType: DamageType, isCrit: boolean) => {
      let boostedVal = val;
      if (caster.items.includes('guardbreaker') && enemy.shield > 0) boostedVal *= 1.25;
      if (caster.items.includes('last_whisper')) enemy.shredArmorTimer = Math.max(enemy.shredArmorTimer, 4.0);
      this.dealDamage(caster, enemy, boostedVal, dmgType, isCrit);
      if ((caster.items.includes('morello') || caster.items.includes('red_buff')) && enemy.alive) {
        enemy.burnTimer = Math.max(enemy.burnTimer, 5.0);
      }
    };

    const enemies = this.getEnemiesOf(caster);

    switch (caster.champId) {
      case 'garen': {
        caster.shield += Math.round(170 * apScale * caster.stars);
        this.spawnEffect('whirlwind', caster.x, caster.y, 64, '#facc15', 0.65);
        this.spawnFloatText(caster.x, caster.y - 34, 'PHÁN QUYẾT!', '#fde047', 0.85);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
          }
        }
        break;
      }

      case 'gnar': {
        this.spawnEffect('axe_cleave', target.x, target.y, 64, '#ea580c', 0.5);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
            e.stunTimer = Math.max(e.stunTimer, 1.2);
          }
        }
        break;
      }

      case 'lillia': {
        this.healUnit(caster, caster, Math.round(200 * apScale * caster.stars));
        this.spawnEffect('music_wave', caster.x, caster.y, 66, '#e879f9', 0.55);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'taric': {
        const shieldAmt = Math.round(baseVal * apScale);
        caster.shield += shieldAmt;
        const lowAlly = this.units
          .filter((u) => u.alive && u.team === caster.team && u.uid !== caster.uid)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowAlly) {
          lowAlly.shield += Math.round(shieldAmt * 0.75);
          this.spawnEffect('shield', lowAlly.x, lowAlly.y, 44, '#2dd4bf', 0.55);
        }
        this.spawnEffect('shield', caster.x, caster.y, 56, '#2dd4bf', 0.6);
        const { val, isCrit } = computeSkillDmg(0.5);
        applySpellHit(target, val, 'magic', isCrit);
        target.stunTimer = Math.max(target.stunTimer, 1.0);
        break;
      }

      case 'zoe': {
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 8,
          startX: caster.x,
          startY: caster.y - 8,
          targetX: target.x,
          targetY: target.y - 8,
          targetUid: target.uid,
          speed: 520,
          color: '#f472b6',
          size: 9,
          style: 'fox_orb',
          life: 0,
          maxLife: 1.5,
          onHit: () => {
            if (target.alive) applySpellHit(target, val, 'magic', isCrit);
            const bounce = this.getEnemiesOf(caster).find((e) => e.uid !== target.uid && hexDistance(target, e) <= 2);
            if (bounce) {
              this.spawnEffect('beam', target.x, target.y, 6, '#facc15', 0.3, bounce.x, bounce.y);
              applySpellHit(bounce, val * 0.85, 'magic', isCrit);
            }
          },
        });
        break;
      }

      case 'karthus': {
        const victims = [...enemies].sort((a, b) => a.hp - b.hp).slice(0, 3);
        this.spawnFloatText(caster.x, caster.y - 34, 'KHÚC CẦU HỒN!', '#ef4444', 0.88);
        for (const v of victims) {
          this.spawnEffect('solar_pillar', v.x, v.y, 52, '#dc2626', 0.6);
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(v, val, 'magic', isCrit);
        }
        break;
      }

      case 'lulu': {
        const { val, isCrit } = computeSkillDmg();
        this.spawnEffect('rainbow_laser', caster.x, caster.y - 6, 16, '#c084fc', 0.48, target.x, target.y - 6);
        applySpellHit(target, val, 'magic', isCrit);
        const lowAlly = this.units
          .filter((u) => u.alive && u.team === caster.team)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowAlly) {
          this.healUnit(caster, lowAlly, Math.round(190 * apScale * caster.stars));
          lowAlly.attackSpeed = Math.min(4.2, lowAlly.attackSpeed * 1.2);
          this.spawnEffect('music_wave', lowAlly.x, lowAlly.y, 40, '#f472b6', 0.45);
        }
        break;
      }

      case 'lucian': {
        const { val, isCrit } = computeSkillDmg();
        this.spawnEffect('beam', caster.x, caster.y - 6, 14, '#facc15', 0.4, target.x, target.y - 6);
        target.armor = Math.max(0, target.armor - 12);
        applySpellHit(target, val, 'physical', isCrit);
        const splash = enemies.find((e) => e.uid !== target.uid && hexDistance(target, e) <= 1);
        if (splash) applySpellHit(splash, val * 0.65, 'physical', isCrit);
        break;
      }

      case 'samira': {
        this.spawnEffect('dagger_storm', caster.x, caster.y, 74, '#e11d48', 0.55);
        const targets = enemies.sort((a, b) => hexDistance(caster, a) - hexDistance(caster, b)).slice(0, 3);
        for (const e of targets) {
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(e, val, 'physical', isCrit);
        }
        break;
      }

      case 'ksante': {
        caster.shield += Math.round(350 * apScale * caster.stars);
        this.spawnEffect('haymaker', caster.x, caster.y, 76, '#fb7185', 0.52, target.x, target.y);
        const { val, isCrit } = computeSkillDmg();
        applySpellHit(target, val, 'physical', isCrit);
        target.stunTimer = Math.max(target.stunTimer, 1.5);
        break;
      }

      case 'kaisa': {
        const targets = enemies.slice(0, 4);
        for (const e of targets) {
          const { val, isCrit } = computeSkillDmg(0.7);
          this.projectiles.push({
            id: nextId('proj'),
            x: caster.x,
            y: caster.y - 10,
            startX: caster.x,
            startY: caster.y - 10,
            targetX: e.x,
            targetY: e.y - 8,
            targetUid: e.uid,
            speed: 520,
            color: '#c084fc',
            size: 8,
            style: 'energy_wave',
            life: 0,
            maxLife: 1.4,
            onHit: () => {
              if (e.alive) applySpellHit(e, val, 'physical', isCrit);
            },
          });
        }
        break;
      }

      case 'ekko': {
        this.healUnit(caster, caster, Math.round(250 * apScale * caster.stars));
        this.spawnEffect('lightning_slam', caster.x, caster.y, 74, '#22d3ee', 0.58);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            e.stunTimer = Math.max(e.stunTimer, 1.4);
          }
        }
        break;
      }

      case 'bard': {
        this.spawnEffect('music_wave', caster.x, caster.y, 82, '#facc15', 0.6);
        const targets = enemies.slice(0, 3);
        for (const e of targets) {
          const { val, isCrit } = computeSkillDmg(0.8);
          applySpellHit(e, val, 'magic', isCrit);
        }
        const lowAlly = this.units
          .filter((u) => u.alive && u.team === caster.team)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowAlly) this.healUnit(caster, lowAlly, Math.round(240 * apScale * caster.stars));
        break;
      }

      case 'yone': {
        caster.shield += Math.round(240 * apScale * caster.stars);
        caster.attackSpeed = Math.min(4.2, caster.attackSpeed * 1.15);
        this.spawnEffect('shadow_cross', target.x, target.y, 54, '#e11d48', 0.48);
        this.spawnEffect('axe_cleave', caster.x, caster.y, 68, '#38bdf8', 0.45);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
          }
        }
        break;
      }

      case 'jhin': {
        const farthest = [...enemies].sort((a, b) => hexDistance(caster, b) - hexDistance(caster, a))[0] || target;
        this.spawnEffect('rainbow_laser', caster.x, caster.y - 6, 22, '#fbbf24', 0.55, farthest.x, farthest.y - 6);
        this.spawnFloatText(caster.x, caster.y - 34, 'PHÁT THỨ 4!', '#fde047', 0.92);
        const { val } = computeSkillDmg(1.25);
        applySpellHit(farthest, val * caster.critMult, 'physical', true);
        break;
      }

      case 'aphelios': {
        this.spawnFloatText(caster.x, caster.y - 36, 'ÁNH TRĂNG DẪN LỐI!', '#67e8f9', 0.92);
        this.spawnEffect('galaxy_star', target.x, target.y, 88, '#38bdf8', 0.72);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
          }
        }
        break;
      }

      case 'leesin': {
        this.spawnEffect('tornado', caster.x, caster.y, 34, '#10b981', 0.55, target.x, target.y);
        this.spawnEffect('haymaker', caster.x, caster.y, 96, '#facc15', 0.58, target.x, target.y);
        this.spawnFloatText(caster.x, caster.y - 36, 'NỘ LONG CƯỚC!', '#34d399', 0.92);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
            e.stunTimer = Math.max(e.stunTimer, 2.0);
          }
        }
        break;
      }

      case 'vayne': {
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 8,
          startX: caster.x,
          startY: caster.y - 8,
          targetX: target.x,
          targetY: target.y - 8,
          targetUid: target.uid,
          speed: 580,
          color: '#f8fafc',
          size: 8,
          style: 'arrow',
          life: 0,
          maxLife: 1.5,
          onHit: () => {
            if (target.alive) {
              applySpellHit(target, val, 'true', isCrit);
              this.spawnEffect('shadow_cross', target.x, target.y, 26, '#e2e8f0', 0.35);
            }
          },
        });
        break;
      }

      case 'annie': {
        caster.shield += Math.round(190 * apScale * caster.stars);
        this.spawnEffect('flame_cone', target.x, target.y, 62, '#f97316', 0.55);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'ziggs': {
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 10,
          startX: caster.x,
          startY: caster.y - 10,
          targetX: target.x,
          targetY: target.y - 8,
          targetUid: target.uid,
          speed: 440,
          color: '#ec4899',
          size: 10,
          style: 'bomb',
          life: 0,
          maxLife: 1.6,
          onHit: () => {
            this.spawnEffect('flame_cone', target.x, target.y, 68, '#ec4899', 0.55);
            this.spawnEffect('music_wave', target.x, target.y, 58, '#facc15', 0.45);
            for (const e of this.getEnemiesOf(caster)) {
              if (hexDistance(target, e) <= 1) {
                e.mr = Math.max(0, e.mr - 12);
                applySpellHit(e, val, 'magic', isCrit);
              }
            }
          },
        });
        break;
      }

      case 'kobuko': {
        this.healUnit(caster, caster, Math.round(220 * apScale * caster.stars));
        this.spawnEffect('music_wave', caster.x, caster.y, 62, '#f59e0b', 0.55);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'shen': {
        const shieldAmt = Math.round(baseVal * apScale);
        caster.shield += shieldAmt;
        this.spawnEffect('shield', caster.x, caster.y, 58, '#67e8f9', 0.65);
        this.spawnFloatText(caster.x, caster.y - 30, `+${shieldAmt} KHIÊN`, '#a5b4fc', 0.8);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 1) {
            const { val, isCrit } = computeSkillDmg(0.6);
            applySpellHit(e, val, 'magic', isCrit);
            e.targetUid = caster.uid;
          }
        }
        break;
      }

      case 'zed': {
        const { val, isCrit } = computeSkillDmg();
        this.spawnEffect('shadow_cross', target.x, target.y, 38, '#e11d48', 0.42);
        applySpellHit(target, val, 'physical', isCrit);
        const secondary = enemies.find((e) => e.uid !== target.uid && hexDistance(target, e) <= 2);
        if (secondary) {
          this.projectiles.push({
            id: nextId('proj'),
            x: caster.x,
            y: caster.y - 6,
            startX: caster.x,
            startY: caster.y - 6,
            targetX: secondary.x,
            targetY: secondary.y - 6,
            targetUid: secondary.uid,
            speed: 540,
            color: '#f43f5e',
            size: 8,
            style: 'shuriken',
            life: 0,
            maxLife: 1.2,
            onHit: () => {
              if (secondary.alive) applySpellHit(secondary, val * 0.7, 'physical', isCrit);
            },
          });
        }
        break;
      }

      case 'swain': {
        const bonusHp = Math.round(240 * apScale * caster.stars);
        caster.maxHp += bonusHp;
        this.healUnit(caster, caster, bonusHp);
        this.spawnEffect('axe_cleave', caster.x, caster.y, 74, '#991b1b', 0.6);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            this.healUnit(caster, caster, Math.round(val * 0.25));
          }
        }
        break;
      }

      case 'jax': {
        this.spawnEffect('lightning_slam', caster.x, caster.y, 68, '#38bdf8', 0.55);
        this.spawnFloatText(caster.x, caster.y - 34, 'BASS DROP!', '#67e8f9', 0.85);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            e.stunTimer = Math.max(e.stunTimer, 1.2);
          }
        }
        break;
      }

      case 'neeko': {
        caster.shield += Math.round(280 * apScale * caster.stars);
        this.spawnEffect('music_wave', caster.x, caster.y, 74, '#c084fc', 0.62);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'ashe': {
        const farthest = [...enemies].sort((a, b) => hexDistance(caster, b) - hexDistance(caster, a))[0] || target;
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 8,
          startX: caster.x,
          startY: caster.y - 8,
          targetX: farthest.x,
          targetY: farthest.y - 8,
          targetUid: farthest.uid,
          speed: 520,
          color: '#38bdf8',
          size: 12,
          style: 'frost_arrow',
          life: 0,
          maxLife: 2,
          onHit: () => {
            if (farthest.alive) {
              applySpellHit(farthest, val, 'magic', isCrit);
              farthest.stunTimer = Math.max(farthest.stunTimer, 2.0);
              this.spawnEffect('frost_shatter', farthest.x, farthest.y, 46, '#7dd3fc', 0.55);
              this.spawnFloatText(farthest.x, farthest.y - 30, 'ĐÓNG BĂNG!', '#7dd3fc', 0.85);
            }
          },
        });
        break;
      }

      case 'lux': {
        const farthest = [...enemies].sort((a, b) => hexDistance(caster, b) - hexDistance(caster, a))[0] || target;
        this.spawnEffect('rainbow_laser', caster.x, caster.y - 6, 28, '#fef08a', 0.6, farthest.x, farthest.y - 6);
        this.spawnFloatText(caster.x, caster.y - 34, 'CẦU VỒNG TỐI THƯỢNG!', '#fef08a', 0.85);
        const dx = farthest.x - caster.x;
        const dy = farthest.y - caster.y;
        const lenSq = Math.max(1, dx * dx + dy * dy);
        for (const e of enemies) {
          const t = Math.max(0, Math.min(1, ((e.x - caster.x) * dx + (e.y - caster.y) * dy) / lenSq));
          const px = caster.x + t * dx;
          const py = caster.y + t * dy;
          if (Math.hypot(e.x - px, e.y - py) <= 46) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'katarina': {
        this.spawnEffect('dagger_storm', caster.x, caster.y, 80, '#f43f5e', 0.62);
        const near = enemies
          .sort((a, b) => hexDistance(caster, a) - hexDistance(caster, b))
          .slice(0, 4);
        for (const e of near) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'yasuo': {
        caster.shield += Math.round(180 * apScale * caster.stars);
        this.spawnEffect('tornado', caster.x, caster.y, 28, '#22d3ee', 0.55, target.x, target.y);
        const { val, isCrit } = computeSkillDmg();
        applySpellHit(target, val, 'physical', isCrit);
        target.stunTimer = Math.max(target.stunTimer, 1.5);
        const splash = enemies.find((e) => e.uid !== target.uid && hexDistance(target, e) <= 1);
        if (splash) applySpellHit(splash, val * 0.72, 'physical', isCrit);
        break;
      }

      case 'jinx': {
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 10,
          startX: caster.x,
          startY: caster.y - 10,
          targetX: target.x,
          targetY: target.y - 10,
          targetUid: target.uid,
          speed: 450,
          color: '#ec4899',
          size: 12,
          style: 'rocket',
          life: 0,
          maxLife: 1.8,
          onHit: () => {
            this.spawnEffect('flame_cone', target.x, target.y, 78, '#ec4899', 0.58);
            this.spawnEffect('explosion', target.x, target.y, 72, '#facc15', 0.5);
            for (const e of this.getEnemiesOf(caster)) {
              if (hexDistance(target, e) <= 1) applySpellHit(e, val, 'physical', isCrit);
            }
          },
        });
        break;
      }

      case 'sett': {
        caster.shield += Math.round(320 * apScale * caster.stars);
        this.spawnEffect('haymaker', caster.x, caster.y, 92, '#ef4444', 0.58, target.x, target.y);
        this.spawnFloatText(caster.x, caster.y - 34, 'CUỒNG THÚ QUYỀN!', '#facc15', 0.88);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'true', isCrit);
          }
        }
        break;
      }

      case 'viego': {
        this.spawnEffect('mace_slam', target.x, target.y, 74, '#14b8a6', 0.55);
        this.spawnEffect('shadow_cross', target.x, target.y, 44, '#ef4444', 0.45);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
          }
        }
        break;
      }

      case 'leona': {
        caster.shield += Math.round(380 * apScale * caster.stars);
        this.spawnEffect('solar_pillar', target.x, target.y, 82, '#f59e0b', 0.72);
        this.spawnFloatText(target.x, target.y - 38, 'THÁI DƯƠNG HẠ SAN!', '#fcd34d', 0.9);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            e.stunTimer = Math.max(e.stunTimer, 2.2);
          }
        }
        break;
      }

      case 'akali': {
        const { val, isCrit } = computeSkillDmg();
        this.spawnEffect('shadow_cross', target.x, target.y, 48, '#10b981', 0.45);
        applySpellHit(target, val, 'magic', isCrit);
        const lowEnemy = enemies
          .filter((e) => e.uid !== target.uid && hexDistance(caster, e) <= 2)
          .sort((a, b) => a.hp - b.hp)[0];
        if (lowEnemy) {
          this.spawnEffect('beam', caster.x, caster.y, 10, '#34d399', 0.3, lowEnemy.x, lowEnemy.y);
          this.spawnEffect('shadow_cross', lowEnemy.x, lowEnemy.y, 38, '#34d399', 0.4);
          applySpellHit(lowEnemy, val * 0.8, 'magic', isCrit);
        }
        break;
      }

      case 'ahri': {
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 8,
          startX: caster.x,
          startY: caster.y - 8,
          targetX: target.x,
          targetY: target.y - 8,
          targetUid: target.uid,
          speed: 500,
          color: '#f472b6',
          size: 11,
          style: 'fox_orb',
          life: 0,
          maxLife: 1.6,
          onHit: () => {
            this.spawnEffect('music_wave', target.x, target.y, 68, '#f472b6', 0.55);
            for (const e of this.getEnemiesOf(caster)) {
              if (hexDistance(target, e) <= 1) applySpellHit(e, val, 'magic', isCrit);
            }
          },
        });
        break;
      }

      case 'ezreal': {
        const farthest = [...enemies].sort((a, b) => hexDistance(caster, b) - hexDistance(caster, a))[0] || target;
        const { val, isCrit } = computeSkillDmg();
        this.projectiles.push({
          id: nextId('proj'),
          x: caster.x,
          y: caster.y - 8,
          startX: caster.x,
          startY: caster.y - 8,
          targetX: farthest.x,
          targetY: farthest.y - 8,
          speed: 540,
          color: '#facc15',
          size: 14,
          style: 'energy_wave',
          life: 0,
          maxLife: 1.5,
          onHit: () => {
            const dx = farthest.x - caster.x;
            const dy = farthest.y - caster.y;
            const lenSq = Math.max(1, dx * dx + dy * dy);
            this.spawnEffect('beam', caster.x, caster.y - 6, 22, '#facc15', 0.4, farthest.x, farthest.y - 6);
            for (const e of this.getEnemiesOf(caster)) {
              const t = Math.max(0, Math.min(1, ((e.x - caster.x) * dx + (e.y - caster.y) * dy) / lenSq));
              if (Math.hypot(e.x - (caster.x + t * dx), e.y - (caster.y + t * dy)) <= 50) {
                applySpellHit(e, val, 'physical', isCrit);
              }
            }
          },
        });
        break;
      }

      case 'olaf': {
        caster.attackSpeed = Math.min(4.2, caster.attackSpeed * 1.18);
        this.healUnit(caster, caster, Math.round(260 * apScale));
        this.spawnEffect('lightning_slam', caster.x, caster.y, 74, '#f97316', 0.58);
        this.spawnEffect('axe_cleave', caster.x, caster.y, 70, '#facc15', 0.5);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
          }
        }
        break;
      }

      case 'xayah': {
        this.spawnEffect('feather_fan', caster.x, caster.y, 130, '#10b981', 0.62, target.x, target.y);
        const hitList = enemies
          .sort((a, b) => hexDistance(target, a) - hexDistance(target, b))
          .slice(0, 4);
        for (const e of hitList) {
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(e, val, 'physical', isCrit);
        }
        break;
      }

      case 'mordekaiser': {
        const shieldAmt = Math.round(560 * apScale * (caster.stars === 1 ? 1 : caster.stars === 2 ? 1.6 : 3));
        caster.shield += shieldAmt;
        this.spawnEffect('mace_slam', target.x, target.y, 94, '#14b8a6', 0.72);
        this.spawnFloatText(caster.x, caster.y - 36, 'CHÙY HỦY DIỆT!', '#2dd4bf', 0.92);
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
          }
        }
        break;
      }

      case 'aurelion': {
        this.spawnFloatText(caster.x, caster.y - 38, 'THIÊN THẠCH GIÁNG THẾ!', '#d8b4fe', 0.95);
        const targets = enemies.slice(0, 5);
        for (const e of targets) {
          this.spawnEffect('galaxy_star', e.x, e.y, 72, '#a855f7', 0.75);
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(e, val, 'magic', isCrit);
        }
        break;
      }

      case 'kayn': {
        this.spawnEffect('axe_cleave', caster.x, caster.y, 88, '#e11d48', 0.62);
        this.spawnEffect('shadow_cross', caster.x, caster.y, 58, '#fb7185', 0.45);
        this.spawnFloatText(caster.x, caster.y - 36, 'TRẢM HỒN!', '#fb7185', 0.92);
        let hits = 0;
        for (const e of enemies) {
          if (hexDistance(caster, e) <= 2) {
            hits++;
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
          }
        }
        if (hits > 0) this.healUnit(caster, caster, Math.round(180 * hits * apScale));
        break;
      }

      case 'baron_nashor': {
        this.spawnFloatText(caster.x, caster.y - 42, 'BARON NASHOR · SÂN KHẤU QUÁI VẬT!', '#e879f9', 1.0);
        this.spawnEffect('galaxy_star', target.x, target.y, 130, '#c084fc', 0.85);
        this.spawnEffect('music_wave', caster.x, caster.y, 180, '#22d3ee', 0.85);
        for (const e of enemies) {
          if (caster.castCount === 1) {
            // Steal AD/AP/AS/Crit on first cast!
            const stealAd = Math.round(e.ad * 0.18);
            e.ad = Math.max(10, e.ad - stealAd);
            caster.ad += Math.round(stealAd * 0.5);
            e.attackSpeed = Math.max(0.35, e.attackSpeed * 0.85);
          }
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(e, val, 'physical', isCrit);
          if (!e.ccImmune) e.stunTimer = Math.max(e.stunTimer, 1.8);
        }
        break;
      }

      case 'rakan': {
        caster.shield += Math.round(450 * apScale * caster.stars);
        this.spawnFloatText(caster.x, caster.y - 38, 'BOY BAND XUẤT HIỆN!', '#f472b6', 0.95);
        this.spawnEffect('music_wave', target.x, target.y, 120, '#f472b6', 0.72);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 2) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            if (!e.ccImmune) e.stunTimer = Math.max(e.stunTimer, 2.0);
          }
        }
        break;
      }

      case 'smeech': {
        this.spawnFloatText(caster.x, caster.y - 36, 'NHỊP ĐIỆU HỖN LOẠN!', '#f59e0b', 0.92);
        this.spawnEffect('dagger_storm', caster.x, caster.y, 92, '#facc15', 0.65);
        for (const e of enemies.slice(0, 4)) {
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(e, val, 'physical', isCrit);
        }
        break;
      }

      case 'sona': {
        this.spawnFloatText(caster.x, caster.y - 38, 'KHÚC CAO TRÀO MUÔN MÀU!', '#67e8f9', 0.95);
        this.spawnEffect('music_wave', caster.x, caster.y, 185, '#38bdf8', 0.85);
        // Shields all allies AND stuns enemy team!
        for (const ally of this.units) {
          if (ally.alive && ally.team === caster.team) {
            ally.shield += Math.round(320 * apScale * caster.stars);
            this.healUnit(caster, ally, Math.round(160 * apScale));
          }
        }
        for (const e of enemies) {
          const { val, isCrit } = computeSkillDmg();
          applySpellHit(e, val, 'magic', isCrit);
          if (!e.ccImmune) e.stunTimer = Math.max(e.stunTimer, 1.5);
        }
        break;
      }

      case 'akali_kda':
      case 'akali_td': {
        const { val, isCrit } = computeSkillDmg(caster.castCount % 3 === 0 ? 1.5 : 1);
        this.spawnEffect('shadow_cross', target.x, target.y, 52, caster.champId === 'akali_kda' ? '#e879f9' : '#22d3ee', 0.48);
        applySpellHit(target, val, caster.champId === 'akali_td' ? 'magic' : 'physical', isCrit);
        const lowEnemy = enemies
          .filter((e) => e.uid !== target.uid && hexDistance(caster, e) <= 2)
          .sort((a, b) => a.hp - b.hp)[0];
        if (lowEnemy) {
          this.spawnEffect('beam', caster.x, caster.y, 10, '#38bdf8', 0.3, lowEnemy.x, lowEnemy.y);
          applySpellHit(lowEnemy, val * 0.8, 'magic', isCrit);
        }
        break;
      }

      case 'pve_elder_dragon': {
        this.spawnEffect('flame_cone', target.x, target.y, 78, '#14b8a6', 0.65);
        this.spawnFloatText(caster.x, caster.y - 42, '🐉 HƠI THỞ NGÀN TUỔI!', '#2dd4bf', 0.95);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            e.burnTimer = 4;
          }
        }
        break;
      }

      case 'pve_rift_herald': {
        this.spawnEffect('axe_cleave', target.x, target.y, 72, '#a855f7', 0.55);
        this.spawnFloatText(caster.x, caster.y - 42, '👁️ HÚC HƯ KHÔNG!', '#c084fc', 0.95);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'physical', isCrit);
            if (!e.ccImmune) e.stunTimer = Math.max(e.stunTimer, 1.5);
          }
        }
        break;
      }

      case 'pve_baron_boss': {
        this.spawnEffect('explosion', target.x, target.y, 82, '#c084fc', 0.65);
        this.spawnFloatText(caster.x, caster.y - 44, '👾 AXIT HƯ KHÔNG!', '#d8b4fe', 0.95);
        for (const e of enemies) {
          if (hexDistance(target, e) <= 1) {
            const { val, isCrit } = computeSkillDmg();
            applySpellHit(e, val, 'magic', isCrit);
            e.armor = Math.max(0, e.armor - 15);
            e.mr = Math.max(0, e.mr - 15);
          }
        }
        break;
      }

      default: {
        // Smart Set 19 Role + Effects Cast Handler for all 94 Champions!
        const { val, isCrit } = computeSkillDmg();
        const effs = def.effects || [];
        const hasStun = effs.some((x) => x.includes('Choáng') || x.includes('Hất tung'));
        const hasHeal = effs.some((x) => x.includes('Hồi máu') || x.includes('Hút máu'));
        const hasBurn = effs.some((x) => x.includes('Thiêu đốt'));
        const hasShred = effs.some((x) => x.includes('Giảm kháng') || x.includes('Giảm giáp'));
        const isAoE = def.role.includes('Tank') || def.role.includes('Caster') || def.role.includes('Specialist');

        if (hasHeal) {
          this.healUnit(caster, caster, Math.round(210 * apScale * caster.stars));
        }
        if (def.role.includes('Tank')) {
          caster.shield += Math.round(180 * apScale * caster.stars);
        }

        const vfxKind: SpellVfxKind = def.traits.includes('ionicspark') || def.traits.includes('edm')
          ? 'lightning_slam'
          : def.traits.includes('pentakill') || def.traits.includes('rock')
          ? 'axe_cleave'
          : def.traits.includes('kda') || def.traits.includes('hyperpop') || def.traits.includes('disco')
          ? 'music_wave'
          : def.traits.includes('beachpop')
          ? 'frost_shatter'
          : def.traits.includes('classical') || def.traits.includes('tango')
          ? 'flame_cone'
          : def.role.includes('Assassin') || def.role.includes('Slayer')
          ? 'shadow_cross'
          : 'explosion';

        this.spawnEffect(vfxKind, target.x, target.y, isAoE ? 64 : 38, def.accentColor, 0.5);

        const hitTargets = isAoE
          ? enemies.filter((e) => hexDistance(target, e) <= 1).slice(0, 4)
          : [target];

        for (const e of hitTargets) {
          applySpellHit(e, val, def.skillDamageType, isCrit);
          if (hasStun && !e.ccImmune) e.stunTimer = Math.max(e.stunTimer, 1.5);
          if (hasBurn) e.burnTimer = 4;
          if (hasShred) {
            e.armor = Math.max(0, e.armor - 12);
            e.mr = Math.max(0, e.mr - 12);
          }
        }
      }
    }
  }

  private dealDamage(
    attacker: CombatUnit,
    target: CombatUnit,
    rawAmount: number,
    type: DamageType,
    isCrit: boolean
  ) {
    if (!target.alive) return;

    // Bramble Vest halves incoming crit bonus damage; Steadfast Heart reduces damage 16% above 50% HP (8% below)
    let adjustedRaw = rawAmount;
    if (isCrit && target.items.includes('bramble_vest')) {
      adjustedRaw *= 0.8;
    }
    let effDR = target.dmgReduction;
    if (target.items.includes('steadfast_heart') && target.hp <= target.maxHp * 0.5) {
      effDR = Math.max(0, effDR - 0.08);
    }
    let finalDmg = adjustedRaw * (1 - Math.min(0.65, effDR));
    if (type === 'physical') {
      const effArmor = target.shredArmorTimer > 0 ? target.armor * 0.7 : target.armor;
      finalDmg = finalDmg * (100 / (100 + Math.max(0, effArmor)));
    } else if (type === 'magic') {
      const effMr = target.shredMrTimer > 0 ? target.mr * 0.7 : target.mr;
      finalDmg = finalDmg * (100 / (100 + Math.max(0, effMr)));
    }
    finalDmg = Math.max(1, Math.round(finalDmg));

    const atkRec = this.damageMap[attacker.uid];
    if (atkRec) {
      if (type === 'physical') atkRec.physical += finalDmg;
      else if (type === 'magic') atkRec.magic += finalDmg;
      else atkRec.trueDmg += finalDmg;
    }
    // Track Malzahar, Xayah, 8-Bit (MF x3!), Goth Zeri, Hype Man Teemo & Rock Idol healing!
    if (attacker.team === 'player') {
      if (attacker.champId === 'malzahar') this.malzaharDmg += finalDmg;
      if (this.units.some((u) => u.team === 'player' && u.champId === 'xayah')) {
        this.xayahTeamDmg += finalDmg;
      }
      if (getTraitTierLevel(this.playerTraits, 'eightbit') > 0) {
        this.eightBitDamageEarned += attacker.champId === 'miss_fortune' ? finalDmg * 3 : finalDmg;
      }
      if (attacker.traits.includes('truedamage')) {
        this.trueDamageBling += Math.round(finalDmg / 40);
      }
      // Hype Man (Teemo): Hyperpop allies dealing damage generate shared Hype!
      if (
        attacker.traits.includes('hyperpop') &&
        this.units.some((u) => u.team === 'player' && u.champId === 'teemo')
      ) {
        this.hyperpopHypeEarned += 1;
      }
    }
    // Hype Man (Teemo): Hyperpop allies taking damage also generate Hype!
    if (
      target.team === 'player' &&
      target.traits.includes('hyperpop') &&
      this.units.some((u) => u.team === 'player' && u.champId === 'teemo')
    ) {
      this.hyperpopHypeEarned += 1;
    }

    // Goth (Zeri): First target damaged in each combat permanently loses 10 AD to Zeri!
    if (attacker.champId === 'zeri' && !this.zeriStoleSet.has(attacker.uid)) {
      this.zeriStoleSet.add(attacker.uid);
      target.ad = Math.max(15, target.ad - 10);
      attacker.ad += 10;
      if (attacker.team === 'player') this.zeriGothStolenAd += 10;
      this.spawnFloatText(attacker.x, attacker.y - 34, '🦇 +10 SMCK VĨNH VIỄN!', '#c084fc', 0.85);
    }

    // Tango Partner Burn + Grievous Wounds
    if (this.tangoPartnerUids.has(attacker.uid) && target.alive) {
      target.burnTimer = Math.max(target.burnTimer, 3.5);
    }

    // Rock 5/7: Heal team's Infernal Idol based on damage dealt by Rock champions!
    const atkTeamTraits = attacker.team === 'player' ? this.playerTraits : this.enemyTraits;
    if (getTraitTierLevel(atkTeamTraits, 'rock') >= 3 && attacker.traits.includes('rock')) {
      const idol = this.units.find((u) => u.alive && u.team === attacker.team && u.champId === 'rock_idol');
      if (idol) this.healUnit(attacker, idol, Math.round(finalDmg * 0.2));
    }
    const tgtRec = this.damageMap[target.uid];
    if (tgtRec) tgtRec.taken += finalDmg;

    let remaining = finalDmg;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield -= absorbed;
      remaining -= absorbed;
    }

    target.hp -= remaining;

    // True Damage origin bonus true damage!
    const atkTraitsCheck = attacker.team === 'player' ? this.playerTraits : this.enemyTraits;
    const tdLvl = getTraitTierLevel(atkTraitsCheck, 'truedamage');
    if (tdLvl > 0 && attacker.traits.includes('truedamage') && type !== 'true') {
      const bonusPct = tdLvl === 1 ? 0.18 : 0.38;
      const bonusTrue = Math.max(1, Math.round(finalDmg * bonusPct));
      target.hp -= bonusTrue;
      if (atkRec) atkRec.trueDmg += bonusTrue;
    }

    // Rock origin low-HP enrage bonus!
    const rockLvl = getTraitTierLevel(atkTraitsCheck, 'rock');
    if (rockLvl > 0 && attacker.traits.includes('rock') && attacker.hp <= attacker.maxHp * 0.6) {
      const rockExtra = Math.round(finalDmg * (rockLvl === 1 ? 0.18 : 0.42));
      target.hp -= rockExtra;
    }
    target.hitFlashTimer = 0.14;
    target.mana = Math.min(target.maxMana, target.mana + Math.min(14, Math.max(3, Math.round(finalDmg / 28))));

    const titanDefCount = target.items.filter((it) => it === 'titan_resolve').length;
    if (titanDefCount > 0 && target.titanStacks < 25) {
      target.titanStacks += 1;
      const baseChamp = CHAMPIONS[target.champId];
      const adMult = target.stars === 1 ? 1 : target.stars === 2 ? 1.65 : 2.8;
      target.ad += Math.max(2, Math.round((baseChamp?.ad || 50) * adMult * 0.02 * titanDefCount));
      target.ap += 2 * titanDefCount;
      if (target.titanStacks === 25) {
        target.armor += 20 * titanDefCount;
        target.mr += 20 * titanDefCount;
        const hpBonus = Math.round(target.maxHp * 0.15);
        target.maxHp += hpBonus;
        target.hp += hpBonus;
        target.ccImmune = true;
        this.spawnFloatText(target.x, target.y - 34, '🦾 QUYỀN NĂNG 25!', '#fbbf24', 0.9);
      }
    }

    // Synthwave (Garen): Below 35% HP grants a massive Shield proportional to total heal + shield received!
    if (
      target.champId === 'garen' &&
      target.hp > 0 &&
      target.hp <= target.maxHp * 0.35 &&
      !this.garenSynthDone.has(target.uid)
    ) {
      this.garenSynthDone.add(target.uid);
      const accum = this.garenAccumMap.get(target.uid) || 0;
      const synthShield = Math.round(280 + accum * 0.85);
      target.shield += synthShield;
      this.spawnEffect('shield', target.x, target.y, 38, '#e879f9', 0.65);
      this.spawnFloatText(target.x, target.y - 36, `🌆 KHIÊN +${synthShield}!`, '#e879f9', 0.95);
    }

    // Pentakill (3/5/7): Execute low-HP enemies under 12% / 18% / 25% HP & Summon Pentakill Ghoul!
    const atkPentaLvl = getTraitTierLevel(atkTraitsCheck, 'pentakill');
    if (atkPentaLvl > 0 && target.hp > 0 && target.alive) {
      const execThreshold = atkPentaLvl === 1 ? 0.12 : atkPentaLvl === 2 ? 0.18 : 0.25;
      const maxExecs = atkPentaLvl === 1 ? 2 : atkPentaLvl === 2 ? 4 : 99;
      if (
        target.hp / target.maxHp <= execThreshold &&
        this.pentakillExecutedCount[attacker.team] < maxExecs
      ) {
        this.pentakillExecutedCount[attacker.team] += 1;
        target.hp = 0;
        this.spawnFloatText(target.x, target.y - 36, '🎸 KẾT LIỄU!', '#ef4444', 1.0, true);
        // Summon a Pentakill Ghoul at the slain enemy's hex!
        const ghoul = this.buildCombatUnit(
          nextId(`${attacker.team}_ghoul`),
          'pentakill_ghoul',
          atkPentaLvl >= 3 ? 3 : atkPentaLvl >= 2 ? 2 : 1,
          [],
          target.col,
          target.row,
          attacker.team,
          atkTraitsCheck
        );
        ghoul.isMonster = false;
        this.units.push(ghoul);
        this.initDamageRecord(ghoul);
        this.spawnEffect('shadow_cross', ghoul.x, ghoul.y, 34, '#ef4444', 0.5);
      }
    }

    if (target.hp > 0 && target.hp <= target.maxHp * 0.42 && target.items.includes('bloodthirster') && !target.btShieldUsed) {
      target.btShieldUsed = true;
      target.shield += Math.round(target.maxHp * 0.25);
      this.spawnEffect('shield', target.x, target.y, 28, '#ef4444', 0.45);
    }
    if (
      target.hp > 0 &&
      target.hp <= target.maxHp * 0.45 &&
      (target.items.includes('protectors_vow') || target.items.includes('frozen_heart')) &&
      !target.frozenShieldUsed
    ) {
      target.frozenShieldUsed = true;
      target.shield += Math.round(target.maxHp * 0.25);
      target.armor += 25;
      target.mr += 25;
      this.spawnEffect('shield', target.x, target.y, 30, '#38bdf8', 0.48);
      this.spawnFloatText(target.x, target.y - 30, '🛡️ HỘ VỆ!', '#38bdf8', 0.82);
    }
    if (target.hp > 0 && target.hp <= target.maxHp * 0.6 && target.items.includes('edge_of_night') && !target.edgeOfNightUsed) {
      target.edgeOfNightUsed = true;
      target.shield += Math.round(target.maxHp * 0.22);
      target.attackSpeed = Math.min(5.0, target.attackSpeed + target.baseAttackSpeed * 0.25);
      for (const e of this.getEnemiesOf(target)) {
        if (e.targetUid === target.uid) e.targetUid = null;
      }
      this.spawnEffect('shadow_cross', target.x, target.y, 32, '#818cf8', 0.45);
      this.spawnFloatText(target.x, target.y - 30, '🌑 BÓNG TỐI!', '#a5b4fc', 0.85);
    }
    if (target.hp > 0 && target.hp <= target.maxHp * 0.6 && target.items.includes('sterak') && !target.sterakUsed) {
      target.sterakUsed = true;
      const bonusHp = Math.round(target.maxHp * 0.25);
      target.maxHp += bonusHp;
      target.hp += bonusHp;
      target.ad = Math.round(target.ad * 1.3);
      this.spawnEffect('starup', target.x, target.y, 34, '#ea580c', 0.5);
      this.spawnFloatText(target.x, target.y - 32, '🥊 STERAK!', '#fb923c', 0.88);
    }

    if (attacker.alive && attacker.omnivamp > 0) {
      const heal = Math.round(finalDmg * attacker.omnivamp);
      if (heal > 0) {
        this.healUnit(attacker, attacker, heal);
        if (attacker.items.includes('hextech_gunblade')) {
          const lowestAlly = this.units
            .filter((u) => u.alive && u.team === attacker.team)
            .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (lowestAlly && lowestAlly.uid !== attacker.uid) {
            this.healUnit(attacker, lowestAlly, Math.round(heal * 0.7));
          }
        }
      }
    }

    const color = type === 'physical' ? '#fb923c' : type === 'magic' ? '#38bdf8' : '#f8fafc';
    // Visceral combat impact sparks / crit shockwave on hit!
    if (isCrit) {
      this.spawnEffect('crit_burst', target.x, target.y - 12, 26, color, 0.28);
    } else if (finalDmg >= 25 && this.effects.length < 40) {
      this.spawnEffect('hit_spark', target.x, target.y - 12, 16, color, 0.2);
    }
    this.spawnFloatText(
      target.x + (this.rng() - 0.5) * 18,
      target.y - 22,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      color,
      isCrit ? 1.1 : 0.85,
      isCrit
    );
    sfx.playHit(isCrit);

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      this.spawnEffect('explosion', target.x, target.y, 28, '#94a3b8', 0.38);

      if (atkRec) atkRec.kills += 1;

      // Blue Buff takedown damage amp!
      if (attacker.alive && attacker.items.includes('blue_buff')) {
        attacker.dmgAmp += 0.1;
      }

      // Pentakill Lightbringer kill attack speed surge!
      const atkTraits = attacker.team === 'player' ? this.playerTraits : this.enemyTraits;
      const pentaLvl = getTraitTierLevel(atkTraits, 'pentakill');
      if (pentaLvl > 0 && attacker.traits.includes('pentakill')) {
        const bonusAS = pentaLvl === 1 ? 1.2 : pentaLvl === 2 ? 1.25 : 1.35;
        attacker.attackSpeed = Math.min(4.2, attacker.attackSpeed * bonusAS);
        attacker.killStacks += 1;
        this.spawnFloatText(attacker.x, attacker.y - 32, 'LIGHTBRINGER!', '#ef4444', 0.8);
      }

      // Track Hyperpop kills for Tristana unlock!
      if (attacker.team === 'player' && getTraitTierLevel(this.playerTraits, 'hyperpop') > 0) {
        this.hyperpopKills += 1;
      }

      // Heartsteel Heart farming on player takedowns!
      if (attacker.team === 'player') {
        const hsLvl = getTraitTierLevel(this.playerTraits, 'heartsteel');
        if (hsLvl > 0) {
          const mult = (hsLvl === 2 ? 2.5 : 1) * (this.playerAugments.has('heartsteel_jackpot') ? 2 : 1);
          const gained = Math.round(20 * mult);
          this.heartsEarned += gained;
          this.spawnFloatText(target.x, target.y - 30, `+${gained} ❤️`, '#fb7185', 0.85);
        }
      }

      const atkAugs = attacker.team === 'player' ? this.playerAugments : this.enemyAugments;
      if (atkAugs.has('thrill_hunt') && attacker.alive) {
        this.healUnit(attacker, attacker, 340);
      }

      // 2-7 Authentic Krug Mechanic: When any Krug dies, all remaining alive Krugs heal to 100% max HP!
      if (target.champId === 'pve_krug') {
        for (const ally of this.units) {
          if (ally.alive && ally.team === target.team && ally.champId === 'pve_krug') {
            ally.hp = ally.maxHp;
            this.spawnEffect('heal', ally.x, ally.y, 46, '#4ade80', 0.65);
            this.spawnFloatText(ally.x, ally.y - 34, '🪨 HỒI ĐẦY MÁU!', '#4ade80', 0.92);
          }
        }
      }

      if (this.isPvE && target.team === 'enemy') {
        this.maybeSpawnLootOrb(target.x, target.y);
      }
    }
  }

  private maybeSpawnLootOrb(x: number, y: number) {
    // Use balanced Hidden Item Bag planned drops if supplied!
    if (this.plannedPvEDrops.length > 0) {
      const remainingEnemies = this.units.filter((u) => u.team === 'enemy' && u.alive).length;
      const toSpawnCount = remainingEnemies === 0 ? this.plannedPvEDrops.length : 1;
      for (let i = 0; i < toSpawnCount && this.plannedPvEDrops.length > 0; i++) {
        const drop = this.plannedPvEDrops.shift()!;
        const angle = i * 2.1 + this.rng() * 0.8;
        const spread = toSpawnCount > 1 ? 18 + i * 8 : 0;
        this.lootOrbs.push({
          id: nextId('orb'),
          x: x + Math.cos(angle) * spread,
          y: y + Math.sin(angle) * spread * 0.65,
          tier: drop.tier,
          rewardType: drop.rewardType,
          goldAmount: drop.goldAmount,
          itemId: drop.itemId,
          champId: drop.champId,
          collected: false,
          spawnTime: this.elapsed,
        });
      }
      return;
    }

    // Fallback when no pre-planned drops exist
    if (this.rng() > 0.58) return;
    const r = this.rng();
    if (r < 0.6) {
      const itemId = COMPONENT_IDS[Math.floor(this.rng() * 8)];
      this.lootOrbs.push({
        id: nextId('orb'),
        x,
        y,
        tier: 'rare',
        rewardType: 'item',
        itemId,
        collected: false,
        spawnTime: this.elapsed,
      });
    } else {
      const goldAmount = 2 + Math.floor(this.rng() * 3);
      this.lootOrbs.push({
        id: nextId('orb'),
        x,
        y,
        tier: 'common',
        rewardType: 'gold',
        goldAmount,
        collected: false,
        spawnTime: this.elapsed,
      });
    }
  }

  private healUnit(source: CombatUnit, target: CombatUnit, amount: number) {
    if (!target.alive || amount <= 0) return;
    const actual = Math.min(target.maxHp - target.hp, amount);
    if (actual <= 0) return;
    target.hp += actual;
    if (target.champId === 'garen') {
      this.garenAccumMap.set(target.uid, (this.garenAccumMap.get(target.uid) || 0) + actual);
    }
    const rec = this.damageMap[source.uid];
    if (rec) rec.healed += actual;
    this.spawnFloatText(target.x, target.y - 24, `+${actual}`, '#4ade80', 0.8);
  }

  private getUnitByUid(uid: string | null): CombatUnit | null {
    if (!uid) return null;
    return this.units.find((u) => u.uid === uid) || null;
  }

  private getEnemiesOf(unit: CombatUnit): CombatUnit[] {
    return this.units.filter((u) => u.alive && u.team !== unit.team);
  }

  private findNearestEnemy(unit: CombatUnit, maxDist = 99): CombatUnit | null {
    let best: CombatUnit | null = null;
    let bestDist = maxDist + 1;
    for (const other of this.units) {
      if (!other.alive || other.team === unit.team) continue;
      const d = hexDistance(unit, other);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  public spawnEffect(
    kind: SpellVfxKind,
    x: number,
    y: number,
    radius: number,
    color: string,
    duration: number,
    x2?: number,
    y2?: number
  ) {
    this.effects.push({
      id: nextId('fx'),
      kind,
      x,
      y,
      x2,
      y2,
      radius,
      color,
      age: 0,
      duration,
    });
  }

  private spawnFloatText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 0.9,
    isCrit = false
  ) {
    this.floatingTexts.push({
      id: nextId('ft'),
      x,
      y,
      vy: -36,
      text,
      color,
      scale,
      age: 0,
      duration: 0.85,
      isCrit,
    });
  }

  private updateVFX(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life += dt;
      if (p.targetUid) {
        const tgt = this.getUnitByUid(p.targetUid);
        if (tgt && tgt.alive) {
          p.targetX = tgt.x;
          p.targetY = tgt.y - 8;
        }
      }
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (dist <= step + 6 || p.life >= p.maxLife) {
        if (p.onHit) p.onHit();
        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].age += dt;
      if (this.effects[i].age >= this.effects[i].duration) {
        this.effects.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      if (ft.age >= ft.duration) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }
}
