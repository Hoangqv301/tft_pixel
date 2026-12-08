import { StageInfo } from '../types/game';

export const MAX_LEVEL = 10;
export const MAX_LEVEL_GUFENG = 11;
export const BENCH_SIZE = 9;
export const BOARD_COLS = 7;
export const BOARD_ROWS = 8;
export const XP_BUY_COST = 4;
export const XP_BUY_AMOUNT = 4;

// Patch 19.1 XP table (Lv 7 -> 8 is 60 XP, Lv 9 -> 10 is 84 XP!)
export const XP_TO_NEXT: Record<number, number> = {
  1: 2,
  2: 2,
  3: 6,
  4: 10,
  5: 20,
  6: 36,
  7: 60,
  8: 72,
  9: 84,
  10: 96,
  11: 999,
};

// Shop roll probabilities [1-cost, 2-cost, 3-cost, 4-cost, 5-cost, 7-cost] in percent
export const SHOP_ODDS: Record<number, [number, number, number, number, number, number]> = {
  1: [100, 0, 0, 0, 0, 0],
  2: [100, 0, 0, 0, 0, 0],
  3: [75, 25, 0, 0, 0, 0],
  4: [55, 30, 15, 0, 0, 0],
  5: [45, 33, 20, 2, 0, 0],
  6: [30, 40, 24, 6, 0, 0],
  7: [19, 30, 34, 15, 2, 0],
  8: [16, 22, 29, 23, 8, 2],
  9: [10, 15, 23, 29, 17, 6],
  10: [5, 10, 18, 28, 27, 12],
  11: [2, 6, 14, 26, 34, 18],
};

export function getStageInfo(roundIndex: number): StageInfo {
  if (roundIndex === 0) {
    return { stage: 1, round: 2, isPvE: true, pveName: 'Lính Tiên Phong', isAugmentRound: false, isAnvilRound: false };
  }
  if (roundIndex === 1) {
    return { stage: 1, round: 3, isPvE: true, pveName: 'Đội Lính Đột Kích', isAugmentRound: false, isAnvilRound: false };
  }
  if (roundIndex === 2) {
    return { stage: 1, round: 4, isPvE: true, pveName: 'Đội Quân Lính', isAugmentRound: false, isAnvilRound: false };
  }

  const offset = roundIndex - 3;
  const stage = 2 + Math.floor(offset / 7);
  const round = 1 + (offset % 7);

  let isPvE = false;
  let pveName: string | undefined;
  if (round === 7) {
    isPvE = true;
    if (stage === 2) pveName = 'Bầy Người Đá Krug';
    else if (stage === 3) pveName = 'Đàn Sói Hắc Ám';
    else if (stage === 4) pveName = 'Bầy Chim Biến Dị';
    else pveName = 'Quái Sử Thi';
  }

  const isAugmentRound =
    (stage === 2 && round === 1) ||
    (stage === 3 && round === 2) ||
    (stage === 4 && round === 2);

  // Vòng Đi Chợ (Carousel) cố định ở tất cả các vòng X-4 (2-4, 3-4, 4-4, 5-4, 6-4...)!
  const isCarouselRound = round === 4 && stage >= 2;
  const isAnvilRound = false;

  return { stage, round, isPvE, pveName, isAugmentRound, isAnvilRound, isCarouselRound };
}

/**
 * Vàng cơ bản theo vòng chuẩn TFT:
 * 1-2 (+2), 1-3 (+2), 1-4 (+3), 2-1 (+4), từ 2-2 trở đi (+5 mỗi round).
 */
export function getBaseRoundGold(stage: number, round: number): number {
  if (stage === 1) {
    if (round <= 3) return 2; // 1-2 (+2), 1-3 (+2)
    return 3; // 1-4 (+3)
  }
  if (stage === 2 && round === 1) return 4; // 2-1 (+4)
  return 5; // 2-2 trở đi (+5)
}

/**
 * Thưởng chuỗi thắng hoặc thua chuẩn TFT (OP.GG / DTCLMeta):
 * Chuỗi 2–4 trận: +1 vàng | Chuỗi 5 trận: +2 vàng | Chuỗi 6+ trận: +3 vàng
 * (Vòng PvE đánh quái không làm ngắt chuỗi và cũng không cộng thêm số trận vào chuỗi)
 */
export function getStreakBonus(streak: number): number {
  const abs = Math.abs(streak);
  if (abs >= 6) return 3;
  if (abs === 5) return 2;
  if (abs >= 2) return 1;
  return 0;
}

/**
 * Bảng sát thương cơ bản theo Vòng (Stage) chuẩn TFT:
 * Vòng 1: 0 | Vòng 2: 2 | Vòng 3: 6 | Vòng 4: 7 | Vòng 5: 10 | Vòng 6: 12 | Vòng 7: 17 | Vòng 8+: 150
 */
export const STAGE_BASE_DAMAGE: Record<number, number> = {
  1: 0,
  2: 2,
  3: 6,
  4: 7,
  5: 10,
  6: 12,
  7: 17,
};

export function getStageBaseDamage(stage: number): number {
  if (stage >= 8) return 150;
  return STAGE_BASE_DAMAGE[stage] ?? 0;
}

/**
 * Công thức tính máu Linh Thú bị trừ khi thua giao tranh:
 * - Thua PvE (quái): mất cố định 2 máu.
 * - Thua PvP: Sát thương cơ bản theo Stage + 1 máu cho mỗi tướng/triệu hồi địch còn sống.
 */
export function calculatePlayerDamage(
  stage: number,
  survivingEnemyUnits: number,
  isPvE: boolean
): number {
  if (isPvE) return 2;
  return getStageBaseDamage(stage) + Math.max(0, survivingEnemyUnits);
}

/**
 * Quy tắc bán tướng & hoàn vàng chuẩn TFT:
 * - Tướng 1 vàng: 1★ -> 1v | 2★ -> 3v | 3★ -> 9v (không lỗ)
 * - Tướng 2 vàng+: 1★ -> 100% giá gốc | 2★ -> cost*3 - 1 (5,8,11,14...) | 3★ -> cost*9 - 1 (17,26,35,44...)
 */
export function getSellValue(cost: number, stars: 1 | 2 | 3): number {
  if (stars === 1) return cost;
  if (stars === 2) return cost === 1 ? 3 : cost * 3 - 1;
  return cost === 1 ? 9 : cost * 9 - 1;
}
