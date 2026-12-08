import { CHAMPIONS, CHAMPIONS_BY_COST, PLAYABLE_CHAMPIONS } from '../data/champions';
import { calculatePlayerDamage } from '../data/economy';
import { COMPLETED_ITEMS } from '../data/items';
import { BotPlayer, ItemId, StageInfo, TraitId } from '../types/game';
import { BoardUnitSnapshot } from '../types/multiplayer';

export interface EnemySpawn {
  champId: string;
  stars: 1 | 2 | 3;
  col: number;
  row: number; // 0..3 enemy half
  items: ItemId[];
}

export function mirrorBoardToEnemy(board: BoardUnitSnapshot[]): EnemySpawn[] {
  return board.map((u) => ({
    champId: u.champId,
    stars: u.stars,
    col: Math.max(0, Math.min(6, 6 - u.col)),
    row: Math.max(0, Math.min(3, 7 - u.row)),
    items: [...u.items],
  }));
}

export const BOT_TEMPLATES: Array<{
  id: string;
  name: string;
  avatarEmoji: string;
  color: string;
  preferredTraits: TraitId[];
}> = [
  { id: 'bot_1', name: 'PentakillRock', avatarEmoji: '🎸', color: '#ef4444', preferredTraits: ['pentakill', 'juggernaut'] },
  { id: 'bot_2', name: 'KDA_AhriFan', avatarEmoji: '💎', color: '#e879f9', preferredTraits: ['kda', 'arcanist'] },
  { id: 'bot_3', name: 'HeartsteelVIP', avatarEmoji: '❤️', color: '#fb7185', preferredTraits: ['heartsteel', 'slayer'] },
  { id: 'bot_4', name: 'EDM_DropVN', avatarEmoji: '⚡', color: '#38bdf8', preferredTraits: ['edm', 'arcanist'] },
  { id: 'bot_5', name: 'CoPhongMaster', avatarEmoji: '🏮', color: '#10b981', preferredTraits: ['gufeng', 'trickshot'] },
  { id: 'bot_6', name: 'HyperpopBoom', avatarEmoji: '🍬', color: '#f472b6', preferredTraits: ['hyperpop', 'trickshot'] },
  { id: 'bot_7', name: 'JazzMaestro', avatarEmoji: '🎷', color: '#f59e0b', preferredTraits: ['jazz', 'bodyguard'] },
  { id: 'bot_8', name: 'SlayerShadow', avatarEmoji: '🗡️', color: '#f43f5e', preferredTraits: ['slayer', 'pentakill'] },
  { id: 'bot_9', name: 'BodyguardWall', avatarEmoji: '🛡️', color: '#60a5fa', preferredTraits: ['bodyguard', 'kda'] },
];

function pickBotBenchRoster(botPreferred: TraitId[], maxCost: number, count: number): { champId: string; stars: 1 | 2 | 3 }[] {
  const pool = PLAYABLE_CHAMPIONS.filter(
    (c) => !c.locked && c.cost <= maxCost && c.traits.some((t) => botPreferred.includes(t))
  );
  const fallback = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost <= maxCost);
  const out: { champId: string; stars: 1 | 2 | 3 }[] = [];
  for (let i = 0; i < count; i++) {
    const src = pool.length > 0 && Math.random() < 0.7 ? pool : fallback;
    const picked = src[Math.floor(Math.random() * src.length)] || PLAYABLE_CHAMPIONS[0];
    out.push({ champId: picked.id, stars: 1 });
  }
  return out;
}

export function createInitialBots(count = 7): BotPlayer[] {
  const stage1Info: StageInfo = { stage: 1, round: 2, isPvE: true, isAugmentRound: false, isAnvilRound: false };
  return BOT_TEMPLATES.slice(0, count).map((tpl) => {
    const baseBot: BotPlayer = {
      ...tpl,
      hp: 100,
      prevHp: 100,
      maxHp: 100,
      level: 1,
      streak: 0,
      eliminated: false,
      boardPower: 10,
      rosterPreview: [],
    };
    const initBoard = buildFreshBotBoard(baseBot, stage1Info);
    const initBench = pickBotBenchRoster(tpl.preferredTraits, 1, 1 + Math.floor(Math.random() * 2));
    return {
      ...baseBot,
      boardSnapshot: initBoard,
      benchRoster: initBench,
      rosterPreview: initBoard.map((u) => ({ champId: u.champId, stars: u.stars })),
    };
  });
}

