import { CHAMPIONS } from '../data/champions';
import { ActiveTraitStatus, OwnedUnit, TraitId, UnlockProgressStats } from '../types/game';
import { getBoardUnits } from './traitsEngine';

export interface UnlockEvalContext {
  ownedUnits: OwnedUnit[];
  activeTraits: ActiveTraitStatus[];
  level: number;
  gold: number;
  unlockedIds: Set<string>;
  stats: UnlockProgressStats;
}

function countDistinctWithTraits(units: OwnedUnit[], targetTraits: TraitId[]): number {
  const set = new Set<string>();
  for (const u of units) {
    const def = CHAMPIONS[u.champId];
    if (def && def.traits.some((t) => targetTraits.includes(t))) {
      set.add(u.champId);
    }
  }
  return set.size;
}

function countStarsWithTraits(units: OwnedUnit[], targetTraits: TraitId[]): number {
  const maxById = new Map<string, number>();
  for (const u of units) {
    const def = CHAMPIONS[u.champId];
    if (def && def.traits.some((t) => targetTraits.includes(t))) {
      maxById.set(u.champId, Math.max(maxById.get(u.champId) || 0, u.stars));
    }
  }
  let sum = 0;
  for (const v of maxById.values()) sum += v;
  return sum;
}

function countItemsOnTraits(units: OwnedUnit[], targetTraits: TraitId[]): number {
  let total = 0;
  for (const u of units) {
    const def = CHAMPIONS[u.champId];
    if (def && def.traits.some((t) => targetTraits.includes(t))) {
      total += u.items.length;
    }
  }
  return total;
}

