import { CHAMPIONS } from '../data/champions';
import { ITEMS } from '../data/items';
import { TRAITS, TRAIT_LIST } from '../data/traits';
import { ActiveTraitStatus, ItemId, OwnedUnit, SpecialTraitState, TraitId } from '../types/game';

export function getUnitEffectiveTraits(
  champId: string,
  stars: 1 | 2 | 3 = 1,
  items: ItemId[] = [],
  special?: SpecialTraitState
): TraitId[] {
  const def = CHAMPIONS[champId];
  if (!def || def.isMonster) return [];
  const set = new Set<TraitId>(def.traits);

  // Seraphine official Set 19 evolution: Indie (1★) -> Rising Star (2★) -> Superstar (3★)
  if (champId === 'seraphine') {
    if (stars >= 2) set.add('risingstar');
    if (stars >= 3) set.add('superstar');
  }

  // Producer (Sona): dynamically gains whichever Band Origin the player selected!
  if (champId === 'sona' && special?.sonaBand) {
    set.add(special.sonaBand);
  }

  // Collab: random group of champions selected at match start share the Collab trait!
  if (special?.collabChampIds?.includes(champId)) {
    set.add('collab');
  }

  // Official Set 19 Emblems (Spatula / Frying Pan) dynamically grant traits!
  for (const it of items) {
    const itDef = ITEMS[it];
    if (itDef?.grantsTrait) {
      set.add(itDef.grantsTrait);
      set.add('mysticalinstrument');
    } else if (itDef?.grantsTeamSize) {
      set.add('mysticalinstrument');
    }
  }

  return Array.from(set);
}

export function computeActiveTraits(
  units: Array<{ champId: string; stars?: 1 | 2 | 3; items?: ItemId[] }>,
  special?: SpecialTraitState
): ActiveTraitStatus[] {
  // Keep highest star copy + union of Emblem items per unique champion ID
  const uniqueMaxStars = new Map<string, number>();
  const uniqueItems = new Map<string, ItemId[]>();

  for (const u of units) {
    const prev = uniqueMaxStars.get(u.champId) || 0;
    const s = u.stars || 1;
    if (s > prev) uniqueMaxStars.set(u.champId, s);
    if (u.items && u.items.length > 0) {
      const existing = uniqueItems.get(u.champId) || [];
      uniqueItems.set(u.champId, [...existing, ...u.items]);
    }
  }

  const counts: Partial<Record<TraitId, number>> = {};
  for (const [cid, stars] of uniqueMaxStars.entries()) {
    const def = CHAMPIONS[cid];
    if (!def || def.isMonster) continue;
    const effectiveTraits = getUnitEffectiveTraits(
      cid,
      stars as 1 | 2 | 3,
      uniqueItems.get(cid) || [],
      special
    );
    for (const t of effectiveTraits) {
      const tDef = TRAITS[t];
      if (!tDef) continue;
      counts[t] = (counts[t] || 0) + (tDef.countByStars ? stars : 1);
    }
  }

  const statuses: ActiveTraitStatus[] = [];
  for (const trait of TRAIT_LIST) {
    const count = counts[trait.id] || 0;
    if (count === 0) continue;

    let activeBreakpoint = null;
    let nextBreakpoint = null;
    for (const bp of trait.breakpoints) {
      if (count >= bp.count) {
        activeBreakpoint = bp;
      } else if (!nextBreakpoint) {
        nextBreakpoint = bp;
      }
    }

    statuses.push({
      trait,
      count,
      activeBreakpoint,
      nextBreakpoint,
    });
  }

  const tierRank: Record<string, number> = {
    prismatic: 4,
    gold: 3,
    silver: 2,
    bronze: 1,
  };
  statuses.sort((a, b) => {
    const ra = a.activeBreakpoint ? tierRank[a.activeBreakpoint.tier] : 0;
    const rb = b.activeBreakpoint ? tierRank[b.activeBreakpoint.tier] : 0;
    if (rb !== ra) return rb - ra;
    if (b.count !== a.count) return b.count - a.count;
    return a.trait.name.localeCompare(b.trait.name);
  });

  return statuses;
}

export function getTraitTierLevel(
  statuses: ActiveTraitStatus[],
  traitId: TraitId
): number {
  const s = statuses.find((st) => st.trait.id === traitId);
  if (!s || !s.activeBreakpoint) return 0;
  const idx = TRAITS[traitId].breakpoints.findIndex(
    (bp) => bp.count === s.activeBreakpoint!.count
  );
  return idx + 1;
}

export function getBoardUnits(units: OwnedUnit[]): OwnedUnit[] {
  return units.filter((u) => u.location.type === 'board');
}

// Accounts for Baron Nashor taking 2 team slots!
export function getBoardUsedSlots(units: OwnedUnit[]): number {
  return units
    .filter((u) => u.location.type === 'board')
    .reduce((sum, u) => sum + (CHAMPIONS[u.champId]?.teamSlots || 1), 0);
}

// Counts +1 Team Cap from every Tactician's Crown / Cape / Shield owned on units OR in item rack!
export function getBonusTeamSlotsFromItems(
  ownedUnits: OwnedUnit[],
  itemInventory: ItemId[]
): number {
  let bonus = 0;
  for (const it of itemInventory) {
    bonus += ITEMS[it]?.grantsTeamSize || 0;
  }
  for (const u of ownedUnits) {
    for (const it of u.items) {
      bonus += ITEMS[it]?.grantsTeamSize || 0;
    }
  }
  return bonus;
}