export function generatePvEWave(stageInfo: StageInfo, isScuttleParty = false): EnemySpawn[] {
  const { stage, round } = stageInfo;

  // Tiệc Cua Kỳ Cục (Scuttle Party): Toàn bộ quái PvE thay bằng Cua Kỳ Cục nhảy múa theo nhạc!
  if (isScuttleParty) {
    if (stage === 1 && round <= 2) {
      return [
        { champId: 'pve_scuttle', stars: 1, col: 2, row: 2, items: [] },
        { champId: 'pve_scuttle', stars: 1, col: 4, row: 2, items: [] },
      ];
    }
    if (stage === 1) {
      return [
        { champId: 'pve_scuttle', stars: 1, col: 1, row: 2, items: [] },
        { champId: 'pve_scuttle', stars: 1, col: 3, row: 1, items: [] },
        { champId: 'pve_scuttle', stars: 1, col: 5, row: 2, items: [] },
      ];
    }
    const crabStars: 1 | 2 | 3 = stage >= 4 ? 3 : stage >= 3 ? 2 : 1;
    return [
      { champId: 'pve_scuttle', stars: crabStars, col: 1, row: 2, items: [] },
      { champId: 'pve_scuttle', stars: crabStars, col: 3, row: 1, items: [] },
      { champId: 'pve_scuttle', stars: crabStars, col: 5, row: 2, items: [] },
      { champId: 'pve_scuttle', stars: 1, col: 2, row: 3, items: [] },
      { champId: 'pve_scuttle', stars: 1, col: 4, row: 3, items: [] },
    ];
  }

  // Vòng 1-2, 1-3, 1-4: Lính Cận Chiến & Lính Đánh Xa tăng dần từ 2 -> 3 -> 4 con!
  if (stage === 1 && round <= 2) {
    return [
      { champId: 'pve_minion', stars: 1, col: 2, row: 3, items: [] },
      { champId: 'pve_minion_caster', stars: 1, col: 4, row: 1, items: [] },
    ];
  }
  if (stage === 1 && round === 3) {
    return [
      { champId: 'pve_minion', stars: 1, col: 2, row: 3, items: [] },
      { champId: 'pve_minion', stars: 1, col: 4, row: 3, items: [] },
      { champId: 'pve_minion_caster', stars: 1, col: 3, row: 1, items: [] },
    ];
  }
  if (stage === 1 && round === 4) {
    return [
      { champId: 'pve_minion', stars: 1, col: 2, row: 3, items: [] },
      { champId: 'pve_minion', stars: 1, col: 4, row: 3, items: [] },
      { champId: 'pve_minion_caster', stars: 1, col: 1, row: 1, items: [] },
      { champId: 'pve_minion_caster', stars: 1, col: 5, row: 1, items: [] },
    ];
  }

  // Vòng 2-7 (Người Đá Krug): 1 con lớn bên phải + 2 con nhỏ bên trái!
  if (stage === 2 && round === 7) {
    return [
      { champId: 'pve_krug', stars: 1, col: 1, row: 2, items: [] },
      { champId: 'pve_krug', stars: 1, col: 2, row: 3, items: [] },
      { champId: 'pve_krug', stars: 2, col: 5, row: 2, items: [] },
    ];
  }

  // Vòng 3-7 (Sói Hắc Ám - Murk Wolves): Bầy 5 con sói tàng hình lao thẳng vào hàng sau!
  if (stage === 3 && round === 7) {
    return [
      { champId: 'pve_wolf', stars: 2, col: 3, row: 0, items: [] },
      { champId: 'pve_wolf', stars: 1, col: 1, row: 1, items: [] },
      { champId: 'pve_wolf', stars: 1, col: 5, row: 1, items: [] },
      { champId: 'pve_wolf', stars: 1, col: 2, row: 2, items: [] },
      { champId: 'pve_wolf', stars: 1, col: 4, row: 2, items: [] },
    ];
  }

  // Vòng 4-7 (Chim Biến Dị - Raptors): 1 Chim Chúa lớn ở giữa + 4 Chim Con xung quanh!
  if (stage === 4 && round === 7) {
    return [
      { champId: 'pve_raptor', stars: 2, col: 3, row: 1, items: [] },
      { champId: 'pve_raptor', stars: 1, col: 1, row: 2, items: [] },
      { champId: 'pve_raptor', stars: 1, col: 2, row: 2, items: [] },
      { champId: 'pve_raptor', stars: 1, col: 4, row: 2, items: [] },
      { champId: 'pve_raptor', stars: 1, col: 5, row: 2, items: [] },
    ];
  }

  // Từ Vòng 5-7 trở đi (Quái Sử Thi): Ngẫu nhiên Rồng Ngàn Tuổi, Sứ Giả Khe Nứt, hoặc Baron Nashor!
  const epicBossPool = ['pve_elder_dragon', 'pve_rift_herald', 'pve_baron_boss'];
  const bossId = epicBossPool[Math.floor(Math.random() * epicBossPool.length)];
  const bossStars: 1 | 2 | 3 = stage >= 7 ? 3 : stage >= 6 ? 2 : 1;
  return [
    {
      champId: bossId,
      stars: bossStars,
      col: 3,
      row: 1,
      items: stage >= 6 ? ['warmog', 'rabadon'] : ['warmog'],
    },
  ];
}

