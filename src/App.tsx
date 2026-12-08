import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArenaCanvas } from './components/ArenaCanvas';
import { CarouselContestant, CarouselModal } from './components/CarouselModal';
import { LeftSidebar } from './components/LeftSidebar';
import {
  AugmentModal,
  CosmeticsModal,
  GameOverModal,
  GuideModal,
  ItemAnvilModal,
  SurrenderModal,
  TitleScreen,
  UnitInspector,
} from './components/Modals';
import { MultiplayerLobbyModal, ScoutModal } from './components/MultiplayerModals';
import { RightSidebar } from './components/RightSidebar';
import { DraggingSellInfo, ShopDock } from './components/ShopDock';
import { HighTierOverviewModal, TeamPlannerModal } from './components/TeamPlannerModal';
import { TopHud } from './components/TopHud';
import { AUGMENTS } from './data/augments';
import { BOOM_LIST } from './data/cosmetics';
import { CHAMPIONS, CHAMPIONS_BY_COST, PLAYABLE_CHAMPIONS, UNLOCKABLE_CHAMPIONS } from './data/champions';
import {
  BENCH_SIZE,
  calculatePlayerDamage,
  getBaseRoundGold,
  getSellValue,
  getStageInfo,
  getStreakBonus,
  MAX_LEVEL,
  MAX_LEVEL_GUFENG,
  XP_BUY_AMOUNT,
  XP_BUY_COST,
  XP_TO_NEXT,
} from './data/economy';
import {
  ChampionPool,
  copiesForStars,
  createChampionPool,
  getMaxPoolCopies,
  returnToPool,
  rollShopFromPool,
  syncBotRosterDelta,
  takeFromPool,
} from './engine/championPool';
import { rollOpeningEncounter } from './data/encounters';
import {
  BASE_COMPONENT_IDS,
  combineComponents,
  COMPLETED_ITEMS,
  COMPONENT_IDS,
  EMBLEM_ITEMS,
  isComponentItem,
  ITEMS,
} from './data/items';
import { TACTICIANS } from './data/traits';
import { sfx } from './engine/audio';
import { getChampionPortraitSrc } from './engine/portraitGenerator';
import { CombatSimulation } from './engine/combatEngine';
import { BoardLayout, computeBoardLayout } from './engine/hexGrid';
import {
  createInitialBots,
  EnemySpawn,
  generateBotBoard,
  generatePvEWave,
  simulateOtherBotsRound,
} from './engine/lobbyBots';
import {
  createInitialItemBag,
  drawComponentFromBag,
  ItemBagState,
  planPvELootDrops,
} from './engine/lootSystem';
import { MultiplayerController } from './engine/multiplayer';
import {
  computeActiveTraits,
  getBoardUnits,
  getBoardUsedSlots,
  getBonusTeamSlotsFromItems,
  getTraitTierLevel,
} from './engine/traitsEngine';
import { evaluateNewUnlocks } from './engine/unlocks';
import {
  ArenaId,
  AugmentDef,
  AugmentTier,
  BoomId,
  BoomVfxEvent,
  BotPlayer,
  DamageRecord,
  EncounterDef,
  FinisherEvent,
  ItemId,
  LootOrb,
  OwnedUnit,
  RoundPhase,
  ShopSlot,
  SpecialTraitState,
  TacticianId,
  TraitId,
  UnlockProgressStats,
} from './types/game';
import {
  BoardUnitSnapshot,
  LobbyParticipant,
  MatchAssignment,
  MultiplayerRoomState,
} from './types/multiplayer';

let unitSeq = 1;
function makeUnitUid(): string {
  return `unit_${unitSeq++}`;
}

const INITIAL_UNLOCK_STATS: UnlockProgressStats = {
  rerollsBeforeStage2_4: 0,
  hyperpopCasts: 0,
  hyperpopKills: 0,
  hyperpopHype: 0,
  classicalCaptivateSec: 0,
  xayahTeamDamage: 0,
  xayahInterestEarned: 0,
  xayahPlayerDamage: 0,
  trueDamageBling: 0,
  ionicFanCheers: 0,
  malzaharDamage: 0,
  collabInspired: 0,
  winStreakMax: 0,
  lossStreakMax: 0,
};

function createInitialSpecialTraits(): SpecialTraitState {
  // Collab randomly chooses 3 Set 19 champions each match to share the Collab trait!
  const collabPool = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost >= 2 && c.cost <= 4);
  const pickedCollab = [...collabPool]
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((c) => c.id);
  return {
    tdSide: 'A',
    tdBling: 0,
    heartsteelBiases: [],
    illbeatsAtkDecibels: 2,
    sonaBand: 'kda',
    collabChampIds: pickedCollab,
    hyperpopHype: 0,
    hyperpopLevel: 0,
    eightBitScore: 0,
    eightBitTier: 0,
    zeriGothBonusAd: 0,
    rerolledThisRound: false,
    guFengMaxLevel11: false,
  };
}

