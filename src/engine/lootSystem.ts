import { PLAYABLE_CHAMPIONS } from '../data/champions';
import {
  BASE_COMPONENT_IDS,
  COMPLETED_ITEMS,
  EMBLEM_COMPONENT_IDS,
  EMBLEM_ITEMS,
} from '../data/items';
import { ComponentItemId, ItemId, StageInfo } from '../types/game';

/**
 * Official TFT Set 19 (Patch 19.1) PvE Loot Distribution + Hidden Item Bag (Túi đồ ẩn)!
 * Exact Component Count Probabilities per Stage:
 * - Stage 1 (1-2, 1-3, 1-4): 2 (24.82%), 3 (67.23%), 4 (2.27%), 5 (5.68%)
 * - Stage 2 (2-7 Krugs):     2 (63.98%), 3 (36.02%)
 * - Stage 3 (3-7 Wolves):    2 (4.43%),  3 (52.16%), 4 (40.12%), 5 (3.29%)
 * - Stage 4 (4-7 Raptors):   2 (7.84%),  3 (71.03%), 4 (16.70%), 5 (4.43%) — including 1 Component Anvil!
 */
export interface ItemBagState {
  counts: Record<ComponentItemId, number>;
  pveComponentsDropped: number;
  stage1TargetComponents: number;
  stage1ComponentsDropped: number;
  stage2TargetComponents: number;
  stage3TargetComponents: number;
  stage4TargetComponents: number;
}

export interface PlannedOrbDrop {
  tier: 'common' | 'rare' | 'gold';
  rewardType: 'gold' | 'item' | 'champion' | 'anvil' | 'completed_anvil';
  goldAmount?: number;
  itemId?: ItemId;
  champId?: string;
}

function rollWeighted(entries: Array<[number, number]>): number {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [val, w] of entries) {
    if (r < w) return val;
    r -= w;
  }
  return entries[entries.length - 1][0];
}

export function createInitialItemBag(): ItemBagState {
  const counts = {} as Record<ComponentItemId, number>;
  for (const id of BASE_COMPONENT_IDS) {
    counts[id] = 1;
  }
  counts.spatula = 0;
  counts.pan = 0;

  // Roll match-wide fair Stage 1..4 component schedule using exact Set 19 (19.1) tables!
  const stage1TargetComponents = rollWeighted([
    [2, 24.82],
    [3, 67.23],
    [4, 2.27],
    [5, 5.68],
  ]);
  const stage2TargetComponents = rollWeighted([
    [2, 63.98],
    [3, 36.02],
  ]);
  const stage3TargetComponents = rollWeighted([
    [2, 4.43],
    [3, 52.16],
    [4, 40.12],
    [5, 3.29],
  ]);
  const stage4TargetComponents = rollWeighted([
    [2, 7.84],
    [3, 71.03],
    [4, 16.7],
    [5, 4.43],
  ]);

  return {
    counts,
    pveComponentsDropped: 0,
    stage1TargetComponents,
    stage1ComponentsDropped: 0,
    stage2TargetComponents,
    stage3TargetComponents,
    stage4TargetComponents,
  };
}

/**
 * Draw 1 base component from the hidden Item Bag (refills +1 of every base component when low).
 */
export function drawComponentFromBag(bag: ItemBagState): ComponentItemId {
  let totalRemaining = 0;
  for (const id of BASE_COMPONENT_IDS) {
    totalRemaining += bag.counts[id] || 0;
  }
  if (totalRemaining <= 2) {
    for (const id of BASE_COMPONENT_IDS) {
      bag.counts[id] = (bag.counts[id] || 0) + 1;
      totalRemaining += 1;
    }
  }

  let roll = Math.random() * totalRemaining;
  for (const id of BASE_COMPONENT_IDS) {
    const c = bag.counts[id] || 0;
    if (roll < c) {
      bag.counts[id] = Math.max(0, c - 1);
      return id;
    }
    roll -= c;
  }
  const fallback = BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
  bag.counts[fallback] = Math.max(0, (bag.counts[fallback] || 1) - 1);
  return fallback;
}

function pickRandomChampByCost(minCost: number, maxCost: number): string {
  const pool = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost >= minCost && c.cost <= maxCost);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return chosen ? chosen.id : 'sett';
}

function makeGreyOrb(): PlannedOrbDrop {
  // Hộp Xám: Rơi vàng ít (2–4g) hoặc tướng 1–2 vàng
  if (Math.random() < 0.56) {
    return { tier: 'common', rewardType: 'gold', goldAmount: 2 + Math.floor(Math.random() * 3) };
  }
  return { tier: 'common', rewardType: 'champion', champId: pickRandomChampByCost(1, 2) };
}

function makeBlueOrb(bag: ItemBagState, forceComponent = false): PlannedOrbDrop {
  // Hộp Xanh: Rơi mảnh trang bị thành phần (từ Túi đồ ẩn), Nam Châm, Búa Rèn, hoặc tướng 3 vàng
  if (forceComponent) {
    bag.pveComponentsDropped += 1;
    return { tier: 'rare', rewardType: 'item', itemId: drawComponentFromBag(bag) };
  }
  const r = Math.random();
  if (r < 0.55) {
    bag.pveComponentsDropped += 1;
    return { tier: 'rare', rewardType: 'item', itemId: drawComponentFromBag(bag) };
  }
  if (r < 0.8) {
    return { tier: 'rare', rewardType: 'item', itemId: Math.random() < 0.5 ? 'item_remover' : 'reforger' };
  }
  return { tier: 'rare', rewardType: 'champion', champId: pickRandomChampByCost(3, 3) };
}