export function generateBotBoard(bot: BotPlayer, stageInfo: StageInfo): EnemySpawn[] {
  if (bot.boardSnapshot && bot.boardSnapshot.length > 0) {
    return bot.boardSnapshot.map((u) => ({ ...u, items: [...u.items] }));
  }
  return buildFreshBotBoard(bot, stageInfo);
}

function buildFreshBotBoard(bot: BotPlayer, stageInfo: StageInfo): EnemySpawn[] {
  const { stage, round } = stageInfo;
  // Target team size scales smoothly with stage
  const teamSize = Math.min(8, Math.max(3, stage + 1 + (round >= 4 ? 1 : 0)));
  const maxAllowedCost = stage <= 2 ? 3 : stage === 3 ? 4 : 5;

  // Pick unlocked champions (cost <= maxAllowedCost) favoring bot's preferred traits
  const preferredPool = PLAYABLE_CHAMPIONS.filter(
    (c) =>
      !c.locked &&
      c.cost <= maxAllowedCost &&
      c.traits.some((t) => bot.preferredTraits.includes(t))
  );
  const fallbackPool = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost <= maxAllowedCost);

  const chosen: Array<{ champId: string; stars: 1 | 2 | 3 }> = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < teamSize; i++) {
    const pool = preferredPool.length > 0 && Math.random() < 0.72 ? preferredPool : fallbackPool;
    const candidates = pool.filter((c) => !usedIds.has(c.id));
    const pickPool = candidates.length > 0 ? candidates : CHAMPIONS_BY_COST[Math.min(maxAllowedCost, 3)];
    const champ = pickPool[Math.floor(Math.random() * pickPool.length)];
    usedIds.add(champ.id);

    // Star chance scales with stage
    let stars: 1 | 2 | 3 = 1;
    const twoStarChance = Math.min(0.85, (stage - 1) * 0.22 + round * 0.04);
    const threeStarChance = stage >= 5 ? 0.16 : stage === 4 && round >= 4 ? 0.08 : 0;
    const roll = Math.random();
    if (roll < threeStarChance && champ.cost <= 3) stars = 3;
    else if (roll < twoStarChance) stars = 2;

    chosen.push({ champId: champ.id, stars });
  }

  // Assign positions: melee frontline (row 3 or 2), ranged backline (row 0 or 1)
  const frontCols = [3, 2, 4, 1, 5, 0, 6];
  const backCols = [0, 6, 1, 5, 2, 4, 3];
  let fi = 0;
  let bi = 0;

  // Give 1-3 completed items to strongest bot units based on stage
  const totalItems = Math.max(0, Math.min(5, stage - 1 + (round >= 4 ? 1 : 0)));
  const spawns: EnemySpawn[] = chosen.map((c) => {
    const def = CHAMPIONS[c.champId];
    const isMelee = def.range <= 2;
    let col: number;
    let row: number;
    if (isMelee) {
      col = frontCols[fi % frontCols.length];
      row = fi < frontCols.length ? 3 : 2;
      fi++;
    } else {
      col = backCols[bi % backCols.length];
      row = bi < backCols.length ? 0 : 1;
      bi++;
    }
    return {
      champId: c.champId,
      stars: c.stars,
      col,
      row,
      items: [],
    };
  });

  // Sort copies to give items to higher cost/star carries
  const sortedIndices = spawns
    .map((s, idx) => ({ idx, score: CHAMPIONS[s.champId].cost * 2 + s.stars * 3 }))
    .sort((a, b) => b.score - a.score);

  for (let i = 0; i < totalItems && sortedIndices.length > 0; i++) {
    const targetSpawn = spawns[sortedIndices[i % sortedIndices.length].idx];
    if (targetSpawn.items.length < 3) {
      const randItem = COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)];
      targetSpawn.items.push(randItem.id);
    }
  }

  return spawns;
}