export function evaluateNewUnlocks(ctx: UnlockEvalContext): string[] {
  const { ownedUnits, activeTraits, level, gold, unlockedIds, stats } = ctx;
  const board = getBoardUnits(ownedUnits);
  const newlyUnlocked: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (!unlockedIds.has(id) && condition) {
      newlyUnlocked.push(id);
    }
  };

  // === 1-COST LOCKED ===
  // Kobuko: Ziggs 2★ holding 1 item
  check(
    'kobuko',
    ownedUnits.some((u) => u.champId === 'ziggs' && u.stars >= 2 && u.items.length >= 1)
  );

  // === 2-COST LOCKED ===
  // Ashe: Beach Pop unit holding 2 items
  check(
    'ashe',
    ownedUnits.some(
      (u) => CHAMPIONS[u.champId]?.traits.includes('beachpop') && u.items.length >= 2
    )
  );
  // Lulu: Hyperpop cast 10 times while active
  check('lulu', stats.hyperpopCasts >= 10);
  // Nasus: 2 items on Classical
  check('nasus', countItemsOnTraits(ownedUnits, ['classical']) >= 2);
  // Renata Glasc: 2 items on Classical or Choreographer
  check('renata', countItemsOnTraits(ownedUnits, ['classical', 'choreographer']) >= 2);
  // Samira: 2 items on Classical, Renegade or Trickshot
  check('samira', countItemsOnTraits(ownedUnits, ['classical', 'renegade', 'trickshot']) >= 2);
  // Seraphine: 4 rerolls before 2-4
  check('seraphine', stats.rerollsBeforeStage2_4 >= 4);
  // Tristana: 5 kills with Hyperpop active
  check('tristana', stats.hyperpopKills >= 5);

  // === 3-COST LOCKED ===
  // Evelynn: 3 distinct K/DA or Renegade on board
  check('evelynn', countDistinctWithTraits(board, ['kda', 'renegade']) >= 3);
  // Galio: Lv7 + active Bodyguard/Juggernaut/Frontman
  check(
    'galio',
    level >= 7 &&
      activeTraits.some(
        (t) =>
          t.activeBreakpoint !== null &&
          (['bodyguard', 'juggernaut', 'frontman'] as TraitId[]).includes(t.trait.id)
      )
  );
  // Syndra: 4 star levels of Beach Pop or Choreographer
  check('syndra', countStarsWithTraits(board, ['beachpop', 'choreographer']) >= 4);
  // Tibbers: Annie 2★ holding 1 item
  check(
    'tibbers',
    ownedUnits.some((u) => u.champId === 'annie' && u.stars >= 2 && u.items.length >= 1)
  );

  // === 4-COST LOCKED ===
  // Alistar: Lv7 + Vest/Armor item on Caster or Marksman
  check(
    'alistar',
    level >= 7 &&
      ownedUnits.some((u) => {
        const def = CHAMPIONS[u.champId];
        return (
          def &&
          (def.role.includes('Caster') || def.role.includes('Marksman')) &&
          u.items.some((it) => ['vest', 'bramble_vest', 'sunfire_cape', 'frozen_heart', 'titan_resolve'].includes(it))
        );
      })
  );
  // Alune: Lv7 + 4 distinct Heartsteel or Prodigy
  check('alune', level >= 7 && countDistinctWithTraits(board, ['heartsteel', 'prodigy']) >= 4);
  // Jinx: Lv7 + 3 items on Ionic Spark or Hitmaker
  check('jinx', level >= 7 && countItemsOnTraits(ownedUnits, ['ionicspark', 'hitmaker']) >= 3);
  // Kayle: Lv7 + 4 distinct Pentakill or Swiftstriker
  check('kayle', level >= 7 && countDistinctWithTraits(board, ['pentakill', 'swiftstriker']) >= 4);
  // Thresh: Classical captivate 275s or 4 Classical active
  check(
    'thresh',
    stats.classicalCaptivateSec >= 275 || countDistinctWithTraits(board, ['classical']) >= 4
  );
  // Vayne: Lv7 + 5 star levels of Rock or Trickshot
  check('vayne', level >= 7 && countStarsWithTraits(board, ['rock', 'trickshot']) >= 5);
  // Wukong: 25,000 team dmg with Xayah on board
  check('wukong', stats.xayahTeamDamage >= 25000);
  // Yasuo: Lv7 + 6 star levels of True Damage or Slayer
  check('yasuo', level >= 7 && countStarsWithTraits(board, ['truedamage', 'slayer']) >= 6);
  // Zac: Lv7 + 5 distinct Beach Pop or Juggernaut
  check('zac', level >= 7 && countDistinctWithTraits(board, ['beachpop', 'juggernaut']) >= 5);

  // === 5-COST LOCKED (Mutually Exclusive Akali K/DA vs True Damage!) ===
  const kdaStars = countStarsWithTraits(board, ['kda']);
  if (!unlockedIds.has('akali_td') && !newlyUnlocked.includes('akali_td')) {
    check('akali_kda', kdaStars >= 12);
  }
  if (!unlockedIds.has('akali_kda') && !newlyUnlocked.includes('akali_kda')) {
    check('akali_td', stats.trueDamageBling >= 320);
  }
  // Aphelios: Alune or Yone 2★
  check(
    'aphelios',
    ownedUnits.some((u) => (u.champId === 'alune' || u.champId === 'yone') && u.stars >= 2)
  );
  // Gwen: 250 Ionic Spark cheers (or 5 distinct Ionic Spark)
  check('gwen', stats.ionicFanCheers >= 250 || countDistinctWithTraits(board, ['ionicspark']) >= 5);
  // Janna: 25 interest earned with Xayah on board
  check('janna', stats.xayahInterestEarned >= 25);
  // Lee Sin: 40 player damage dealt with Xayah on board
  check('leesin', stats.xayahPlayerDamage >= 40);
  // Mordekaiser: 9 star levels of Pentakill
  check('mordekaiser', countStarsWithTraits(board, ['pentakill']) >= 9);
  // Pyke: Lv7 + 85 gold
  check('pyke', level >= 7 && gold >= 85);
  // Taliyah: Beach Pop unit of costs 1, 2, 3, 4 on board
  const bpCosts = new Set(
    board
      .filter((u) => CHAMPIONS[u.champId]?.traits.includes('beachpop'))
      .map((u) => CHAMPIONS[u.champId].cost)
  );
  check('taliyah', bpCosts.has(1) && bpCosts.has(2) && bpCosts.has(3) && bpCosts.has(4));
  // Teemo: 900 Hype or 4 distinct Hyperpop
  check('teemo', stats.hyperpopHype >= 900 || countDistinctWithTraits(board, ['hyperpop']) >= 4);
  // Vladimir: Lv8 + only 1 unit in front 2 rows (rows 4..5)
  const frontTwoCount = board.filter(
    (u) => u.location.type === 'board' && (u.location.row === 4 || u.location.row === 5)
  ).length;
  check('vladimir', level >= 8 && board.length >= 4 && frontTwoCount === 1);

  // === 7-COST LOCKED ===
  // Baron Nashor: 60,000 dmg with Malzahar or Malzahar 3★
  check(
    'baron_nashor',
    stats.malzaharDamage >= 60000 ||
      ownedUnits.some((u) => u.champId === 'malzahar' && u.stars >= 3)
  );
  // Rakan: Lv8 + 4 win streak or 3 loss streak
  check('rakan', level >= 8 && (stats.winStreakMax >= 4 || stats.lossStreakMax >= 3));
  // Smeech: Lv9 + 9 non-unique active traits
  const nonUniqueActive = activeTraits.filter(
    (t) => t.activeBreakpoint !== null && t.trait.kind !== 'solo'
  ).length;
  check('smeech', level >= 9 && nonUniqueActive >= 9);
  // Sona: Lv10 or 20 Collab inspired
  check('sona', level >= 10 || stats.collabInspired >= 20);

  return newlyUnlocked;
}