function pickRandomAugments(
  stage: number,
  augSlotIdx: number,
  ownedIds: string[],
  encounter: EncounterDef | null,
  excludeIds: string[] = []
): AugmentDef[] {
  const overrideTier: AugmentTier | null =
    encounter?.augmentTierOverride?.[augSlotIdx] ?? null;
  const preferredTier: AugmentTier =
    overrideTier ?? (stage === 2 ? 'silver' : stage === 3 ? 'gold' : 'prismatic');

  const available = AUGMENTS.filter(
    (a) =>
      !ownedIds.includes(a.id) &&
      !excludeIds.includes(a.id) &&
      (!a.allowedStages || a.allowedStages.includes(stage))
  );

  const tierMatches = available.filter((a) => a.tier === preferredTier);
  const pool = tierMatches.length >= 3 ? [...tierMatches] : [...available];
  const out: AugmentDef[] = [];
  while (out.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

function toBoardSnapshots(units: OwnedUnit[]): BoardUnitSnapshot[] {
  return units
    .filter((u) => u.location.type === 'board')
    .map((u) => {
      const loc = u.location as { type: 'board'; col: number; row: number };
      return {
        champId: u.champId,
        stars: u.stars,
        col: loc.col,
        row: loc.row,
        items: [...u.items],
      };
    });
}

const INITIAL_MP_STATE: MultiplayerRoomState = {
  roomCode: '',
  myId: '',
  isHost: false,
  maxPlayers: 8,
  fillBots: true,
  started: false,
  connectionStatus: 'idle',
  participants: [],
  chat: [],
  waitingForOthers: false,
  aliveMatchesRemaining: 0,
};

export function App() {
  const initialInviteCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }, []);

  const [gameMode, setGameMode] = useState<'solo' | 'online'>('solo');
  const [mpModalMode, setMpModalMode] = useState<'create' | 'join' | null>(
    initialInviteCode ? 'join' : null
  );
  const [mpState, setMpState] = useState<MultiplayerRoomState>(INITIAL_MP_STATE);
  const [isReadyOnline, setIsReadyOnline] = useState(false);
  const [onlineOpponentName, setOnlineOpponentName] = useState('Quái PvE');
  const [scoutingParticipant, setScoutingParticipant] = useState<LobbyParticipant | null>(null);

  const [phase, setPhase] = useState<RoundPhase>('title');
  const [roundIndex, setRoundIndex] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [prevPlayerHp, setPrevPlayerHp] = useState(100);
  const [lastPlayerDmgTaken, setLastPlayerDmgTaken] = useState(0);
  const [gold, setGold] = useState(8);
  const [freeRerolls, setFreeRerolls] = useState(0);
  const [progression, setProgression] = useState({ level: 1, xp: 0 });
  const level = progression.level;
  const xp = progression.xp;
  const [streak, setStreak] = useState(0);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);

  const [activeEncounter, setActiveEncounter] = useState<EncounterDef | null>(null);
  const [showEncounterIntro, setShowEncounterIntro] = useState(false);
  const [beatDropDone, setBeatDropDone] = useState(false);
  const [starterChampId, setStarterChampId] = useState('sett');

  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => new Set());
  const [pendingUnlockQueue, setPendingUnlockQueue] = useState<string[]>([]);
  const [unlockStats, setUnlockStats] = useState<UnlockProgressStats>(INITIAL_UNLOCK_STATS);

  const championPoolRef = useRef<ChampionPool>(createChampionPool());
  const [shop, setShop] = useState<ShopSlot[]>(() =>
    rollShopFromPool(championPoolRef.current, 1, new Set())
  );
  const [shopLocked, setShopLocked] = useState(false);

  const [ownedUnits, setOwnedUnits] = useState<OwnedUnit[]>([]);
  const [itemInventory, setItemInventory] = useState<ItemId[]>([]);
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);
  const [inspectedEnemy, setInspectedEnemy] = useState<{
    uid?: string;
    champId: string;
    stars: 1 | 2 | 3;
    items: ItemId[];
    name?: string;
  } | null>(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState<number | null>(null);

  const [activeAugments, setActiveAugments] = useState<string[]>([]);
  const [augmentChoices, setAugmentChoices] = useState<AugmentDef[]>([]);
  const [augmentRerollsLeft, setAugmentRerollsLeft] = useState<number[]>([1, 1, 1]);
  const [anvilChoices, setAnvilChoices] = useState<ItemId[]>([]);
  const pendingComponentAnvilsRef = useRef(0);
  const pendingCompletedAnvilsRef = useRef(0);
  const [carouselInfo, setCarouselInfo] = useState<{
    stage: number;
    round: number;
    isOpening: boolean;
  } | null>(null);

  const [selectedTactician, setSelectedTactician] = useState<TacticianId>('pengu');
  const [selectedArena, setSelectedArena] = useState<ArenaId>('celestial_festival');
  const [selectedBoom, setSelectedBoom] = useState<BoomId>('prism_laser');
  const [showCosmetics, setShowCosmetics] = useState(false);
  const [showSurrender, setShowSurrender] = useState(false);
  const [boomVfxEvents, setBoomVfxEvents] = useState<BoomVfxEvent[]>([]);
  const [finisherEvent, setFinisherEvent] = useState<FinisherEvent | null>(null);
  const [heartsteelHearts, setHeartsteelHearts] = useState(0);
  const [heartsteelRoundsLeft, setHeartsteelRoundsLeft] = useState(2);
  const [specialTraits, setSpecialTraits] = useState<SpecialTraitState>(() => createInitialSpecialTraits());

  const [bots, setBots] = useState<BotPlayer[]>(() => createInitialBots(7));
  const [currentOpponentId, setCurrentOpponentId] = useState<string | null>(null);
  const [enemyPreview, setEnemyPreview] = useState<EnemySpawn[]>([]);

  const [timer, setTimer] = useState(35);
  const [maxTimer, setMaxTimer] = useState(35);
  const [prepPaused, setPrepPaused] = useState(false);
  const [gameSpeed, setGameSpeed] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showPlanner, setShowPlanner] = useState(false);
  const [showHighTier, setShowHighTier] = useState(false);
  const [plannedChampIds, setPlannedChampIds] = useState<string[]>([]);

  const [damageRecords, setDamageRecords] = useState<DamageRecord[]>([]);
  const [lootOrbs, setLootOrbs] = useState<LootOrb[]>([]);
  const [roundBanner, setRoundBanner] = useState<{ text: string; sub?: string; color: string } | null>(null);
  const [finalPlacement, setFinalPlacement] = useState<number>(1);
  const [dragUnitState, setDragUnitState] = useState<{ uid: string; overSell: boolean } | null>(null);

  const layoutRef = useRef<BoardLayout>(computeBoardLayout(920, 560));
  const combatSimRef = useRef<CombatSimulation | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const mpCtrlRef = useRef<MultiplayerController | null>(null);
  const itemBagRef = useRef<ItemBagState>(createInitialItemBag());
  const collectedOrbIdsRef = useRef<Set<string>>(new Set());

  const stageInfo = useMemo(() => getStageInfo(roundIndex), [roundIndex]);
  const boardUnits = useMemo(() => getBoardUnits(ownedUnits), [ownedUnits]);
  const usedBoardSlots = useMemo(() => getBoardUsedSlots(ownedUnits), [ownedUnits]);
  const activeTraits = useMemo(
    () => computeActiveTraits(boardUnits, specialTraits),
    [boardUnits, specialTraits]
  );

  const effectiveMaxLevel = specialTraits.guFengMaxLevel11 ? MAX_LEVEL_GUFENG : MAX_LEVEL;
  const bonusCapFromItems = useMemo(
    () => getBonusTeamSlotsFromItems(ownedUnits, itemInventory),
    [ownedUnits, itemInventory]
  );
  const maxBoardUnits =
    level + (activeAugments.includes('cursed_crown') ? 2 : 0) + bonusCapFromItems;
  const maxInterest = activeAugments.includes('hedge_fund') ? 10 : 5;
  const xpPerBuy = XP_BUY_AMOUNT + (activeAugments.includes('level_up') ? 2 : 0);
  // Janna (Lên Cấp Giá Rẻ): Giảm 2 XP cần thiết cho mỗi lần lên cấp trong suốt trận đấu!
  const xpReduction = activeEncounter?.id === 'cheaper_levels' ? 2 : 0;

  const latestRef = useRef({
    ownedUnits,
    activeAugments,
    activeEncounter,
    maxBoardUnits,
    gold,
    level,
    xp,
    streak,
    maxInterest,
    shop,
    shopLocked,
    roundIndex,
    playerHp,
    phase,
    unlockedIds,
    pendingUnlockQueue,
  });
  latestRef.current = {
    ownedUnits,
    activeAugments,
    activeEncounter,
    maxBoardUnits,
    gold,
    level,
    xp,
    streak,
    maxInterest,
    shop,
    shopLocked,
    roundIndex,
    playerHp,
    phase,
    unlockedIds,
    pendingUnlockQueue,
  };

  const showBanner = useCallback((text: string, color: string, sub?: string, ms = 2200) => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setRoundBanner({ text, sub, color });
    bannerTimerRef.current = window.setTimeout(() => {
      setRoundBanner(null);
    }, ms);
  }, []);

  const triggerFinisher = useCallback(
    (victimName: string, isVictoryFinal = false) => {
      const tact = TACTICIANS[selectedTactician];
      sfx.playStarUp(3);
      setFinisherEvent({
        id: `fin_${Date.now()}`,
        tactician: tact,
        victimName,
        isVictoryFinal,
      });
      window.setTimeout(() => setFinisherEvent(null), 2600);
    },
    [selectedTactician]
  );

  const pickAnvilOptions = useCallback((stage: number): ItemId[] => {
    const randBase = () => BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
    const randFull = () => COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;
    const randEmblem = () => EMBLEM_ITEMS[Math.floor(Math.random() * EMBLEM_ITEMS.length)].id;
    const spatOrPan: ItemId = Math.random() < 0.5 ? 'spatula' : 'pan';

    if (stage <= 2) {
      const bases = [...BASE_COMPONENT_IDS].sort(() => Math.random() - 0.5).slice(0, 2);
      const util: ItemId = Math.random() < 0.5 ? 'champ_duplicator' : 'reforger';
      return [spatOrPan, bases[0] || randBase(), bases[1] || randBase(), util];
    }
    const fulls = [...COMPLETED_ITEMS].sort(() => Math.random() - 0.5).slice(0, 2).map((i) => i.id);
    const special: ItemId = Math.random() < 0.45 ? spatOrPan : 'champ_duplicator';
    return [randEmblem(), fulls[0] || randFull(), fulls[1] || randFull(), special];
  }, []);

  // Auto-merge 3-of-a-kind
  const mergeOwnedUnits = useCallback(
    (units: OwnedUnit[]): { nextUnits: OwnedUnit[]; overflowItems: ItemId[]; mergedStar: 2 | 3 | null } => {
      let current = [...units];
      const overflowItems: ItemId[] = [];
      let mergedStar: 2 | 3 | null = null;
      let changed = true;

      while (changed) {
        changed = false;
        const groups = new Map<string, OwnedUnit[]>();
        for (const u of current) {
          if (u.stars >= 3) continue;
          const key = `${u.champId}_${u.stars}`;
          const arr = groups.get(key) || [];
          arr.push(u);
          groups.set(key, arr);
        }

        for (const [, group] of groups.entries()) {
          if (group.length >= 3) {
            group.sort((a, b) => (a.location.type === 'board' ? -1 : 1) - (b.location.type === 'board' ? -1 : 1));
            const [keeper, sac1, sac2] = group;
            const combinedItems: ItemId[] = [...keeper.items, ...sac1.items, ...sac2.items];
            const keptItems = combinedItems.slice(0, 3);
            if (combinedItems.length > 3) overflowItems.push(...combinedItems.slice(3));
            const nextStars = (keeper.stars + 1) as 2 | 3;
            mergedStar = nextStars;

            const upgraded: OwnedUnit = { ...keeper, stars: nextStars, items: keptItems };
            const removedIds = new Set([sac1.uid, sac2.uid]);
            current = current
              .filter((u) => !removedIds.has(u.uid))
              .map((u) => (u.uid === keeper.uid ? upgraded : u));
            changed = true;
            break;
          }
        }
      }

      return { nextUnits: current, overflowItems, mergedStar };
    },
    []
  );

  const grantUnitToBench = useCallback(
    (champId: string, stars: 1 | 2 = 1, items: ItemId[] = []) => {
      const def = CHAMPIONS[champId];
      if (!def) return;
      setOwnedUnits((prev) => {
        const occ = new Set(
          prev
            .filter((u) => u.location.type === 'bench')
            .map((u) => (u.location as { type: 'bench'; slot: number }).slot)
        );
        let free = -1;
        for (let i = 0; i < BENCH_SIZE; i++) {
          if (!occ.has(i)) {
            free = i;
            break;
          }
        }
        if (free === -1) {
          setGold((g) => g + def.cost);
          return prev;
        }
        const added: OwnedUnit = {
          uid: makeUnitUid(),
          champId: def.id,
          stars,
          items,
          location: { type: 'bench', slot: free },
        };
        takeFromPool(championPoolRef.current, def.id, copiesForStars(stars));
        const { nextUnits } = mergeOwnedUnits([...prev, added]);
        return nextUnits;
      });
    },
    [mergeOwnedUnits]
  );

  const gainXp = useCallback(
    (amount: number) => {
      setProgression((prev) => {
        if (prev.level >= effectiveMaxLevel) return { level: effectiveMaxLevel, xp: 0 };
        let curLvl = prev.level;
        let curXp = prev.xp + amount;
        let leveled = false;
        while (curLvl < effectiveMaxLevel) {
          const need = Math.max(2, (XP_TO_NEXT[curLvl] || 999) - xpReduction);
          if (curXp < need) break;
          curXp -= need;
          curLvl += 1;
          leveled = true;
        }
        if (leveled) sfx.playLevelUp();
        return { level: curLvl, xp: curLvl >= effectiveMaxLevel ? 0 : curXp };
      });
    },
    [effectiveMaxLevel, xpReduction]
  );

  // Gu Feng 4 (Cổ Phong 4): Automatically unlock the Level 11 Scroll!
  useEffect(() => {
    if (phase === 'title' || phase === 'game_over') return;
    if (!specialTraits.guFengMaxLevel11 && getTraitTierLevel(activeTraits, 'gufeng') >= 3) {
      setSpecialTraits((s) => ({ ...s, guFengMaxLevel11: true }));
      sfx.playStarUp(3);
      showBanner('📜 BÍ KÍP CỔ PHONG (GU FENG 4)!', '#10b981', 'Mở khóa giới hạn lên tới CẤP 11!', 2800);
    }
  }, [activeTraits, specialTraits.guFengMaxLevel11, phase, showBanner]);

  // LIVE 36-CHAMPION UNLOCK EVALUATOR!
  useEffect(() => {
    if (phase === 'title' || phase === 'game_over') return;
    const newly = evaluateNewUnlocks({
      ownedUnits,
      activeTraits,
      level,
      gold,
      unlockedIds,
      stats: unlockStats,
    });
    if (newly.length > 0) {
      setUnlockedIds((prev) => {
        const next = new Set(prev);
        newly.forEach((id) => next.add(id));
        return next;
      });
      setPendingUnlockQueue((prev) => [...prev, ...newly]);
      const names = newly.map((id) => CHAMPIONS[id]?.name || id).join(', ');
      sfx.playStarUp(3);
      showBanner(
        `🔓 MỞ KHÓA: ${names.toUpperCase()}!`,
        '#4ade80',
        'Đảm bảo xuất hiện ở cửa hàng lượt kế tiếp!',
        2800
      );
    }
  }, [phase, ownedUnits, activeTraits, level, gold, unlockedIds, unlockStats, showBanner]);

  const autoDeployUnits = useCallback((units: OwnedUnit[], cap: number): OwnedUnit[] => {
    let deployUnits = [...units];
    let usedSlots = getBoardUsedSlots(deployUnits);
    if (usedSlots < cap) {
      const benchList = deployUnits.filter((u) => u.location.type === 'bench' && !u.lockedUntilStage);
      const occupiedBoard = new Set(
        deployUnits
          .filter((u) => u.location.type === 'board')
          .map((u) => {
            const loc = u.location as { type: 'board'; col: number; row: number };
            return `${loc.col},${loc.row}`;
          })
      );
      for (const bUnit of benchList) {
        const need = CHAMPIONS[bUnit.champId]?.teamSlots || 1;
        if (usedSlots + need > cap) continue;
        let placed = false;
        for (let row = 4; row <= 7 && !placed; row++) {
          for (let col = 0; col < 7 && !placed; col++) {
            if (!occupiedBoard.has(`${col},${row}`)) {
              occupiedBoard.add(`${col},${row}`);
              deployUnits = deployUnits.map((u) =>
                u.uid === bUnit.uid ? { ...u, location: { type: 'board', col, row } } : u
              );
              usedSlots += need;
              placed = true;
            }
          }
        }
      }
    }
    return deployUnits;
  }, []);

  // Helper to apply Opening Encounter at Stage 1-1 (round 1-1 starts with ONLY 1 champion from Carousel unless Encounter grants bonus chess!)
  const initMatchWithEncounter = useCallback((encounter: EncounterDef, autoPlaceSingleStarter = false) => {
    itemBagRef.current = createInitialItemBag();
    const randComp = () => drawComponentFromBag(itemBagRef.current);
    const randFull = () => COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;

    const unlocked1Costs = CHAMPIONS_BY_COST[1].filter((c) => !c.locked);
    const unlocked2Costs = CHAMPIONS_BY_COST[2].filter((c) => !c.locked);
    const unlocked3Costs = CHAMPIONS_BY_COST[3].filter((c) => !c.locked);
    const unlocked5Costs = CHAMPIONS_BY_COST[5].filter((c) => !c.locked);

    let startChamp = unlocked1Costs[Math.floor(Math.random() * unlocked1Costs.length)]?.id || 'sett';
    let startStars: 1 | 2 = 1;
    const initItems: ItemId[] = [];
    const initUnits: OwnedUnit[] = [];

    if (encounter.id === 'two_cost_start') {
      startChamp = unlocked2Costs[Math.floor(Math.random() * unlocked2Costs.length)].id;
    } else if (encounter.id === 'three_cost_start') {
      startChamp = unlocked3Costs[Math.floor(Math.random() * unlocked3Costs.length)].id;
    } else if (encounter.id === 'upgraded_start') {
      startChamp = unlocked1Costs[Math.floor(Math.random() * unlocked1Costs.length)].id;
      startStars = 2;
    } else if (encounter.id === 'component_anvils') {
      // Jinx grants 2 real Component Anvils!
      pendingComponentAnvilsRef.current += 2;
    } else if (encounter.id === 'emblem_ensemble') {
      initItems.push(randComp(), randComp(), Math.random() < 0.5 ? 'spatula' : 'pan');
    } else if (encounter.id === 'completed_item_anvil') {
      initItems.push(randFull());
    } else if (encounter.id === 'star_attraction' && unlocked5Costs.length > 0) {
      // Lee Sin: grants a random 5-cost holding a recommended completed item, LOCKED on bench until Round 4-6!
      const fiveDef = unlocked5Costs[Math.floor(Math.random() * unlocked5Costs.length)];
      const recItem: ItemId = fiveDef.role.includes('Tank')
        ? 'warmog'
        : fiveDef.role.includes('Magic')
        ? 'spear_of_shojin'
        : 'infinity_edge';
      initUnits.push({
        uid: makeUnitUid(),
        champId: fiveDef.id,
        stars: 1,
        items: [recItem],
        location: { type: 'bench', slot: 0 },
        lockedUntilStage: 4,
        lockedUntilRound: 6,
      });
    } else if (encounter.id === 'prismatic_tour') {
      const shuffled = [...unlocked1Costs].sort(() => Math.random() - 0.5).slice(0, 3);
      startChamp = shuffled[0].id;
      initUnits.push(
        { uid: makeUnitUid(), champId: shuffled[1].id, stars: 1, items: [], location: { type: 'bench', slot: 0 } },
        { uid: makeUnitUid(), champId: shuffled[2].id, stars: 1, items: [], location: { type: 'bench', slot: 1 } }
      );
    }

    if (autoPlaceSingleStarter) {
      initUnits.unshift({
        uid: makeUnitUid(),
        champId: startChamp,
        stars: startStars,
        items: [],
        location: { type: 'board', col: 3, row: 4 },
      });
    }

    for (const u of initUnits) {
      takeFromPool(championPoolRef.current, u.champId, copiesForStars(u.stars));
    }

    setActiveEncounter(encounter);
    setBeatDropDone(false);
    setStarterChampId(startChamp);
    setUnlockedIds(new Set());
    setPendingUnlockQueue([]);
    setUnlockStats(INITIAL_UNLOCK_STATS);
    setFreeRerolls(encounter.id === 'reroll_subscription' ? 3 : 0);
    setOwnedUnits(initUnits);
    setItemInventory(initItems.slice(0, 10));
  }, []);

  // === INITIALIZE WEBRTC MULTIPLAYER CONTROLLER ===
  const ensureMpController = useCallback(() => {
    if (mpCtrlRef.current) return mpCtrlRef.current;

    const ctrl = new MultiplayerController({
      onRoomState: (nextState) => {
        setMpState(nextState);
        const me = nextState.participants.find((p) => p.id === nextState.myId);
        if (me && nextState.started) setPlayerHp(me.hp);
      },

      onRoundStart: (rIdx, nextPhase, prepDuration, preview, participants) => {
        const st = latestRef.current;
        const info = getStageInfo(rIdx);
        setGameMode('online');
        setMpModalMode(null);
        setRoundIndex(rIdx);
        setLootOrbs([]);
        setIsReadyOnline(false);
        setCurrentOpponentId(preview.opponentId);
        setOnlineOpponentName(preview.opponentName);
        setEnemyPreview(preview.enemyUnits);

        if (rIdx === 0) {
          const enc = rollOpeningEncounter();
          championPoolRef.current = createChampionPool();
          setPlayerHp(100);
          setPrevPlayerHp(100);
          setGold(2);
          setProgression({ level: 1, xp: 0 });
          setStreak(0);
          setWins(0);
          setLosses(0);
          setActiveAugments([]);
          setHeartsteelHearts(0);
          setHeartsteelRoundsLeft(2);
          setSelectedUnitUid(null);
          setSelectedItemIndex(null);
          setDamageRecords([]);
          setShopLocked(false);
          initMatchWithEncounter(enc, true);
          setShop(rollShopFromPool(championPoolRef.current, 1, new Set(), [], []));
          showBanner(
            `${enc.icon} KỲ NGỘ: ${enc.name.toUpperCase()}`,
            enc.accentColor,
            enc.description,
            3200
          );
        } else {
          const baseGold = getBaseRoundGold(info.stage, info.round);
          const streakGold = getStreakBonus(st.streak);
          setGold((curG) => {
            const interestGold = Math.min(st.maxInterest, Math.floor(curG / 10));
            return curG + baseGold + interestGold + streakGold;
          });

          let projectedLevel = st.level;
          if (st.level < MAX_LEVEL && st.xp + 2 >= XP_TO_NEXT[st.level]) {
            projectedLevel = st.level + 1;
          }
          gainXp(2);

          if (!st.shopLocked) {
            const guaranteed = st.pendingUnlockQueue.slice(0, 2);
            if (guaranteed.length > 0) setPendingUnlockQueue((q) => q.slice(guaranteed.length));
            setShop(rollShopFromPool(championPoolRef.current, projectedLevel, st.unlockedIds, guaranteed, st.shop));
          } else {
            setShopLocked(false);
          }
        }

        setTimer(prepDuration);
        setMaxTimer(prepDuration);

        const me = participants.find((p) => p.id === ctrl.state.myId);
        if (me?.eliminated) {
          setPhase('prep');
          return;
        }

        if (nextPhase === 'augment' && st.activeAugments.length < 3) {
          const picks = pickRandomAugments(info.stage, st.activeAugments.length, st.activeAugments, st.activeEncounter);
          const perSlot = st.activeEncounter?.id === 'scouting_party' ? 2 : 1;
          setAugmentChoices(picks);
          setAugmentRerollsLeft([perSlot, perSlot, perSlot]);
          setPhase('augment');
        } else if (info.isCarouselRound) {
          setCarouselInfo({ stage: info.stage, round: info.round, isOpening: false });
          setPhase('carousel');
        } else if (info.isAnvilRound) {
          setAnvilChoices(pickAnvilOptions(info.stage));
          setPhase('anvil');
        } else {
          setPhase('prep');
        }
      },

      onCombatStart: (assignment: MatchAssignment, participants: LobbyParticipant[]) => {
        const st = latestRef.current;
        const me = participants.find((p) => p.id === ctrl.state.myId);
        if (me?.eliminated) {
          setPhase('combat');
          return;
        }

        setSelectedItemIndex(null);
        setCurrentOpponentId(assignment.opponentId);
        setOnlineOpponentName(assignment.opponentName);
        setEnemyPreview(assignment.enemyUnits);

        const deployUnits = autoDeployUnits(st.ownedUnits, st.maxBoardUnits);
        setOwnedUnits(deployUnits);

        const info = getStageInfo(assignment.roundIndex);
        const sim = new CombatSimulation(
          deployUnits,
          assignment.enemyUnits,
          st.activeAugments,
          assignment.isPvE,
          info.stage,
          layoutRef.current,
          assignment.enemyAugments,
          assignment.combatSeed,
          st.level
        );
        combatSimRef.current = sim;
        setDamageRecords(Object.values(sim.damageMap));
        setTimer(45);
        setMaxTimer(45);
        setPhase('combat');

        if (!assignment.isPvE) {
          showBanner(
            `⚔️ VS ${assignment.opponentName.toUpperCase()}`,
            '#f97316',
            assignment.opponentIsGhost ? 'Đấu với Bóng Ma đội hình' : 'Giao tranh PvP trực tiếp!',
            1800
          );
        }
      },

      onTimerSync: (syncedTimer, syncedPhase, remaining) => {
        if (syncedPhase === 'prep') setTimer(syncedTimer);
        setMpState((prev) => ({ ...prev, aliveMatchesRemaining: remaining }));
      },

      onMatchOver: (participants) => {
        const me = participants.find((p) => p.id === ctrl.state.myId);
        const rank = me?.placement || (me && !me.eliminated ? 1 : participants.length);
        setFinalPlacement(rank);
        setPhase('game_over');
        if (rank === 1) sfx.playVictory();
      },
    });

    mpCtrlRef.current = ctrl;
    return ctrl;
  }, [autoDeployUnits, gainXp, initMatchWithEncounter, pickAnvilOptions, showBanner]);

  useEffect(() => {
    return () => {
      mpCtrlRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    if (gameMode !== 'online' || !mpState.started) return;
    if (phase === 'prep' || phase === 'augment' || phase === 'anvil') {
      mpCtrlRef.current?.syncMyBoard(
        toBoardSnapshots(ownedUnits),
        level,
        activeAugments,
        isReadyOnline
      );
    }
  }, [gameMode, mpState.started, phase, ownedUnits, level, activeAugments, isReadyOnline]);

  // === SOLO MODE SETUP ROUND ===
  const setupSoloRound = useCallback(
    (
      nextRoundIdx: number,
      currentBots: BotPlayer[],
      curLevel: number,
      curAugs: string[],
      isLocked: boolean
    ) => {
      const info = getStageInfo(nextRoundIdx);
      const st = latestRef.current;
      const enc = st.activeEncounter;
      setRoundIndex(nextRoundIdx);
      setLootOrbs([]);

      // Stage-based Opening Encounter Triggers!
      if (enc) {
        const randComp = () => COMPONENT_IDS[Math.floor(Math.random() * COMPONENT_IDS.length)];
        const randFull = () => COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;
        if (enc.id === 'gold_subscription' && info.round === 1 && info.stage >= 2) {
          setGold((g) => g + 5);
          showBanner('🪙 GOLD SUBSCRIPTION!', '#facc15', '+5 Vàng thưởng đầu giai đoạn!', 1800);
        } else if (enc.id === 'reroll_subscription' && info.round === 1 && info.stage >= 2) {
          setFreeRerolls((r) => r + 3);
          showBanner('🎲 REROLL SUBSCRIPTION!', '#4ade80', '+3 lượt Đổi Shop miễn phí!', 1800);
        } else if (enc.id === 'gwens_gifts' && info.round === 1 && (info.stage === 2 || info.stage === 3)) {
          setItemInventory((inv) => [...inv, randComp()].slice(0, 10));
          showBanner("✂️ GWEN'S GIFTS!", '#38bdf8', '+1 Mảnh trang bị mới!', 1800);
        } else if (enc.id === 'item_forge' && info.stage === 3 && info.round === 3) {
          setItemInventory((inv) => [...inv, randFull(), randFull()].slice(0, 10));
          showBanner('🔥 ITEM FORGE (ALUNE)!', '#fb7185', '+2 Trang Bị Hoàn Chỉnh!', 2200);
        } else if (enc.id === 'lucky_treasure' && info.stage === 3 && info.round === 5) {
          setItemInventory((inv) => [...inv, randFull()].slice(0, 10));
          setGold((g) => g + 5);
          showBanner('🎁 LUCKY TREASURE (MUNDO)!', '#a855f7', '+1 Trang bị lớn & +5 Vàng!', 2200);
        } else if (enc.id === 'superstar' && nextRoundIdx > 0 && nextRoundIdx % 2 === 0) {
          grantUnitToBench(starterChampId);
        }
      }

      // Unlock any Lee Sin bench-locked 5-cost champion upon reaching Stage 4-6!
      if (info.stage > 4 || (info.stage === 4 && info.round >= 6)) {
        setOwnedUnits((prev) => {
          const hasLocked = prev.some((u) => u.lockedUntilStage);
          if (!hasLocked) return prev;
          sfx.playStarUp(3);
          showBanner(
            '🐉 LEE SIN MỞ KHÓA TƯỚNG 5 VÀNG!',
            '#10b981',
            'Tướng 5 vàng trên Hàng Chờ đã sẵn sàng xuất trận!',
            2600
          );
          return prev.map((u) =>
            u.lockedUntilStage
              ? { ...u, lockedUntilStage: undefined, lockedUntilRound: undefined }
              : u
          );
        });
      }

      if (!isLocked) {
        const guaranteed = st.pendingUnlockQueue.slice(0, 2);
        if (guaranteed.length > 0) setPendingUnlockQueue((q) => q.slice(guaranteed.length));
        setShop(rollShopFromPool(championPoolRef.current, curLevel, st.unlockedIds, guaranteed, st.shop));
      } else {
        setShopLocked(false);
      }

      if (info.isPvE) {
        setCurrentOpponentId(null);
        setEnemyPreview(generatePvEWave(info, enc?.id === 'scuttle_party'));
      } else {
        const aliveBots = currentBots.filter((b) => !b.eliminated);
        if (aliveBots.length === 0) {
          setFinalPlacement(1);
          setPhase('game_over');
          sfx.playVictory();
          return;
        }
        const chosenBot = aliveBots[Math.floor(Math.random() * aliveBots.length)];
        setCurrentOpponentId(chosenBot.id);
        setEnemyPreview(generateBotBoard(chosenBot, info));
      }

      if (info.isAugmentRound && curAugs.length < 3) {
        const picks = pickRandomAugments(info.stage, curAugs.length, curAugs, enc);
        const perSlot = enc?.id === 'scouting_party' ? 2 : 1;
        setAugmentChoices(picks);
        setAugmentRerollsLeft([perSlot, perSlot, perSlot]);
        setPhase('augment');
      } else if (info.isCarouselRound) {
        setCarouselInfo({ stage: info.stage, round: info.round, isOpening: false });
        setPhase('carousel');
      } else if (pendingCompletedAnvilsRef.current > 0) {
        pendingCompletedAnvilsRef.current = Math.max(0, pendingCompletedAnvilsRef.current - 1);
        const completedAnvilPicks = [...COMPLETED_ITEMS]
          .sort(() => Math.random() - 0.5)
          .slice(0, 4)
          .map((i) => i.id);
        setAnvilChoices(completedAnvilPicks);
        setPhase('anvil');
      } else if (info.isAnvilRound || pendingComponentAnvilsRef.current > 0) {
        if (pendingComponentAnvilsRef.current > 0) {
          pendingComponentAnvilsRef.current = Math.max(0, pendingComponentAnvilsRef.current - 1);
        }
        const compAnvilPicks = [...BASE_COMPONENT_IDS].sort(() => Math.random() - 0.5).slice(0, 4);
        setAnvilChoices(compAnvilPicks);
        setPhase('anvil');
      } else {
        const prepDuration = info.stage === 1 ? 35 : 45;
        setTimer(prepDuration);
        setMaxTimer(prepDuration);
        setPrepPaused(false);
        setPhase('prep');
      }
    },
    [grantUnitToBench, pickAnvilOptions, showBanner, starterChampId]
  );

  // Start Solo Game with 1 of 25 Official Patch 19.1 Opening Encounters!
  const startSoloGame = useCallback(() => {
    sfx.playClick();
    mpCtrlRef.current?.destroy();
    mpCtrlRef.current = null;
    setMpState(INITIAL_MP_STATE);
    setGameMode('solo');

    const encounter = rollOpeningEncounter();
    const initialBots = createInitialBots(7);
    championPoolRef.current = createChampionPool();
    syncBotRosterDelta(championPoolRef.current, [], initialBots);
    setBots(initialBots);
    setPlayerHp(100);
    setPrevPlayerHp(100);
    setGold(2);
    // Start at Level 1 (1 champion max on board in Round 1-1/1-2 unless Encounter grants extra chess!)
    setProgression({ level: 1, xp: 0 });
    setStreak(0);
    setWins(0);
    setLosses(0);
    setActiveAugments([]);
    setSelectedUnitUid(null);
    setSelectedItemIndex(null);
    setDamageRecords([]);
    setShopLocked(false);
    setHeartsteelHearts(0);
    setHeartsteelRoundsLeft(2);
    setSpecialTraits(createInitialSpecialTraits());
    setFinisherEvent(null);
    pendingComponentAnvilsRef.current = 0;
    pendingCompletedAnvilsRef.current = 0;
    collectedOrbIdsRef.current.clear();

    initMatchWithEncounter(encounter, true);

    const firstInfo = getStageInfo(0);
    setRoundIndex(0);
    setCurrentOpponentId(null);
    setEnemyPreview(generatePvEWave(firstInfo, encounter.id === 'scuttle_party'));
    setShop(rollShopFromPool(championPoolRef.current, 1, new Set(), [], []));
    setTimer(35);
    setMaxTimer(35);
    setPrepPaused(false);
    // Round 1-1 has NO Carousel — Opening Encounter Artist appears on stage, sets match rules & grants 1 starter champion!
    setCarouselInfo(null);
    setShowEncounterIntro(true);
    setPhase('prep');
  }, [initMatchWithEncounter]);

  const handleCarouselComplete = useCallback(
    (picked: { champId: string; stars: 1 | 2; itemId: ItemId }) => {
      const def = CHAMPIONS[picked.champId];
      const itemDef = ITEMS[picked.itemId];
      const isOpening = Boolean(carouselInfo?.isOpening);

      if (picked.stars === 2) sfx.playStarUp(2);
      else sfx.playBuy();
      if (isOpening) {
        takeFromPool(championPoolRef.current, picked.champId, copiesForStars(picked.stars));
        setStarterChampId(picked.champId);
        setOwnedUnits((prev) => [
          {
            uid: makeUnitUid(),
            champId: picked.champId,
            stars: picked.stars,
            items: itemDef?.grantsTeamSize ? [] : [picked.itemId],
            location: { type: 'board', col: 3, row: 4 },
          },
          ...prev,
        ]);
        if (itemDef?.grantsTeamSize) {
          setItemInventory((inv) => [...inv, picked.itemId].slice(0, 10));
        }
        showBanner(
          `🎠 ĐÃ CHỌN ${def?.name.toUpperCase() || picked.champId} + ${itemDef?.shortName || ''}!`,
          '#facc15',
          'Bắt đầu Vòng 1-2 · Chỉ 1 tướng trên sân (trừ Kỳ Ngộ thêm tướng)',
          2400
        );
      } else {
        // X-4 Carousel: place champion holding its item onto bench (auto-merge 2★/3★!)
        const occupiedBench = new Set(
          ownedUnits
            .filter((u) => u.location.type === 'bench')
            .map((u) => (u.location as { type: 'bench'; slot: number }).slot)
        );
        let freeSlot = -1;
        for (let i = 0; i < BENCH_SIZE; i++) {
          if (!occupiedBench.has(i)) {
            freeSlot = i;
            break;
          }
        }
        const carryItems: ItemId[] = itemDef?.grantsTeamSize ? [] : [picked.itemId];
        if (itemDef?.grantsTeamSize) {
          setItemInventory((inv) => [...inv, picked.itemId].slice(0, 10));
        }
        if (freeSlot === -1) {
          // Bench full -> sell champion for gold & put its item safely in inventory!
          setGold((g) => g + getSellValue(def?.cost || 1, picked.stars));
          if (carryItems.length > 0) {
            setItemInventory((inv) => [...inv, ...carryItems].slice(0, 10));
          }
        } else {
          takeFromPool(championPoolRef.current, picked.champId, copiesForStars(picked.stars));
          const added: OwnedUnit = {
            uid: makeUnitUid(),
            champId: picked.champId,
            stars: picked.stars,
            items: carryItems,
            location: { type: 'bench', slot: freeSlot },
          };
          const { nextUnits, overflowItems } = mergeOwnedUnits([...ownedUnits, added]);
          setOwnedUnits(nextUnits);
          if (overflowItems.length > 0) {
            setItemInventory((inv) => [...inv, ...overflowItems].slice(0, 10));
          }
        }
        // Món Quà Của Gwen (Gwen's Gift): Tặng thêm 1 mảnh trang bị + 1 Kéo đặc biệt (Nam Châm/Búa Rèn) sau 2 vòng đi chợ đầu tiên (2-4 & 3-4)!
        if (
          activeEncounter?.id === 'gwens_gifts' &&
          carouselInfo &&
          (carouselInfo.stage === 2 || carouselInfo.stage === 3)
        ) {
          const gwenComp = drawComponentFromBag(itemBagRef.current);
          const gwenScissors: ItemId = carouselInfo.stage === 2 ? 'item_remover' : 'reforger';
          setItemInventory((inv) => [...inv, gwenComp, gwenScissors].slice(0, 10));
          showBanner(
            `✂️ MÓN QUÀ CỦA GWEN SAU VÒNG ĐI CHỢ ${carouselInfo.stage}-4!`,
            '#38bdf8',
            `Tặng thêm +${ITEMS[gwenComp].name} & +${ITEMS[gwenScissors].name}!`,
            2600
          );
        } else {
          showBanner(
            `🎠 ĐI CHỢ THÀNH CÔNG: ${def?.name.toUpperCase() || ''} + ${itemDef?.name || ''}!`,
            '#facc15',
            'Tướng & trang bị đã vào Hàng Chờ (bán tướng sẽ trả đồ về Kho)',
            2200
          );
        }
      }

      setCarouselInfo(null);
      if (gameMode === 'solo') {
        const prepDuration = isOpening ? 32 : 45;
        setTimer(prepDuration);
        setMaxTimer(prepDuration);
        setPrepPaused(false);
      }
      setPhase('prep');
    },
    [carouselInfo, activeEncounter, ownedUnits, mergeOwnedUnits, gameMode, showBanner]
  );

  const handleBuyChampion = useCallback(
    (slotIdx: number) => {
      const slot = shop[slotIdx];
      if (!slot || slot.purchased) return;
      const def = CHAMPIONS[slot.champId];
      if (!def || gold < def.cost) return;

      const matchingOnes = ownedUnits.filter((u) => u.champId === def.id && u.stars === 1).length;
      const occupiedBench = new Set(
        ownedUnits
          .filter((u) => u.location.type === 'bench')
          .map((u) => (u.location as { type: 'bench'; slot: number }).slot)
      );
      let freeBenchSlot = -1;
      for (let i = 0; i < BENCH_SIZE; i++) {
        if (!occupiedBench.has(i)) {
          freeBenchSlot = i;
          break;
        }
      }

      if (freeBenchSlot === -1 && matchingOnes < 2) {
        showBanner('HÀNG CHỜ ĐÃ ĐẦY!', '#ef4444', 'Hãy bán bớt tướng hoặc đưa lên bàn cờ.', 1500);
        return;
      }

      setGold((g) => g - def.cost);
      setShop((prev) => prev.map((s, i) => (i === slotIdx ? { ...s, purchased: true } : s)));

      const newUnit: OwnedUnit = {
        uid: makeUnitUid(),
        champId: def.id,
        stars: 1,
        items: [],
        location: { type: 'bench', slot: freeBenchSlot === -1 ? 0 : freeBenchSlot },
      };

      const { nextUnits, overflowItems, mergedStar } = mergeOwnedUnits([...ownedUnits, newUnit]);
      setOwnedUnits(nextUnits);
      if (overflowItems.length > 0) {
        setItemInventory((inv) => [...inv, ...overflowItems].slice(0, 10));
      }

      if (mergedStar) {
        sfx.playStarUp(mergedStar);
        showBanner(
          `${def.name.toUpperCase()} LÊN ${mergedStar}★!`,
          mergedStar === 3 ? '#facc15' : '#38bdf8',
          mergedStar === 3 ? 'SỨC MẠNH TỐI THƯỢNG!' : 'Tăng mạnh Máu & Sát thương!',
          1800
        );
      } else {
        sfx.playBuy();
      }
    },
    [shop, gold, ownedUnits, mergeOwnedUnits, showBanner]
  );

  const handleMoveUnit = useCallback(
    (
      uid: string,
      dest: { type: 'board'; col: number; row: number } | { type: 'bench'; slot: number }
    ) => {
      setOwnedUnits((prev) => {
        const unit = prev.find((u) => u.uid === uid);
        if (!unit) return prev;
        if (unit.lockedUntilStage) {
          showBanner(
            `🔒 TƯỚNG ĐANG BỊ KHÓA ĐẾN VÒNG ${unit.lockedUntilStage}-${unit.lockedUntilRound}!`,
            '#facc15',
            'Kỳ Ngộ Lee Sin sẽ tự mở khóa tướng 5 vàng này ở 4-6.',
            1500
          );
          return prev;
        }

        const occupant = prev.find((u) => {
          if (u.uid === uid) return false;
          if (dest.type === 'board' && u.location.type === 'board') {
            return u.location.col === dest.col && u.location.row === dest.row;
          }
          if (dest.type === 'bench' && u.location.type === 'bench') {
            return u.location.slot === dest.slot;
          }
          return false;
        });

        if (dest.type === 'board' && unit.location.type === 'bench') {
          const curUsed = getBoardUsedSlots(prev);
          const adding = CHAMPIONS[unit.champId]?.teamSlots || 1;
          const removing = occupant ? CHAMPIONS[occupant.champId]?.teamSlots || 1 : 0;
          if (curUsed - removing + adding > maxBoardUnits) {
            showBanner(
              `TỐI ĐA ${maxBoardUnits} Ô TƯỚNG!`,
              '#f59e0b',
              adding === 2
                ? 'Baron Nashor chiếm 2 ô đội hình!'
                : 'Mua XP để lên cấp và thêm vị trí trên bàn cờ.',
              1600
            );
            return prev;
          }
        }

        sfx.playClick();
        return prev.map((u) => {
          if (u.uid === uid) return { ...u, location: dest };
          if (occupant && u.uid === occupant.uid) return { ...u, location: unit.location };
          return u;
        });
      });
    },
    [maxBoardUnits, showBanner]
  );

  const handleQuickToggleUnit = useCallback(
    (uid: string) => {
      if (phase === 'combat') return;
      const unit = ownedUnits.find((u) => u.uid === uid);
      if (!unit) return;
      if (unit.lockedUntilStage) {
        showBanner(
          `🔒 TƯỚNG ĐANG BỊ KHÓA ĐẾN VÒNG ${unit.lockedUntilStage}-${unit.lockedUntilRound}!`,
          '#facc15',
          undefined,
          1400
        );
        return;
      }

      if (unit.location.type === 'bench') {
        const used = getBoardUsedSlots(ownedUnits);
        const need = CHAMPIONS[unit.champId]?.teamSlots || 1;
        if (used + need > maxBoardUnits) {
          showBanner(`TỐI ĐA ${maxBoardUnits} Ô TƯỚNG!`, '#f59e0b', 'Mua XP để lên cấp thêm vị trí.', 1500);
          return;
        }
        const def = CHAMPIONS[unit.champId];
        const occupied = new Set(
          ownedUnits
            .filter((u) => u.location.type === 'board')
            .map((u) => {
              const loc = u.location as { type: 'board'; col: number; row: number };
              return `${loc.col},${loc.row}`;
            })
        );
        const rowOrder = def.range <= 2 ? [4, 5, 6, 7] : [7, 6, 5, 4];
        const colOrder = [3, 2, 4, 1, 5, 0, 6];
        for (const r of rowOrder) {
          for (const c of colOrder) {
            if (!occupied.has(`${c},${r}`)) {
              handleMoveUnit(uid, { type: 'board', col: c, row: r });
              return;
            }
          }
        }
      } else {
        const occupiedBench = new Set(
          ownedUnits
            .filter((u) => u.location.type === 'bench')
            .map((u) => (u.location as { type: 'bench'; slot: number }).slot)
        );
        for (let s = 0; s < BENCH_SIZE; s++) {
          if (!occupiedBench.has(s)) {
            handleMoveUnit(uid, { type: 'bench', slot: s });
            return;
          }
        }
        showBanner('HÀNG CHỜ ĐÃ ĐẦY!', '#ef4444', undefined, 1200);
      }
    },
    [phase, ownedUnits, maxBoardUnits, handleMoveUnit, showBanner]
  );

  const handleSellUnit = useCallback(
    (uid: string) => {
      const unit = ownedUnits.find((u) => u.uid === uid);
      if (!unit) return;
      if (unit.lockedUntilStage) {
        showBanner(
          `🔒 KHÔNG THỂ BÁN TƯỚNG ĐANG BỊ KHÓA (${unit.lockedUntilStage}-${unit.lockedUntilRound})!`,
          '#facc15',
          undefined,
          1400
        );
        return;
      }
      if (phase === 'combat' && unit.location.type === 'board') {
        showBanner('KHÔNG THỂ BÁN KHI ĐANG ĐÁNH!', '#ef4444', undefined, 1200);
        return;
      }
      const def = CHAMPIONS[unit.champId];
      const val = getSellValue(def.cost, unit.stars);
      returnToPool(championPoolRef.current, unit.champId, copiesForStars(unit.stars));
      setGold((g) => g + val);
      setOwnedUnits((prev) => prev.filter((u) => u.uid !== uid));
      if (unit.items.length > 0) {
        setItemInventory((inv) => [...inv, ...unit.items].slice(0, 10));
      }
      if (selectedUnitUid === uid) setSelectedUnitUid(null);
      sfx.playSell();
    },
    [ownedUnits, phase, selectedUnitUid, showBanner]
  );

  const handleCombineInventoryItems = useCallback(
    (idxA: number, idxB: number) => {
      if (idxA === idxB) return;
      const itemA = itemInventory[idxA];
      const itemB = itemInventory[idxB];
      if (!itemA || !itemB || !isComponentItem(itemA) || !isComponentItem(itemB)) return;
      const resultId = combineComponents(itemA, itemB);
      if (!resultId) return;

      const lowIdx = Math.min(idxA, idxB);
      const highIdx = Math.max(idxA, idxB);
      setItemInventory((inv) => {
        const next = [...inv];
        next[lowIdx] = resultId;
        next.splice(highIdx, 1);
        return next;
      });
      setSelectedItemIndex(null);
      sfx.playItemCombine();
      const resDef = ITEMS[resultId];
      showBanner(
        `⚒️ GHÉP THÀNH CÔNG: ${resDef.name.toUpperCase()}!`,
        resDef.color || '#facc15',
        `${ITEMS[itemA].shortName} + ${ITEMS[itemB].shortName}`,
        1900
      );
    },
    [itemInventory, showBanner]
  );

  const handleEquipItem = useCallback(
    (itemIdx: number, unitUid: string) => {
      const itemId = itemInventory[itemIdx];
      if (!itemId) return;
      const unit = ownedUnits.find((u) => u.uid === unitUid);
      if (!unit) return;

      // === CONSUMABLE 1: NAM CHÂM HỦY TRANG BỊ (ITEM REMOVER) ===
      if (itemId === 'item_remover') {
        if (phase === 'combat' && unit.location.type === 'board') {
          showBanner('KHÔNG THỂ THÁO ĐỒ KHI TƯỚNG ĐANG ĐÁNH!', '#f59e0b', undefined, 1400);
          return;
        }
        if (unit.items.length === 0) {
          showBanner('TƯỚNG NÀY CHƯA CÓ TRANG BỊ!', '#f59e0b', undefined, 1300);
          return;
        }
        const popped = [...unit.items];
        setOwnedUnits((prev) =>
          prev.map((u) => (u.uid === unitUid ? { ...u, items: [] } : u))
        );
        setItemInventory((inv) => [
          ...inv.filter((_, i) => i !== itemIdx),
          ...popped,
        ].slice(0, 10));
        setSelectedItemIndex(null);
        sfx.playItemCombine();
        showBanner('🧲 ĐÃ THÁO TOÀN BỘ TRANG BỊ!', '#38bdf8', 'Trang bị đã trở về Kho Đồ bên trái', 1600);
        return;
      }

      // === CONSUMABLE 2: BÚA RÈN (REFORGER) ===
      if (itemId === 'reforger') {
        if (phase === 'combat' && unit.location.type === 'board') {
          showBanner('KHÔNG THỂ RÈN ĐỒ KHI TƯỚNG ĐANG ĐÁNH!', '#f59e0b', undefined, 1400);
          return;
        }
        if (unit.items.length === 0) {
          showBanner('TƯỚNG NÀY CHƯA CÓ TRANG BỊ ĐỂ RÈN!', '#f59e0b', undefined, 1300);
          return;
        }
        const reforged: ItemId[] = unit.items.map((oldId) => {
          const oldDef = ITEMS[oldId];
          if (oldDef?.grantsTrait) {
            const others = EMBLEM_ITEMS.filter((e) => e.id !== oldId);
            return (others[Math.floor(Math.random() * others.length)] || EMBLEM_ITEMS[0]).id;
          }
          if (oldDef?.isComponent) {
            const others = BASE_COMPONENT_IDS.filter((c) => c !== oldId);
            return others[Math.floor(Math.random() * others.length)] || 'sword';
          }
          const others = COMPLETED_ITEMS.filter((c) => c.id !== oldId);
          return (others[Math.floor(Math.random() * others.length)] || COMPLETED_ITEMS[0]).id;
        });
        setOwnedUnits((prev) =>
          prev.map((u) => (u.uid === unitUid ? { ...u, items: [] } : u))
        );
        setItemInventory((inv) => [
          ...inv.filter((_, i) => i !== itemIdx),
          ...reforged,
        ].slice(0, 10));
        setSelectedItemIndex(null);
        sfx.playItemCombine();
        showBanner('🔨 ĐÃ RÈN LẠI TRANG BỊ MỚI!', '#f97316', 'Trang bị mới đã vào Kho Đồ bên trái', 1800);
        return;
      }

      // === CONSUMABLE 3: MÁY SAO CHÉP TƯỚNG (CHAMPION DUPLICATOR) ===
      if (itemId === 'champ_duplicator') {
        const def = CHAMPIONS[unit.champId];
        grantUnitToBench(unit.champId, 1);
        setItemInventory((inv) => inv.filter((_, i) => i !== itemIdx));
        setSelectedItemIndex(null);
        sfx.playStarUp(2);
        showBanner(
          `💎 SAO CHÉP ${def?.name.toUpperCase() || unit.champId}!`,
          '#facc15',
          'Đã tạo thêm 1 bản sao 1★ (tự động lên 2★/3★ nếu đủ 3 con)',
          1900
        );
        return;
      }

      if (isComponentItem(itemId)) {
        const existingCompIdx = unit.items.findIndex((it) => isComponentItem(it));
        if (existingCompIdx !== -1) {
          const existingComp = unit.items[existingCompIdx];
          if (isComponentItem(existingComp)) {
            const combined = combineComponents(itemId, existingComp);
            if (combined) {
              setOwnedUnits((prev) =>
                prev.map((u) => {
                  if (u.uid !== unitUid) return u;
                  const nextItems = [...u.items];
                  nextItems.splice(existingCompIdx, 1, combined);
                  return { ...u, items: nextItems };
                })
              );
              // Immediately apply combined item stats & passives to the live fighting unit!
              if ((phase === 'combat' || phase === 'round_end') && combatSimRef.current) {
                if (combatSimRef.current.applyLiveItemEquip(unitUid, combined, existingComp)) {
                  setDamageRecords(Object.values(combatSimRef.current.damageMap).map((r) => ({ ...r })));
                }
              }
              setItemInventory((inv) => inv.filter((_, i) => i !== itemIdx));
              setSelectedItemIndex(null);
              sfx.playItemCombine();
              showBanner(`GHÉP ${ITEMS[combined].name.toUpperCase()}!`, '#facc15', ITEMS[combined].passive, 2200);
              return;
            }
          }
        }
      }

      if (unit.items.length >= 3) {
        showBanner('TƯỚNG ĐÃ ĐỦ 3 TRANG BỊ!', '#ef4444', undefined, 1400);
        return;
      }

      setOwnedUnits((prev) =>
        prev.map((u) => (u.uid === unitUid ? { ...u, items: [...u.items, itemId] } : u))
      );
      // Immediately apply newly equipped item stats & passives to the live fighting unit!
      if ((phase === 'combat' || phase === 'round_end') && combatSimRef.current) {
        if (combatSimRef.current.applyLiveItemEquip(unitUid, itemId)) {
          setDamageRecords(Object.values(combatSimRef.current.damageMap).map((r) => ({ ...r })));
        }
      }
      setItemInventory((inv) => inv.filter((_, i) => i !== itemIdx));
      setSelectedItemIndex(null);
      sfx.playBuy();
    },
    [itemInventory, ownedUnits, phase, grantUnitToBench, showBanner]
  );

  const collectSingleOrb = useCallback(
    (orb: LootOrb): number => {
      // Deduplicate strictly via ref so orbs NEVER get silently skipped or double-opened!
      if (collectedOrbIdsRef.current.has(orb.id)) return 0;
      collectedOrbIdsRef.current.add(orb.id);
      orb.collected = true;
      sfx.playOrbCollect();

      const tierName =
        orb.tier === 'gold' ? 'Hộp Vàng Hiếm' : orb.tier === 'rare' ? 'Hộp Xanh' : 'Hộp Xám';

      if (orb.rewardType === 'gold' && orb.goldAmount) {
        setGold((g) => g + orb.goldAmount!);
        showBanner(`+${orb.goldAmount} VÀNG!`, '#facc15', `Mở từ ${tierName}`, 1400);
        return orb.goldAmount;
      }
      if (orb.rewardType === 'item' && orb.itemId) {
        const itDef = ITEMS[orb.itemId];
        setItemInventory((inv) => [...inv, orb.itemId!].slice(0, 10));
        showBanner(
          `MỞ ${tierName.toUpperCase()}: +${itDef?.name || orb.itemId}!`,
          itDef?.color || '#38bdf8',
          'Trang bị đã vào Kho Đồ bên trái',
          1600
        );
        return 0;
      }
      if (orb.rewardType === 'champion' && orb.champId) {
        const ch = CHAMPIONS[orb.champId];
        grantUnitToBench(orb.champId);
        showBanner(
          `MỞ ${tierName.toUpperCase()}: +${ch?.name.toUpperCase() || orb.champId}!`,
          '#4ade80',
          'Tướng đã vào Hàng Chờ',
          1600
        );
        return 0;
      }
      if (orb.rewardType === 'anvil') {
        if (latestRef.current.phase === 'prep') {
          const picks = [...BASE_COMPONENT_IDS].sort(() => Math.random() - 0.5).slice(0, 4);
          setAnvilChoices(picks);
          setPhase('anvil');
        } else {
          pendingComponentAnvilsRef.current += 1;
          showBanner(
            '⚒️ NHẬN ĐE TRANG BỊ THÀNH PHẦN!',
            '#facc15',
            'Sẽ tự động mở chọn 1 trong 4 mảnh ngay đầu vòng tiếp theo!',
            2000
          );
        }
        return 0;
      }
      if (orb.rewardType === 'completed_anvil') {
        if (latestRef.current.phase === 'prep') {
          const picks = [...COMPLETED_ITEMS]
            .sort(() => Math.random() - 0.5)
            .slice(0, 4)
            .map((i) => i.id);
          setAnvilChoices(picks);
          setPhase('anvil');
        } else {
          pendingCompletedAnvilsRef.current += 1;
          showBanner(
            '⚒️ NHẬN ĐE TRANG BỊ HOÀN CHỈNH!',
            '#facc15',
            'Sẽ tự động mở chọn 1 trong 4 trang bị lớn ngay đầu vòng tiếp theo!',
            2200
          );
        }
        return 0;
      }
      return 0;
    },
    [grantUnitToBench, showBanner]
  );

  const handleCollectOrbById = useCallback(
    (orbId: string) => {
      const simOrb = combatSimRef.current?.lootOrbs.find((o) => o.id === orbId);
      const stateOrb = lootOrbs.find((o) => o.id === orbId);
      const targetOrb = simOrb || stateOrb;
      if (targetOrb) {
        collectSingleOrb(targetOrb);
      }
      if (simOrb) simOrb.collected = true;
      setLootOrbs((prev) => prev.map((o) => (o.id === orbId ? { ...o, collected: true } : o)));
    },
    [lootOrbs, collectSingleOrb]
  );

  const handleReroll = useCallback(() => {
    if (freeRerolls <= 0 && gold < 2) return;
    if (freeRerolls > 0) {
      setFreeRerolls((r) => r - 1);
    } else {
      setGold((g) => g - 2);
    }

    // Track Seraphine unlock (4 rerolls before 2-4!)
    if (stageInfo.stage === 1 || (stageInfo.stage === 2 && stageInfo.round < 4)) {
      setUnlockStats((s) => ({ ...s, rerollsBeforeStage2_4: s.rerollsBeforeStage2_4 + 1 }));
    }

    const guaranteed = pendingUnlockQueue.slice(0, 2);
    if (guaranteed.length > 0) setPendingUnlockQueue((q) => q.slice(guaranteed.length));
    setShop(rollShopFromPool(championPoolRef.current, level, unlockedIds, guaranteed, shop));
    setShopLocked(false);
    setSpecialTraits((s) => ({ ...s, rerolledThisRound: true }));
    sfx.playRoll();
  }, [freeRerolls, gold, level, stageInfo, unlockedIds, pendingUnlockQueue, shop]);

  const handleBuyXp = useCallback(() => {
    if (gold < XP_BUY_COST || level >= effectiveMaxLevel) return;
    setGold((g) => g - XP_BUY_COST);
    gainXp(xpPerBuy);
    sfx.playClick();
  }, [gold, level, effectiveMaxLevel, gainXp, xpPerBuy]);

  // Pick Augment (Hero + Prismatic Tour + Patch 19.1 Standards!)
  const handlePickAugment = useCallback(
    (aug: AugmentDef) => {
      sfx.playAugmentPick();
      const nextAugs = [...activeAugments, aug.id];
      setActiveAugments(nextAugs);
      const randComp = () => COMPONENT_IDS[Math.floor(Math.random() * COMPONENT_IDS.length)];
      const randFull = () => COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;

      // 7 Hero Augments
      if (aug.heroChampId) {
        grantUnitToBench(aug.heroChampId);
        if (aug.id === 'hero_tibbers_stage') {
          setUnlockedIds((prev) => new Set(prev).add('tibbers'));
          grantUnitToBench('tibbers');
        }
      }
      // 5 Prismatic Tour Quests
      if (aug.id === 'pt_heartsteel') {
        ['kayn', 'sett', 'ezreal'].forEach((c) => grantUnitToBench(c));
        setGold((g) => g + 4);
        setItemInventory((inv) => [...inv, randComp(), randComp()].slice(0, 10));
      } else if (aug.id === 'pt_ionicspark') {
        ['elise', 'annie', 'lux'].forEach((c) => grantUnitToBench(c));
        setGold((g) => g + 4);
        setItemInventory((inv) => [...inv, randComp(), randComp()].slice(0, 10));
      } else if (aug.id === 'pt_kda') {
        ['lillia', 'neeko', 'kaisa'].forEach((c) => grantUnitToBench(c));
        setGold((g) => g + 6);
      } else if (aug.id === 'pt_pentakill') {
        ['olaf', 'gnar', 'karthus'].forEach((c) => grantUnitToBench(c));
        setGold((g) => g + 4);
        setItemInventory((inv) => [...inv, randComp(), randComp()].slice(0, 10));
      } else if (aug.id === 'pt_truedamage') {
        ['kennen', 'qiyana', 'ekko'].forEach((c) => grantUnitToBench(c));
        setItemInventory((inv) => [...inv, randComp(), randComp(), randComp()].slice(0, 10));
      }
      // Economy & Item Augments
      else if (aug.id === 'cognitive_tax') { setGold((g) => g + 6); gainXp(3); }
      else if (aug.id === 'silver_spoon') { gainXp(10); }
      else if (aug.id === 'rolling_for_days') { setFreeRerolls((r) => r + 10); }
      else if (aug.id === 'knowledge_download') { gainXp(24); }
      else if (aug.id === 'epoch') { gainXp(8); setFreeRerolls((r) => r + 3); }
      else if (aug.id === 'money_hungry') { setGold((g) => g + 9); setItemInventory((inv) => [...inv, randComp()].slice(0, 10)); }
      else if (aug.id === 'booster_pack') {
        const fourPool = CHAMPIONS_BY_COST[4].filter((c) => !c.locked);
        const lowPool = CHAMPIONS_BY_COST[2].filter((c) => !c.locked);
        grantUnitToBench(fourPool[Math.floor(Math.random() * fourPool.length)].id);
        grantUnitToBench(lowPool[Math.floor(Math.random() * lowPool.length)].id);
        grantUnitToBench(lowPool[Math.floor(Math.random() * lowPool.length)].id);
        setGold((g) => g + 3);
      }
      else if (aug.id === 'level_up') { gainXp(14); }
      else if (aug.id === 'hedge_fund') { setGold((g) => g + 16); }
      else if (aug.id === 'commerce_core') { setFreeRerolls((r) => r + 14); setGold((g) => g + 4); }
      else if (aug.id === 'money_monsoon') { setGold((g) => g + 7); }
      else if (aug.id === 'iron_assets') { setItemInventory((inv) => [...inv, randComp(), randComp()].slice(0, 10)); setGold((g) => g + 3); }
      else if (aug.id === 'item_grab_bag') { setItemInventory((inv) => [...inv, randFull()].slice(0, 10)); setGold((g) => g + 2); }
      else if (aug.id === 'big_grab_bag') { setItemInventory((inv) => [...inv, randComp(), randComp(), randComp()].slice(0, 10)); setGold((g) => g + 3); }
      else if (aug.id === 'portable_forge') { setItemInventory((inv) => [...inv, randFull(), randFull()].slice(0, 10)); }
      else if (aug.id === 'reroll_exe') { grantUnitToBench('ziggs', 2); setFreeRerolls((r) => r + 6); }
      else if (aug.id === 'radiant_relics') { setItemInventory((inv) => [...inv, randFull(), randFull(), randComp(), randComp()].slice(0, 10)); }
      else if (aug.id === 'the_immortal_journey') { grantUnitToBench('xayah'); setItemInventory((inv) => [...inv, 'spear_of_shojin' as ItemId].slice(0, 10)); setGold((g) => g + 6); }

      showBanner(`ĐÃ CHỌN: ${aug.name.toUpperCase()}`, '#facc15', aug.shortDesc, 2200);
      if (gameMode === 'solo') {
        setTimer(45);
        setMaxTimer(45);
        setPrepPaused(false);
      }
      setPhase('prep');
    },
    [activeAugments, gainXp, grantUnitToBench, showBanner, gameMode]
  );

  const handleRerollAugment = useCallback(
    (slotIndex: number) => {
      if ((augmentRerollsLeft[slotIndex] ?? 0) <= 0) return;
      sfx.playRoll();
      const excludeIds = augmentChoices.map((a) => a.id);
      const candidates = AUGMENTS.filter(
        (a) =>
          !activeAugments.includes(a.id) &&
          !excludeIds.includes(a.id) &&
          (!a.allowedStages || a.allowedStages.includes(stageInfo.stage))
      );
      if (candidates.length === 0) return;
      const replacement = candidates[Math.floor(Math.random() * candidates.length)];
      setAugmentChoices((prev) => prev.map((a, i) => (i === slotIndex ? replacement : a)));
      setAugmentRerollsLeft((prev) => prev.map((n, i) => (i === slotIndex ? n - 1 : n)));
    },
    [augmentChoices, augmentRerollsLeft, activeAugments, stageInfo.stage]
  );

  const handlePickAnvilItem = useCallback(
    (itemId: ItemId) => {
      sfx.playItemCombine();
      setItemInventory((inv) => [...inv, itemId].slice(0, 10));
      showBanner(`NHẬN ${ITEMS[itemId].name.toUpperCase()}!`, '#38bdf8', 'Đã thêm vào Kho Trang Bị bên trái', 1800);
      if (pendingCompletedAnvilsRef.current > 0) {
        pendingCompletedAnvilsRef.current = Math.max(0, pendingCompletedAnvilsRef.current - 1);
        setAnvilChoices([...COMPLETED_ITEMS].sort(() => Math.random() - 0.5).slice(0, 4).map((i) => i.id));
        return;
      }
      if (pendingComponentAnvilsRef.current > 0) {
        pendingComponentAnvilsRef.current = Math.max(0, pendingComponentAnvilsRef.current - 1);
        setAnvilChoices([...BASE_COMPONENT_IDS].sort(() => Math.random() - 0.5).slice(0, 4));
        return;
      }
      if (gameMode === 'solo') {
        setTimer(45);
        setMaxTimer(45);
        setPrepPaused(false);
      }
      setPhase('prep');
    },
    [showBanner, gameMode]
  );

  const handlePrepAction = useCallback(() => {
    if (gameMode === 'online') {
      sfx.playClick();
      setIsReadyOnline((r) => !r);
      return;
    }

    setSelectedItemIndex(null);
    const deployUnits = autoDeployUnits(ownedUnits, maxBoardUnits);
    setOwnedUnits(deployUnits);

    // TANGO (Twisted Fate) Shop Poker Draw at Combat Start if player rerolled this round!
    const hasTfOnBoard = deployUnits.some(
      (u) => u.location.type === 'board' && u.champId === 'twisted_fate'
    );
    if (hasTfOnBoard && specialTraits.rerolledThisRound) {
      const rankCounts = new Map<number, number>();
      for (const s of shop) {
        const rank = CHAMPIONS[s.champId]?.cost || 1;
        rankCounts.set(rank, (rankCounts.get(rank) || 0) + 1);
      }
      const bestMatch = Math.max(1, ...Array.from(rankCounts.values()));
      if (bestMatch >= 5) {
        const full = COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;
        setItemInventory((inv) => [...inv, full].slice(0, 10));
        setGold((g) => g + 5);
        showBanner('🌹 TANGO NGŨ QUÝ!', '#ef4444', `Hộp Bí Ẩn: +5 Vàng & ${ITEMS[full].name}!`, 2600);
      } else if (bestMatch === 4) {
        const comp = BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
        setItemInventory((inv) => [...inv, comp].slice(0, 10));
        showBanner('🌹 TANGO TỨ QUÝ!', '#ef4444', `Thưởng Mảnh Trang Bị: ${ITEMS[comp].name}!`, 2400);
      } else if (bestMatch === 3) {
        const pool = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost <= 3);
        const picked = pool[Math.floor(Math.random() * pool.length)];
        if (picked) grantUnitToBench(picked.id, 1);
        showBanner('🌹 TANGO BỘ BA!', '#ef4444', `Tặng tướng ${picked?.name || ''} lên Hàng Chờ!`, 2200);
      } else if (bestMatch === 2) {
        setGold((g) => g + 2);
        showBanner('🌹 TANGO ĐÔI!', '#fb7185', '+2 Vàng thưởng bài Tango!', 2000);
      } else {
        setGold((g) => g + 1);
        showBanner('🌹 TANGO LÁ ĐƠN!', '#fb7185', '+1 Vàng thưởng bài Tango!', 1800);
      }
    }
    setSpecialTraits((s) => ({ ...s, rerolledThisRound: false }));

    const plannedDrops = stageInfo.isPvE
      ? planPvELootDrops(stageInfo, itemBagRef.current, activeEncounter?.id === 'scuttle_party')
      : [];

    const sim = new CombatSimulation(
      deployUnits,
      enemyPreview,
      activeAugments,
      stageInfo.isPvE,
      stageInfo.stage,
      layoutRef.current,
      [],
      undefined,
      level,
      specialTraits,
      plannedDrops
    );
    combatSimRef.current = sim;
    setDamageRecords(Object.values(sim.damageMap));
    setTimer(30);
    setMaxTimer(30);
    setPhase('combat');
  }, [gameMode, autoDeployUnits, ownedUnits, maxBoardUnits, enemyPreview, activeAugments, stageInfo, level, specialTraits, shop, grantUnitToBench, showBanner]);

  const finishCombat = useCallback(
    (sim: CombatSimulation) => {
      // Automatically open ALL remaining uncollected PvE orbs cleanly!
      let orbGoldCollected = 0;
      for (const orb of sim.lootOrbs) {
        if (!collectedOrbIdsRef.current.has(orb.id)) {
          orbGoldCollected += collectSingleOrb(orb);
        }
      }
      setLootOrbs([]);

      const playerWon = sim.winner === 'player';
      const survivingEnemies = sim.units.filter((u) => u.team === 'enemy' && u.alive).length;
      const survivingPlayers = sim.units.filter((u) => u.team === 'player' && u.alive).length;
      const cursedMult = activeAugments.includes('cursed_crown') ? 1.6 : 1;
      const baseHpLoss = calculatePlayerDamage(stageInfo.stage, survivingEnemies, stageInfo.isPvE);
      const hpLoss = playerWon
        ? 0
        : stageInfo.isPvE
        ? baseHpLoss
        : Math.round(baseHpLoss * cursedMult);

      // Update live Unlock Progress stats! (PvE rounds do NOT start/break PvP win/loss streak)
      const hasXayah = boardUnits.some((u) => u.champId === 'xayah');
      const nextStreak = stageInfo.isPvE
        ? streak
        : playerWon
        ? streak >= 0
          ? streak + 1
          : 1
        : streak <= 0
        ? streak - 1
        : -1;
      setUnlockStats((prev) => ({
        ...prev,
        hyperpopCasts: prev.hyperpopCasts + sim.hyperpopCasts,
        hyperpopKills: prev.hyperpopKills + sim.hyperpopKills,
        hyperpopHype: prev.hyperpopHype + sim.hyperpopCasts * 45 + sim.hyperpopKills * 60,
        classicalCaptivateSec: prev.classicalCaptivateSec + Math.round(sim.classicalCaptivateSec * 3),
        xayahTeamDamage: prev.xayahTeamDamage + sim.xayahTeamDmg,
        xayahPlayerDamage: prev.xayahPlayerDamage + (hasXayah && playerWon && !stageInfo.isPvE ? 8 : 0),
        trueDamageBling: prev.trueDamageBling + sim.trueDamageBling,
        ionicFanCheers: prev.ionicFanCheers + sim.ionicCheers,
        malzaharDamage: prev.malzaharDamage + sim.malzaharDmg,
        collabInspired: prev.collabInspired + (getTraitTierLevel(sim.playerTraits, 'collab') > 0 ? 4 : 0),
        winStreakMax: Math.max(prev.winStreakMax, nextStreak > 0 ? nextStreak : 0),
        lossStreakMax: Math.max(prev.lossStreakMax, nextStreak < 0 ? Math.abs(nextStreak) : 0),
      }));

      // Seraphine (Indie): grants 1 free champion after every combat!
      if (boardUnits.some((u) => u.champId === 'seraphine')) {
        const pool = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost <= 3);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) grantUnitToBench(pick.id);
      }

      // Manager trait bonus gold!
      const mgrLvl = getTraitTierLevel(sim.playerTraits, 'manager');
      const mgrGold = mgrLvl > 0 && !stageInfo.isPvE ? [0, 1, 2, 3][mgrLvl] || 1 : 0;
      const monsoonGold = activeAugments.includes('money_monsoon') ? 3 : 0;

      // Heartsteel Heart farming & 2-round Cashout!
      const hsLvl = getTraitTierLevel(sim.playerTraits, 'heartsteel');
      if (hsLvl > 0 && !stageInfo.isPvE) {
        const lossBonus = playerWon ? 16 : 42;
        const mult =
          ([0, 0.6, 1.5, 3, 6, 10][hsLvl] || 1) *
          (activeAugments.includes('pt_heartsteel') ? 2 : 1);
        const totalNewHearts = heartsteelHearts + sim.heartsEarned + Math.round(lossBonus * mult);
        const nextRoundsLeft = heartsteelRoundsLeft - 1;
        if (nextRoundsLeft <= 0) {
          const cashGold = Math.max(4, Math.min(24, Math.round(totalNewHearts / 18)));
          const bonusItem =
            totalNewHearts >= 160
              ? COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id
              : COMPONENT_IDS[Math.floor(Math.random() * COMPONENT_IDS.length)];
          setGold((g) => g + cashGold);
          setItemInventory((inv) => [...inv, bonusItem].slice(0, 10));
          setHeartsteelHearts(0);
          setHeartsteelRoundsLeft(2);
          sfx.playStarUp(3);
          showBanner(
            `❤️ NỔ HŨ HEARTSTEEL (${totalNewHearts} TIM)!`,
            '#fb7185',
            `+${cashGold} Vàng & ${ITEMS[bonusItem].name}!`,
            2600
          );
        } else {
          setHeartsteelHearts(totalNewHearts);
          setHeartsteelRoundsLeft(nextRoundsLeft);
        }
      }

      const winBonusGold = playerWon && !stageInfo.isPvE ? 1 : 0;
      if (playerWon) {
        sfx.playVictory();
        setWins((w) => w + 1);
      } else {
        sfx.playDefeat();
        setLosses((l) => l + 1);
      }
      setStreak(nextStreak);

      // === SPECIAL BAND & SOLO POST-COMBAT PROGRESSION ===
      // 1. True Damage Side A (Win/Gold) vs Side B (Loss/Heal) + Freestyle (Akali TD)
      const tdLvl = getTraitTierLevel(sim.playerTraits, 'truedamage');
      const hasFreestyle = boardUnits.some((u) => u.champId === 'akali_td');
      let tdBonusGold = 0;
      let tdHealHp = 0;
      let tdBlingGain = 0;
      if (!stageInfo.isPvE && (tdLvl > 0 || hasFreestyle)) {
        if (specialTraits.tdSide === 'A') {
          if (playerWon && tdLvl > 0) tdBlingGain += tdLvl >= 2 ? 60 : 30;
          if (hasFreestyle) tdBonusGold += 2;
        } else {
          if (!playerWon && tdLvl > 0) tdBlingGain += tdLvl >= 2 ? 80 : 40;
          if (hasFreestyle) tdHealHp += 2;
        }
      }
      if (tdBonusGold > 0) setGold((g) => g + tdBonusGold);

      // 2. Hyperpop + Hype Man (Teemo) Hype level-up rewards!
      const hyperLvl = getTraitTierLevel(sim.playerTraits, 'hyperpop');
      let hypeGain = 0;
      if (!stageInfo.isPvE && hyperLvl > 0) {
        const hyperStars = boardUnits
          .filter((u) => CHAMPIONS[u.champId]?.traits.includes('hyperpop'))
          .reduce((sum, u) => sum + u.stars, 0);
        const mult = [1, 1, 1.5, 2.2, 3.5][hyperLvl] || 1;
        hypeGain = Math.round((hyperStars * 4 + sim.hyperpopKills * 8 + sim.hyperpopHypeEarned) * mult);
      }

      // 3. 8-Bit (Miss Fortune) High Score milestones!
      const ebThresholds = [5000, 14000, 28000, 48000, 75000, 120000];
      const hypeThresholds = [40, 90, 160, 260, 400, 600, 850];
      setSpecialTraits((prev) => {
        let nextHype = prev.hyperpopHype + hypeGain;
        let nextHypeLvl = prev.hyperpopLevel;
        while (nextHypeLvl < hypeThresholds.length && nextHype >= hypeThresholds[nextHypeLvl]) {
          nextHypeLvl += 1;
          const comp = BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
          setGold((g) => g + 2 + nextHypeLvl);
          setItemInventory((inv) => [...inv, comp].slice(0, 10));
        }

        const nextEbScore = prev.eightBitScore + sim.eightBitDamageEarned;
        let nextEbTier = prev.eightBitTier;
        while (nextEbTier < ebThresholds.length && nextEbScore >= ebThresholds[nextEbTier]) {
          nextEbTier += 1;
          const rewardItem: ItemId =
            nextEbTier >= 3
              ? COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id
              : BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
          setGold((g) => g + 3 + nextEbTier * 2);
          setItemInventory((inv) => [...inv, rewardItem].slice(0, 10));
        }

        return {
          ...prev,
          tdBling: prev.tdBling + tdBlingGain,
          hyperpopHype: nextHype,
          hyperpopLevel: nextHypeLvl,
          eightBitScore: nextEbScore,
          eightBitTier: nextEbTier,
          zeriGothBonusAd: prev.zeriGothBonusAd + sim.zeriGothStolenAd,
        };
      });

      // Fire animated TFT Boom (Chưởng Lực) from winning Tactician into losing Tactician!
      if (!stageInfo.isPvE) {
        const lay = layoutRef.current;
        const dmgDone = playerWon
          ? calculatePlayerDamage(stageInfo.stage, Math.max(1, survivingPlayers), false)
          : hpLoss;
        const enemyBoom = BOOM_LIST[Math.floor(Math.random() * BOOM_LIST.length)].id;
        const bev: BoomVfxEvent = {
          id: `boom_${Date.now()}`,
          boomId: playerWon ? selectedBoom : enemyBoom,
          fromX: playerWon ? lay.playerPedX : lay.enemyPedX,
          fromY: playerWon ? lay.playerPedY - 12 : lay.enemyPedY - 12,
          toX: playerWon ? lay.enemyPedX : lay.playerPedX,
          toY: playerWon ? lay.enemyPedY - 12 : lay.playerPedY - 12,
          damage: dmgDone,
          createdAt: performance.now(),
          durationMs: 1950,
        };
        setBoomVfxEvents((prev) => [...prev.filter((e) => performance.now() - e.createdAt < e.durationMs), bev]);
      }

      if (gameMode === 'online') {
        if (winBonusGold + mgrGold + monsoonGold > 0) setGold((g) => g + winBonusGold + mgrGold + monsoonGold);
        showBanner(
          playerWon ? 'CHIẾN THẮNG!' : 'THẤT BẠI!',
          playerWon ? '#4ade80' : '#ef4444',
          playerWon ? (stageInfo.isPvE ? 'Hạ sạch quái rừng!' : '+1 Vàng thưởng thắng trận') : `Chịu -${hpLoss} HP Linh Thú`,
          2000
        );
        setPhase('round_end');
        mpCtrlRef.current?.reportCombatResult(roundIndex, playerWon, hpLoss, survivingPlayers);
        return;
      }

      // SOLO MODE (apply Freestyle Side B HP heal if active!)
      setLastPlayerDmgTaken(hpLoss);
      setPrevPlayerHp(playerHp);
      const nextHp = Math.min(100, Math.max(0, playerHp - hpLoss + tdHealHp));
      setPlayerHp(nextHp);

      // Beat Drop (Braum) Encounter trigger at <= 40 HP!
      if (activeEncounter?.id === 'beat_drop' && !beatDropDone && nextHp > 0 && nextHp <= 40) {
        setBeatDropDone(true);
        const c1 = COMPONENT_IDS[Math.floor(Math.random() * COMPONENT_IDS.length)];
        const c2 = COMPONENT_IDS[Math.floor(Math.random() * COMPONENT_IDS.length)];
        setGold((g) => g + 8);
        setItemInventory((inv) => [...inv, c1, c2].slice(0, 10));
        showBanner('🥁 BEAT DROP (BRAUM)!', '#60a5fa', '+8 Vàng & +2 Mảnh Trang Bị!', 2500);
      }

      const prevFacedBot = bots.find((b) => b.id === currentOpponentId);
      const nextBots = simulateOtherBotsRound(
        bots,
        stageInfo,
        currentOpponentId,
        playerWon,
        survivingPlayers
      );
      const nextFacedBot = nextBots.find((b) => b.id === currentOpponentId);
      syncBotRosterDelta(championPoolRef.current, bots, nextBots);
      setBots(nextBots);

      const aliveBotsCount = nextBots.filter((b) => !b.eliminated).length;
      if (playerWon && prevFacedBot && !prevFacedBot.eliminated && nextFacedBot?.eliminated) {
        triggerFinisher(prevFacedBot.name, aliveBotsCount === 0);
      }

      if (nextHp <= 0) {
        setFinalPlacement(aliveBotsCount + 1);
        setPhase('game_over');
        return;
      }
      if (aliveBotsCount === 0) {
        triggerFinisher('TOÀN BỘ SÂN KHẤU', true);
        setFinalPlacement(1);
        window.setTimeout(() => setPhase('game_over'), 2200);
        return;
      }

      // Authentic TFT Gold Payout for upcoming round (OP.GG / DTCLMeta):
      // 1-2 (+2), 1-3 (+2), 1-4 (+3), 2-1 (+4), 2-2+ (+5) + Interest (0..5) + Streak (2-4:+1, 5:+2, 6+:+3) + PvP Win (+1 BEFORE interest)
      const nextRoundInfo = getStageInfo(roundIndex + 1);
      const baseGold = getBaseRoundGold(nextRoundInfo.stage, nextRoundInfo.round);
      const goldBeforeInterest = latestRef.current.gold + orbGoldCollected + winBonusGold;
      const interestGold = Math.min(maxInterest, Math.floor(goldBeforeInterest / 10));
      const streakGold = getStreakBonus(nextStreak);
      const totalAdded = baseGold + interestGold + streakGold + winBonusGold + mgrGold + monsoonGold;
      setGold((g) => g + totalAdded);

      if (hasXayah && interestGold > 0) {
        setUnlockStats((s) => ({ ...s, xayahInterestEarned: s.xayahInterestEarned + interestGold }));
      }

      const breakdown = `+${baseGold} Cơ bản · +${interestGold} Lợi tức · +${streakGold} Chuỗi${
        winBonusGold ? ' · +1 Thắng' : ''
      }${mgrGold + monsoonGold > 0 ? ` · +${mgrGold + monsoonGold} Thưởng` : ''} = +${totalAdded}🪙`;
      showBanner(
        playerWon ? 'CHIẾN THẮNG!' : `THẤT BẠI (-${hpLoss} HP)`,
        playerWon ? '#4ade80' : '#ef4444',
        breakdown,
        2400
      );

      let projectedLevel = level;
      if (level < effectiveMaxLevel && xp + 2 >= XP_TO_NEXT[level]) {
        projectedLevel = level + 1;
      }
      gainXp(2);

      // Hold round_end for 3.4s so the winning Tactician's Boom (Chưởng Lực) fires, impacts & celebrates cleanly!
      setPhase('round_end');
      window.setTimeout(() => {
        setupSoloRound(roundIndex + 1, nextBots, projectedLevel, activeAugments, shopLocked);
      }, 3400);
    },
    [
      collectSingleOrb,
      stageInfo,
      activeEncounter,
      activeAugments,
      boardUnits,
      streak,
      grantUnitToBench,
      heartsteelHearts,
      heartsteelRoundsLeft,
      gameMode,
      roundIndex,
      playerHp,
      beatDropDone,
      bots,
      currentOpponentId,
      maxInterest,
      level,
      xp,
      gainXp,
      setupSoloRound,
      shopLocked,
      showBanner,
      triggerFinisher,
      selectedBoom,
      specialTraits,
      effectiveMaxLevel,
    ]
  );

  // Solo Prep countdown timer
  useEffect(() => {
    if (gameMode !== 'solo' || phase !== 'prep' || prepPaused) return;
    const id = window.setInterval(() => {
      setTimer((t) => {
        if (t <= 0.1) {
          window.clearInterval(id);
          handlePrepAction();
          return 0;
        }
        return t - 0.1;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [gameMode, phase, prepPaused, handlePrepAction]);

  // Combat 60 FPS Loop
  useEffect(() => {
    if (phase !== 'combat') return;
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;
    let finishedHandled = false;
    let overtimeAnnounced = false;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const sim = combatSimRef.current;

      if (sim && !finishedHandled) {
        const effSpeed = gameMode === 'online' ? 1 : gameSpeed;
        sim.step(rawDt * effSpeed);
        uiSyncAccum += rawDt;

        if (sim.isOvertime && !overtimeAnnounced) {
          overtimeAnnounced = true;
          setMaxTimer(10);
          showBanner('⚡ HIỆP PHỤ (10s) — TĂNG TỐC!', '#f97316', 'Toàn bộ tướng tăng mạnh Tốc Đánh & Hồi Năng Lượng!', 2200);
        }

        if (uiSyncAccum >= 0.12) {
          uiSyncAccum = 0;
          setTimer(
            sim.isOvertime
              ? Math.max(0, 40 - sim.elapsed)
              : Math.max(0, 30 - sim.elapsed)
          );
          setDamageRecords(Object.values(sim.damageMap).map((r) => ({ ...r })));
          setLootOrbs([...sim.lootOrbs]);
        }

        if (sim.finished) {
          finishedHandled = true;
          setDamageRecords(Object.values(sim.damageMap).map((r) => ({ ...r })));
          finishCombat(sim);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, gameSpeed, gameMode, finishCombat, showBanner]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' || phase === 'game_over' || mpModalMode) return;
      const key = e.key.toLowerCase();
      if (key === 'd') handleReroll();
      else if (key === 'f') handleBuyXp();
      else if (key === 'e' && selectedUnitUid) handleSellUnit(selectedUnitUid);
      else if (key === ' ' && phase === 'prep') {
        e.preventDefault();
        handlePrepAction();
      } else if (key === 'escape') {
        setSelectedItemIndex(null);
        setSelectedUnitUid(null);
        setShowGuide(false);
        setScoutingParticipant(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, mpModalMode, handleReroll, handleBuyXp, handleSellUnit, selectedUnitUid, handlePrepAction]);

  const handleLayoutChange = useCallback((layout: BoardLayout) => {
    layoutRef.current = layout;
  }, []);

  const currentOpponent = bots.find((b) => b.id === currentOpponentId);
  const displayOpponentName =
    gameMode === 'online'
      ? onlineOpponentName
      : currentOpponent
      ? currentOpponent.name
      : 'Quái PvE';
  const displayOpponentHp =
    gameMode === 'online'
      ? mpState.participants.find((p) => p.id === currentOpponentId)?.hp
      : currentOpponent?.hp;
  // Set 19 Adaptive Remix Music: dynamically layers musical stems based on active Origins on board!
  useEffect(() => {
    const activeOriginIds = activeTraits
      .filter((t) => t.activeBreakpoint !== null && t.trait.kind === 'origin')
      .map((t) => t.trait.id);
    const shouldPlay = phase !== 'title' && phase !== 'game_over' && !muted;
    sfx.updateBandRemix(activeOriginIds, shouldPlay);
    return () => {
      if (!shouldPlay) sfx.stopBandRemix();
    };
  }, [activeTraits, phase, muted]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    sfx.muted = next;
    if (next) sfx.stopBandRemix();
    setMuted(next);
  }, [muted]);

  const selectedUnit = ownedUnits.find((u) => u.uid === selectedUnitUid) || null;
  const draggingSellUnit: DraggingSellInfo | null = useMemo(() => {
    if (!dragUnitState) return null;
    const unit = ownedUnits.find((u) => u.uid === dragUnitState.uid);
    if (!unit) return null;
    const def = CHAMPIONS[unit.champId];
    if (!def) return null;
    return {
      uid: unit.uid,
      name: def.name,
      stars: unit.stars,
      sellValue: getSellValue(def.cost, unit.stars),
      cost: def.cost,
      itemCount: unit.items.length,
    };
  }, [dragUnitState, ownedUnits]);

  const handleDragUnitStateChange = useCallback((uid: string | null, overSell: boolean) => {
    setDragUnitState(uid ? { uid, overSell } : null);
  }, []);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#070b14',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <TopHud
        stageInfo={stageInfo}
        phase={phase}
        timer={timer}
        maxTimer={maxTimer}
        playerHp={playerHp}
        opponentName={displayOpponentName}
        activeEncounter={activeEncounter}
        plannedCount={plannedChampIds.length}
        unlockedCount={unlockedIds.size}
        totalUnlockables={UNLOCKABLE_CHAMPIONS.length}
        gameSpeed={gameMode === 'online' ? 1 : gameSpeed}
        muted={muted}
        isOnline={gameMode === 'online'}
        roomCode={mpState.roomCode}
        isReady={isReadyOnline}
        prepPaused={prepPaused}
        onTogglePause={() => setPrepPaused((p) => !p)}
        onToggleSpeed={() => {
          if (gameMode === 'solo') setGameSpeed((s) => (s === 1 ? 2 : 1));
        }}
        onToggleMute={handleToggleMute}
        onStartCombatNow={handlePrepAction}
        onOpenPlanner={() => setShowPlanner(true)}
        onOpenHighTier={() => setShowHighTier(true)}
        onOpenGuide={() => setShowGuide(true)}
        onOpenCosmetics={() => setShowCosmetics(true)}
        onOpenSurrender={() => setShowSurrender(true)}
      />

      <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative' }}>
        <LeftSidebar
          activeTraits={activeTraits}
          boardUnits={boardUnits}
          unlockedIds={unlockedIds}
          heartsteelHearts={heartsteelHearts}
          heartsteelRoundsLeft={heartsteelRoundsLeft}
          specialTraits={specialTraits}
          onToggleTdSide={() =>
            setSpecialTraits((s) => ({ ...s, tdSide: s.tdSide === 'A' ? 'B' : 'A' }))
          }
          onCashoutTdBling={() => {
            if (specialTraits.tdBling < 40) return;
            const goldGain = Math.max(4, Math.round(specialTraits.tdBling / 8));
            const bonusItem: ItemId =
              specialTraits.tdBling >= 100
                ? COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id
                : BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
            setGold((g) => g + goldGain);
            setItemInventory((inv) => [...inv, bonusItem].slice(0, 10));
            setSpecialTraits((s) => ({ ...s, tdBling: 0 }));
            sfx.playStarUp(3);
            showBanner(
              `💿 NỔ HŨ TRUE DAMAGE (${specialTraits.tdBling} BLING)!`,
              '#22d3ee',
              `+${goldGain} Vàng & ${ITEMS[bonusItem].name}!`,
              2400
            );
          }}
          onToggleHeartsteelBias={(champId) => {
            const hsCount = activeTraits.find((t) => t.trait.id === 'heartsteel')?.count || 0;
            const maxB = hsCount >= 5 ? 2 : hsCount >= 3 ? 1 : 0;
            if (maxB <= 0) return;
            setSpecialTraits((s) => {
              if (s.heartsteelBiases.includes(champId)) {
                return { ...s, heartsteelBiases: s.heartsteelBiases.filter((id) => id !== champId) };
              }
              const next = [...s.heartsteelBiases, champId].slice(-maxB);
              return { ...s, heartsteelBiases: next };
            });
          }}
          onChangeIllbeatsAtk={(delta) => {
            const ill = activeTraits.find((t) => t.trait.id === 'illbeats');
            const maxD = ill?.activeBreakpoint ? (ill.count >= 4 ? 10 : ill.count >= 3 ? 7 : 4) : 4;
            setSpecialTraits((s) => ({
              ...s,
              illbeatsAtkDecibels: Math.max(0, Math.min(maxD, s.illbeatsAtkDecibels + delta)),
            }));
          }}
          onChangeSonaBand={(band) => setSpecialTraits((s) => ({ ...s, sonaBand: band }))}
        />

        <main style={{ flex: 1, minWidth: 0, position: 'relative' }}>
          <ArenaCanvas
            phase={phase}
            ownedUnits={ownedUnits}
            enemyPreview={enemyPreview}
            enemyBench={!stageInfo.isPvE ? currentOpponent?.benchRoster || [] : []}
            combatSimRef={combatSimRef}
            lootOrbs={lootOrbs}
            maxBoardUnits={maxBoardUnits}
            gold={gold}
            maxInterest={maxInterest}
            activeAugments={activeAugments}
            selectedUnitUid={selectedUnitUid}
            selectedItemIndex={selectedItemIndex}
            itemInventory={itemInventory}
            playerTactician={selectedTactician}
            selectedArena={selectedArena}
            boomVfxEvents={boomVfxEvents}
            playerHp={playerHp}
            enemyName={displayOpponentName}
            enemyHp={displayOpponentHp}
            finisherEvent={finisherEvent}
            roundBanner={roundBanner}
            onLayoutChange={handleLayoutChange}
            onMoveUnit={handleMoveUnit}
            onQuickToggleUnit={handleQuickToggleUnit}
            onSelectUnit={(uid) => {
              setSelectedUnitUid(uid);
              setInspectedEnemy(null);
            }}
            onSelectItem={setSelectedItemIndex}
            onEquipItem={handleEquipItem}
            onCombineInventoryItems={handleCombineInventoryItems}
            onCollectOrb={handleCollectOrbById}
            onSellUnit={handleSellUnit}
            onInspectEnemy={(en) => {
              setSelectedUnitUid(null);
              setInspectedEnemy(en);
            }}
            onDragUnitStateChange={handleDragUnitStateChange}
          />

          {gameMode === 'online' && phase === 'round_end' && mpState.waitingForOthers && (
            <div
              style={{
                position: 'absolute',
                bottom: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                padding: '7px 16px',
                background: 'rgba(10, 15, 28, 0.94)',
                border: '2px solid #38bdf8',
                color: '#7dd3fc',
                fontSize: 12,
                fontWeight: 700,
                zIndex: 14,
              }}
            >
              ⏳ Đang chờ các cặp đấu khác kết thúc...
              {mpState.aliveMatchesRemaining > 0 && ` (còn ${mpState.aliveMatchesRemaining} người)`}
            </div>
          )}
        </main>

        <RightSidebar
          phase={phase}
          damageRecords={damageRecords}
          bots={bots}
          playerHp={playerHp}
          playerLevel={level}
          playerStreak={streak}
          currentOpponentId={currentOpponentId}
          onlineParticipants={gameMode === 'online' ? mpState.participants : null}
          myParticipantId={mpState.myId}
          onScoutParticipant={(p) => setScoutingParticipant(p)}
          onScoutBot={(bot) => {
            const spawned = generateBotBoard(bot, stageInfo);
            setScoutingParticipant({
              id: bot.id,
              name: bot.name,
              avatarEmoji: bot.avatarEmoji,
              color: bot.color,
              isBot: true,
              isHost: false,
              connected: true,
              ready: true,
              hp: bot.hp,
              maxHp: bot.maxHp,
              level: bot.level,
              streak: bot.streak,
              eliminated: bot.eliminated,
              augments: [],
              board: spawned.map((u) => ({
                champId: u.champId,
                stars: u.stars,
                col: u.col,
                row: u.row,
                items: u.items,
              })),
              bench: bot.benchRoster ? [...bot.benchRoster] : [],
            });
          }}
        />

        {selectedUnit && (
          <UnitInspector
            unit={selectedUnit}
            canSell={phase !== 'combat' || selectedUnit.location.type === 'bench'}
            activeTraits={activeTraits}
            specialTraits={specialTraits}
            playerLevel={level}
            liveUnit={
              phase === 'combat' || phase === 'round_end'
                ? combatSimRef.current?.units.find((cu) => cu.uid === selectedUnit.uid) || null
                : null
            }
            ownedBoardChampIds={new Set(boardUnits.map((u) => u.champId))}
            unlockedIds={unlockedIds}
            onSell={handleSellUnit}
            onClose={() => setSelectedUnitUid(null)}
          />
        )}

        {!selectedUnit && inspectedEnemy && (
          <UnitInspector
            unit={{
              uid: inspectedEnemy.uid || 'enemy_inspect',
              champId: inspectedEnemy.champId,
              stars: inspectedEnemy.stars,
              items: inspectedEnemy.items,
              location: { type: 'board', col: 0, row: 0 },
            }}
            canSell={false}
            isEnemy
            enemyLabel={inspectedEnemy.name}
            activeTraits={activeTraits}
            liveUnit={
              (phase === 'combat' || phase === 'round_end') && inspectedEnemy.uid
                ? combatSimRef.current?.units.find((cu) => cu.uid === inspectedEnemy.uid) || null
                : null
            }
            ownedBoardChampIds={new Set(boardUnits.map((u) => u.champId))}
            unlockedIds={unlockedIds}
            onSell={() => {}}
            onClose={() => setInspectedEnemy(null)}
          />
        )}
      </div>

      <ShopDock
        gold={gold}
        level={level}
        xp={xp}
        streak={streak}
        usedBoardSlots={usedBoardSlots}
        maxBoardUnits={maxBoardUnits}
        maxInterest={maxInterest}
        freeRerolls={freeRerolls}
        shop={shop}
        shopLocked={shopLocked}
        ownedUnits={ownedUnits}
        plannedChampIds={plannedChampIds}
        activeTraits={activeTraits}
        specialTraits={specialTraits}
        draggingSellUnit={draggingSellUnit}
        isDragOverSellZone={Boolean(dragUnitState?.overSell)}
        xpPerBuy={xpPerBuy}
        xpReduction={xpReduction}
        maxLevel={effectiveMaxLevel}
        getPoolCounts={(cid) => ({
          remaining: championPoolRef.current.get(cid) ?? 0,
          max: getMaxPoolCopies(cid),
        })}
        onBuyXp={handleBuyXp}
        onReroll={handleReroll}
        onToggleLock={() => setShopLocked((l) => !l)}
        onBuyChampion={handleBuyChampion}
      />

      {phase === 'title' && (
        <TitleScreen
          selectedTactician={selectedTactician}
          onSelectTactician={setSelectedTactician}
          selectedArena={selectedArena}
          onSelectArena={setSelectedArena}
          selectedBoom={selectedBoom}
          onSelectBoom={setSelectedBoom}
          onStartGame={startSoloGame}
          onOpenCreateRoom={() => setMpModalMode('create')}
          onOpenJoinRoom={() => setMpModalMode('join')}
        />
      )}

      {mpModalMode && !mpState.started && (
        <MultiplayerLobbyModal
          initialMode={mpModalMode}
          initialRoomCode={initialInviteCode}
          roomState={mpState}
          onCreateRoom={(name, maxP, fill) => {
            const ctrl = ensureMpController();
            ctrl.createRoom(name, maxP, fill);
          }}
          onJoinRoom={(code, name) => {
            const ctrl = ensureMpController();
            ctrl.joinRoom(code, name);
          }}
          onUpdateSettings={(maxP, fill) => mpCtrlRef.current?.updateSettings(maxP, fill)}
          onStartMatch={() => mpCtrlRef.current?.startMatch()}
          onSendChat={(text) => mpCtrlRef.current?.sendChat(text)}
          onLeave={() => {
            mpCtrlRef.current?.destroy();
            mpCtrlRef.current = null;
            setMpState(INITIAL_MP_STATE);
            setMpModalMode(null);
          }}
        />
      )}

      {scoutingParticipant && (
        <ScoutModal participant={scoutingParticipant} onClose={() => setScoutingParticipant(null)} />
      )}

      {showPlanner && (
        <TeamPlannerModal
          plannedChampIds={plannedChampIds}
          unlockedIds={unlockedIds}
          onToggleChamp={(cid) =>
            setPlannedChampIds((prev) =>
              prev.includes(cid)
                ? prev.filter((id) => id !== cid)
                : prev.length < 10
                ? [...prev, cid]
                : prev
            )
          }
          onClearAll={() => setPlannedChampIds([])}
          onClose={() => setShowPlanner(false)}
        />
      )}

      {showHighTier && (
        <HighTierOverviewModal unlockedIds={unlockedIds} onClose={() => setShowHighTier(false)} />
      )}

      {phase === 'prep' && showEncounterIntro && activeEncounter && (
        <div
          onClick={() => setShowEncounterIntro(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: `radial-gradient(circle at 50% 45%, ${activeEncounter.accentColor}33 0%, rgba(5, 8, 18, 0.92) 72%)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 92,
            padding: 20,
            cursor: 'pointer',
          }}
        >
          <div
            className="pixel-panel-gold"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 460,
              width: '100%',
              padding: '22px 24px',
              textAlign: 'center',
              borderColor: activeEncounter.accentColor,
              boxShadow: `0 0 42px ${activeEncounter.accentColor}55`,
            }}
          >
            <div className="pixel-font" style={{ fontSize: 11, color: '#94a3b8', marginBottom: 10 }}>
              VÒNG 1-1 · KỲ NGỘ KHAI CUỘC MÙA 19
            </div>

            {activeEncounter.champId && CHAMPIONS[activeEncounter.champId] ? (
              <img
                src={getChampionPortraitSrc(CHAMPIONS[activeEncounter.champId])}
                alt={activeEncounter.championName}
                style={{
                  width: 98,
                  height: 98,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  objectPosition: '70% 24%',
                  border: `3.5px solid ${activeEncounter.accentColor}`,
                  boxShadow: `0 0 28px ${activeEncounter.accentColor}88`,
                  marginBottom: 10,
                }}
              />
            ) : (
              <div
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: '50%',
                  margin: '0 auto 10px',
                  background: 'rgba(15, 23, 42, 0.92)',
                  border: `3px solid ${activeEncounter.accentColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 42,
                }}
              >
                {activeEncounter.icon}
              </div>
            )}

            <div style={{ fontSize: 13, fontWeight: 700, color: '#cbd5e1', marginBottom: 4 }}>
              Nghệ Sĩ Khai Cuộc: <span style={{ color: '#fef08a' }}>{activeEncounter.championName}</span>
            </div>
            <div
              className="pixel-font"
              style={{
                fontSize: 15,
                color: activeEncounter.accentColor,
                marginBottom: 10,
                lineHeight: 1.4,
              }}
            >
              {activeEncounter.icon} {activeEncounter.name.toUpperCase()}
            </div>
            <p style={{ fontSize: 13.5, color: '#f8fafc', lineHeight: 1.5, margin: '0 0 14px' }}>
              {activeEncounter.description}
            </p>
            <div
              style={{
                fontSize: 11.5,
                color: '#7dd3fc',
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #334155',
                borderRadius: 6,
                padding: '7px 10px',
                marginBottom: 16,
              }}
            >
              Đã cấp sẵn 1 tướng khởi đầu trên bàn đấu · Bạn có thể di chuột vào biểu tượng Kỳ Ngộ ở góc trên để xem lại luật bất cứ lúc nào!
            </div>
            <button
              className="pixel-btn pixel-btn-gold"
              onClick={() => {
                setShowEncounterIntro(false);
                // If Jinx granted 2 Component Anvils at 1-1, immediately open the first Anvil right after closing intro!
                if (pendingComponentAnvilsRef.current > 0) {
                  pendingComponentAnvilsRef.current = Math.max(0, pendingComponentAnvilsRef.current - 1);
                  setAnvilChoices([...BASE_COMPONENT_IDS].sort(() => Math.random() - 0.5).slice(0, 4));
                  setPhase('anvil');
                }
              }}
              style={{ padding: '10px 24px', fontSize: 13 }}
            >
              BẮT ĐẦU VÒNG 1-2 ▶
            </button>
          </div>
        </div>
      )}

      {phase === 'carousel' && carouselInfo && (
        <CarouselModal
          stage={carouselInfo.stage}
          round={carouselInfo.round}
          encounter={activeEncounter}
          playerTactician={selectedTactician}
          contestants={
            gameMode === 'online'
              ? mpState.participants
                  .filter((p) => !p.eliminated)
                  .map<CarouselContestant>((p) => ({
                    id: p.id,
                    name: p.name,
                    hp: p.hp,
                    isPlayer: p.id === mpState.myId,
                  }))
              : [
                  {
                    id: 'player',
                    name: 'Bạn',
                    hp: playerHp,
                    prevHp: prevPlayerHp,
                    lastDamageTaken: lastPlayerDmgTaken,
                    tacticianId: selectedTactician,
                    isPlayer: true,
                  },
                  ...bots
                    .filter((b) => !b.eliminated)
                    .map<CarouselContestant>((b) => ({
                      id: b.id,
                      name: b.name,
                      hp: b.hp,
                      prevHp: b.prevHp ?? b.hp,
                      lastDamageTaken: b.streak < 0 ? 8 : 0,
                      isPlayer: false,
                    })),
                ]
          }
          onComplete={handleCarouselComplete}
        />
      )}

      {phase === 'augment' && (
        <AugmentModal
          choices={augmentChoices}
          rerollsRemaining={augmentRerollsLeft}
          stageLabel={`${stageInfo.stage}-${stageInfo.round}`}
          onPick={handlePickAugment}
          onRerollSlot={handleRerollAugment}
        />
      )}

      {phase === 'anvil' && (
        <ItemAnvilModal
          choices={anvilChoices}
          stageLabel={`${stageInfo.stage}-${stageInfo.round}`}
          onPickItem={handlePickAnvilItem}
        />
      )}

      {showGuide && <GuideModal unlockedIds={unlockedIds} onClose={() => setShowGuide(false)} />}

      {showCosmetics && (
        <CosmeticsModal
          selectedTactician={selectedTactician}
          onSelectTactician={setSelectedTactician}
          selectedArena={selectedArena}
          onSelectArena={setSelectedArena}
          selectedBoom={selectedBoom}
          onSelectBoom={setSelectedBoom}
          onTestBoom={(boomId) => {
            const lay = layoutRef.current;
            const bev: BoomVfxEvent = {
              id: `boom_test_${Date.now()}`,
              boomId,
              fromX: lay.playerPedX,
              fromY: lay.playerPedY - 12,
              toX: lay.enemyPedX,
              toY: lay.enemyPedY - 12,
              damage: 12,
              createdAt: performance.now(),
              durationMs: 1450,
            };
            sfx.playCast();
            setBoomVfxEvents((prev) => [
              ...prev.filter((e) => performance.now() - e.createdAt < e.durationMs),
              bev,
            ]);
          }}
          onTestFinisher={(tactId) => {
            const tact = TACTICIANS[tactId];
            sfx.playStarUp(3);
            setFinisherEvent({
              id: `fin_preview_${Date.now()}`,
              tactician: tact,
              victimName: 'Đối Thủ Thử Nghiệm',
              isVictoryFinal: false,
            });
            window.setTimeout(() => setFinisherEvent(null), 2600);
          }}
          onClose={() => setShowCosmetics(false)}
        />
      )}

      {showSurrender && (
        <SurrenderModal
          stageLabel={`${stageInfo.stage}-${stageInfo.round}`}
          isOnline={gameMode === 'online'}
          onSurrender={() => {
            setShowSurrender(false);
            combatSimRef.current = null;
            const aliveOthers =
              gameMode === 'online'
                ? mpState.participants.filter((p) => p.id !== mpState.myId && !p.eliminated).length
                : bots.filter((b) => !b.eliminated).length;
            setPlayerHp(0);
            setFinalPlacement(aliveOthers + 1);
            setPhase('game_over');
          }}
          onExitToTitle={() => {
            setShowSurrender(false);
            combatSimRef.current = null;
            if (gameMode === 'online') {
              mpCtrlRef.current?.destroy();
              mpCtrlRef.current = null;
              setMpState(INITIAL_MP_STATE);
              setGameMode('solo');
            }
            setPhase('title');
          }}
          onClose={() => setShowSurrender(false)}
        />
      )}

      {phase === 'game_over' && (
        <GameOverModal
          placement={finalPlacement}
          stageLabel={`${stageInfo.stage}-${stageInfo.round}`}
          wins={wins}
          losses={losses}
          onRestart={() => {
            if (gameMode === 'online') {
              mpCtrlRef.current?.destroy();
              mpCtrlRef.current = null;
              setMpState(INITIAL_MP_STATE);
              setGameMode('solo');
              setPhase('title');
            } else {
              startSoloGame();
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
