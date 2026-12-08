import { CHAMPIONS, CHAMPIONS_BY_COST, PLAYABLE_CHAMPIONS } from '../data/champions';
import { MAX_LEVEL_GUFENG, SHOP_ODDS } from '../data/economy';
import { BotPlayer, ShopSlot } from '../types/game';

/**
 * Bể Tướng Chuẩn ĐTCL (Shared Champion Pool across all 8 players in the lobby):
 * - 1 vàng: 30 bản / mỗi tướng (tối đa 3 tướng 3★)
 * - 2 vàng: 25 bản / mỗi tướng (tối đa 2 tướng 3★)
 * - 3 vàng: 18 bản / mỗi tướng (tối đa 2 tướng 3★)
 * - 4 vàng: 10 bản / mỗi tướng (tối đa 1 tướng 3★)
 * - 5 vàng & 7 vàng: 9 bản / mỗi tướng (tối đa 1 tướng 3★)
 */
export const POOL_SIZE_BY_COST: Record<number, number> = {
  1: 30,
  2: 25,
  3: 18,
  4: 10,
  5: 9,
  7: 9,
};

export type ChampionPool = Map<string, number>;

export function getMaxPoolCopies(champId: string): number {
  const def = CHAMPIONS[champId];
  if (!def || def.isMonster) return 0;
  return POOL_SIZE_BY_COST[def.cost] ?? 10;
}

export function copiesForStars(stars: 1 | 2 | 3): number {
  return stars === 3 ? 9 : stars === 2 ? 3 : 1;
}

export function createChampionPool(): ChampionPool {
  const pool: ChampionPool = new Map();
  for (const c of PLAYABLE_CHAMPIONS) {
    pool.set(c.id, POOL_SIZE_BY_COST[c.cost] ?? 10);
  }
  return pool;
}

/**
 * Rút `count` bản sao của `champId` khỏi bể chung (không bao giờ âm).
 * Trả về số bản sao thực sự rút được từ bể.
 */
export function takeFromPool(pool: ChampionPool, champId: string, count = 1): number {
  const cur = pool.get(champId) ?? 0;
  const taken = Math.min(cur, Math.max(0, count));
  pool.set(champId, cur - taken);
  return taken;
}

/**
 * Trả `count` bản sao về bể chung.
 * Quy tắc Máy Sao Chép Tướng (Neeko): Tổng số bản sao trong bể gốc KHÔNG BAO GIỜ
 * vượt quá mức quy định tối đa (POOL_SIZE_BY_COST[cost]) ngay cả khi bán bản sao tạo thêm ngoài bể!
 */
export function returnToPool(pool: ChampionPool, champId: string, count = 1): void {
  const max = getMaxPoolCopies(champId);
  if (max <= 0) return;
  const cur = pool.get(champId) ?? 0;
  pool.set(champId, Math.min(max, cur + Math.max(0, count)));
}

/** Trả toàn bộ ô chưa mua của cửa hàng cũ về bể chung trước khi roll shop mới! */
export function returnUnboughtShopToPool(pool: ChampionPool, prevShop: ShopSlot[]): void {
  for (const slot of prevShop) {
    if (!slot.purchased && slot.champId) {
      returnToPool(pool, slot.champId, 1);
    }
  }
}

/** Rút / hoàn trả bản sao của 1 Bot (dùng khi khởi tạo, cập nhật vòng mới hoặc khi Bot bị loại!) */
export function syncBotRosterDelta(
  pool: ChampionPool,
  prevBots: BotPlayer[],
  nextBots: BotPlayer[]
): void {
  const prevMap = new Map(prevBots.map((b) => [b.id, b]));
  for (const nb of nextBots) {
    const pb = prevMap.get(nb.id);
    // 1. Return previous living bot's copies back to pool
    if (pb && !pb.eliminated) {
      for (const u of pb.boardSnapshot || []) {
        returnToPool(pool, u.champId, copiesForStars(u.stars));
      }
      for (const u of pb.benchRoster || []) {
        returnToPool(pool, u.champId, copiesForStars(u.stars));
      }
    }
    // 2. If still alive, withdraw updated bot's copies from the shared pool!
    //    (If eliminated, its copies remain returned to the shared pool for everyone else!)
    if (!nb.eliminated) {
      for (const u of nb.boardSnapshot || []) {
        takeFromPool(pool, u.champId, copiesForStars(u.stars));
      }
      for (const u of nb.benchRoster || []) {
        takeFromPool(pool, u.champId, copiesForStars(u.stars));
      }
    }
  }
}