function makeGoldOrb(stage: number): PlannedOrbDrop {
  // Hộp Vàng (Hiếm): 13–18 vàng, Ấn Tộc/Hệ, Trang bị Hoàn chỉnh, Xẻng/Chảo Vàng, hoặc tướng 4–5 vàng
  const r = Math.random();
  if (r < 0.24) {
    return { tier: 'gold', rewardType: 'gold', goldAmount: 13 + Math.floor(Math.random() * 6) };
  }
  if (r < 0.46) {
    const emb = EMBLEM_ITEMS[Math.floor(Math.random() * EMBLEM_ITEMS.length)];
    return { tier: 'gold', rewardType: 'item', itemId: emb.id };
  }
  if (r < 0.68) {
    const full = COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)];
    return { tier: 'gold', rewardType: 'item', itemId: full.id };
  }
  if (r < 0.84) {
    const sp = EMBLEM_COMPONENT_IDS[Math.floor(Math.random() * EMBLEM_COMPONENT_IDS.length)];
    return { tier: 'gold', rewardType: 'item', itemId: sp };
  }
  return {
    tier: 'gold',
    rewardType: 'champion',
    champId: pickRandomChampByCost(stage >= 4 ? 4 : 3, stage >= 5 ? 5 : 4),
  };
}

/**
 * Plans exact TFT Set 19 (19.1) PvE Loot Orb drops for each PvE round!
 */
export function planPvELootDrops(
  stageInfo: StageInfo,
  bag: ItemBagState,
  isScuttleParty = false
): PlannedOrbDrop[] {
  if (!stageInfo.isPvE) return [];
  const drops: PlannedOrbDrop[] = [];
  const { stage, round } = stageInfo;

  if (stage === 1) {
    // Stage 1 total across 1-2, 1-3, 1-4 equals exact rolled bag.stage1TargetComponents (2/3/4/5)
    const remaining = Math.max(0, bag.stage1TargetComponents - bag.stage1ComponentsDropped);
    let compThisRound = 0;
    if (round === 2) {
      compThisRound = remaining >= 4 ? 2 : remaining >= 2 ? 1 : remaining;
    } else if (round === 3) {
      compThisRound = remaining >= 3 ? 2 : remaining >= 1 ? 1 : 0;
    } else {
      // 1-4: drop all remaining Stage 1 components
      compThisRound = remaining;
    }

    for (let i = 0; i < compThisRound; i++) {
      bag.stage1ComponentsDropped += 1;
      drops.push(makeBlueOrb(bag, true));
    }

    // Balance Stage 1 resource value: fewer components -> extra Grey orbs (gold/champs)
    const targetOrbsThisRound = round === 4 ? (bag.stage1TargetComponents <= 2 ? 3 : 2) : 2;
    while (drops.length < targetOrbsThisRound) {
      drops.push(makeGreyOrb());
    }
    if (isScuttleParty) {
      drops.push(round === 4 ? makeBlueOrb(bag, false) : makeGreyOrb());
    }
    return drops;
  }

  if (stage === 2 && round === 7) {
    // Stage 2-7 Krugs: exact 2 (63.98%) or 3 (36.02%) components
    for (let i = 0; i < bag.stage2TargetComponents; i++) {
      drops.push(makeBlueOrb(bag, true));
    }
    if (Math.random() < 0.14) drops.push(makeGoldOrb(stage));
    else drops.push(makeGreyOrb());
    if (isScuttleParty) drops.push(makeBlueOrb(bag, false));
    return drops;
  }

  if (stage === 3 && round === 7) {
    // Stage 3-7 Wolves: exact 2 (4.43%), 3 (52.16%), 4 (40.12%), or 5 (3.29%) components
    for (let i = 0; i < bag.stage3TargetComponents; i++) {
      drops.push(makeBlueOrb(bag, true));
    }
    if (Math.random() < 0.2) drops.push(makeGoldOrb(stage));
    else drops.push({ tier: 'rare', rewardType: 'item', itemId: Math.random() < 0.5 ? 'item_remover' : 'reforger' });
    if (isScuttleParty) drops.push(makeGoldOrb(stage));
    return drops;
  }

  if (stage === 4 && round === 7) {
    // Stage 4-7 Raptors: exact 2 (7.84%), 3 (71.03%), 4 (16.70%), or 5 (4.43%) components
    // WHERE 1 OF THEM IS ALWAYS A COMPONENT ANVIL (Đe Trang Bị Thành Phần)!
    const directComps = Math.max(1, bag.stage4TargetComponents - 1);
    for (let i = 0; i < directComps; i++) {
      drops.push(makeBlueOrb(bag, true));
    }
    // Guaranteed Component Anvil Orb!
    bag.pveComponentsDropped += 1;
    drops.push({ tier: 'gold', rewardType: 'anvil' });

    if (Math.random() < 0.25) drops.push(makeGoldOrb(stage));
    else drops.push({ tier: 'rare', rewardType: 'item', itemId: Math.random() < 0.5 ? 'item_remover' : 'reforger' });
    if (isScuttleParty) drops.push(makeGoldOrb(stage));
    return drops;
  }

  // Stage 5-7+ Epic Monsters (Rồng Ngàn Tuổi / Sứ Giả Khe Nứt / Baron Nashor):
  // Guaranteed Completed Item Anvil (Đe Trang Bị Hoàn Chỉnh) + 2 Loot Orbs (Gold or Champions)!
  drops.push({ tier: 'gold', rewardType: 'completed_anvil' });
  drops.push(makeGreyOrb());
  drops.push(
    Math.random() < 0.5
      ? { tier: 'gold', rewardType: 'gold', goldAmount: 8 + Math.floor(Math.random() * 6) }
      : { tier: 'rare', rewardType: 'champion', champId: pickRandomChampByCost(4, 5) }
  );
  if (isScuttleParty) {
    drops.push(makeGoldOrb(stage));
  }
  return drops;
}