export function simulateOtherBotsRound(
  bots: BotPlayer[],
  stageInfo: StageInfo,
  facedBotId: string | null,
  playerWonAgainstBot: boolean | null,
  playerSurvivingUnits = 2
): BotPlayer[] {
  return bots.map((bot) => {
    if (bot.eliminated) return bot;
    const nextLevel =
      stageInfo.stage === 1
        ? Math.min(3, bot.level + 1)
        : Math.min(9, Math.max(bot.level, stageInfo.stage + 1 + (stageInfo.round >= 4 ? 1 : 0)));
    let nextHp = bot.hp;
    let nextStreak = bot.streak;

    if (!stageInfo.isPvE) {
      if (bot.id === facedBotId && playerWonAgainstBot !== null) {
        if (playerWonAgainstBot) {
          const dmg = calculatePlayerDamage(stageInfo.stage, Math.max(1, playerSurvivingUnits), false);
          nextHp = Math.max(0, bot.hp - dmg);
          nextStreak = nextStreak <= 0 ? nextStreak - 1 : -1;
        } else {
          nextStreak = nextStreak >= 0 ? nextStreak + 1 : 1;
        }
      } else {
        // Simulated bot-vs-bot match using exact TFT Stage Damage + surviving units
        const won = Math.random() < 0.48;
        if (!won) {
          const simSurvivors = 1 + Math.floor(Math.random() * 4);
          const dmg = calculatePlayerDamage(stageInfo.stage, simSurvivors, false);
          nextHp = Math.max(0, bot.hp - dmg);
          nextStreak = nextStreak <= 0 ? nextStreak - 1 : -1;
        } else {
          nextStreak = nextStreak >= 0 ? nextStreak + 1 : 1;
        }
      }
    }

    const updatedBot: BotPlayer = {
      ...bot,
      level: nextLevel,
      prevHp: bot.hp,
      hp: nextHp,
      streak: nextStreak,
      eliminated: nextHp <= 0,
    };
    const nextBoard = buildFreshBotBoard(updatedBot, {
      ...stageInfo,
      stage: stageInfo.stage,
      round: stageInfo.round,
    });
    const maxBenchCost = Math.min(5, Math.max(1, stageInfo.stage));
    const nextBench = pickBotBenchRoster(bot.preferredTraits, maxBenchCost, 2 + Math.floor(Math.random() * 3));
    return {
      ...updatedBot,
      boardSnapshot: nextBoard,
      benchRoster: nextBench,
      rosterPreview: nextBoard.map((u) => ({ champId: u.champId, stars: u.stars })),
    };
  });
}