/** Rút ngẫu nhiên 1 tướng trong danh sách theo trọng số = số bản sao còn lại trong bể (Dynamic Odds!) */
function drawWeightedFromTier(
  pool: ChampionPool,
  tierCost: number,
  unlockedIds: Set<string>
): string | null {
  const candidates = (CHAMPIONS_BY_COST[tierCost] || []).filter(
    (c) => (!c.locked || unlockedIds.has(c.id)) && (pool.get(c.id) ?? 0) > 0
  );
  if (candidates.length === 0) return null;

  let totalWeight = 0;
  for (const c of candidates) {
    totalWeight += pool.get(c.id) ?? 0;
  }
  if (totalWeight <= 0) return null;

  let roll = Math.random() * totalWeight;
  for (const c of candidates) {
    roll -= pool.get(c.id) ?? 0;
    if (roll <= 0) return c.id;
  }
  return candidates[candidates.length - 1].id;
}

/**
 * Roll 5 ô Cửa Hàng sử dụng Bể Tướng Chung (Shared Champion Pool):
 * - Trả các ô chưa mua từ cửa hàng cũ về bể
 * - Tính xác suất động theo số bản sao còn lại của từng tướng trong bậc giá
 * - Giữ bản sao xuất hiện trong cửa hàng ra khỏi bể chung cho tới khi đổi shop hoặc bán
 * - Tướng bị khóa Mùa 19 chỉ xuất hiện sau khi người chơi hoàn thành điều kiện Mở Khóa
 */
export function rollShopFromPool(
  pool: ChampionPool,
  level: number,
  unlockedIds: Set<string>,
  guaranteedIds: string[] = [],
  previousShop: ShopSlot[] = []
): ShopSlot[] {
  returnUnboughtShopToPool(pool, previousShop);

  const odds = SHOP_ODDS[Math.min(MAX_LEVEL_GUFENG, Math.max(1, level))] || SHOP_ODDS[3];
  const tierCosts = [1, 2, 3, 4, 5, 7];
  const slots: ShopSlot[] = [];

  for (let i = 0; i < 5; i++) {
    if (i < guaranteedIds.length && CHAMPIONS[guaranteedIds[i]]) {
      const gid = guaranteedIds[i];
      takeFromPool(pool, gid, 1);
      slots.push({ champId: gid, purchased: false, isUnlockGuaranteed: true });
      continue;
    }

    const r = Math.random() * 100;
    let acc = 0;
    let tierCost = 1;
    for (let t = 0; t < odds.length; t++) {
      acc += odds[t];
      if (r <= acc) {
        tierCost = tierCosts[t] || 1;
        break;
      }
    }

    let pickedId = drawWeightedFromTier(pool, tierCost, unlockedIds);
    // Fallback if rolled tier is completely empty in pool
    if (!pickedId) {
      for (const fallbackTier of [1, 2, 3, 4, 5, 7]) {
        pickedId = drawWeightedFromTier(pool, fallbackTier, unlockedIds);
        if (pickedId) break;
      }
    }
    if (!pickedId) {
      const any1 = CHAMPIONS_BY_COST[1][0];
      pickedId = any1 ? any1.id : 'sett';
    }

    // Reserve 1 copy from the shared pool while sitting in the player's shop!
    takeFromPool(pool, pickedId, 1);
    slots.push({ champId: pickedId, purchased: false });
  }

  return slots;
}
