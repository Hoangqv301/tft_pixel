import { ARENAS } from '../data/cosmetics';
import { BOARD_COLS, BOARD_ROWS } from '../data/economy';
import { ArenaId, HexCoord } from '../types/game';

export interface BoardLayout {
  canvasW: number;
  canvasH: number;
  arenaId: ArenaId;
  bgX: number;
  bgY: number;
  bgW: number;
  bgH: number;
  hexRadius: number; // average hex horizontal radius (used for character scale & combat range)
  originX: number;
  originY: number;
  boardLeft: number;
  boardRight: number;
  boardTop: number;
  boardBottom: number;
  topLeftX: number;
  topRightX: number;
  botLeftX: number;
  botRightX: number;
  benchY: number;
  benchSlotW: number;
  benchSlotH: number;
  benchStartX: number;
  topBenchY: number;
  topBenchH: number;
  topBenchStartX: number;
  topBenchSlotW: number;
  playerPedX: number;
  playerPedY: number;
  enemyPedX: number;
  enemyPedY: number;
}

export function computeBoardLayout(
  canvasW: number,
  canvasH: number,
  arenaId: ArenaId = 'celestial_festival'
): BoardLayout {
  const arena = ARENAS[arenaId] || ARENAS.celestial_festival;
  const f = arena.floor;

  // Compute exact 16:9 cover background rectangle, vertically biased so the bench & courtyard never clip!
  const imgAspect = 16 / 9;
  let bgW: number;
  let bgH: number;
  if (canvasW / Math.max(1, canvasH) > imgAspect) {
    bgW = canvasW;
    bgH = canvasW / imgAspect;
  } else {
    bgH = canvasH;
    bgW = canvasH * imgAspect;
  }

  const bgX = (canvasW - bgW) / 2;
  let bgY = (canvasH - bgH) / 2;
  const benchBottomAtCenter = bgY + (f.benchY + f.benchH) * bgH;
  if (benchBottomAtCenter > canvasH - 4) {
    bgY -= benchBottomAtCenter - (canvasH - 4);
  }
  if (bgY > 0) bgY = 0;
  if (bgY + bgH < canvasH) bgY = canvasH - bgH;

  // Map the exact inner carved courtyard quad in pixel space
  const boardTop = Math.max(12, bgY + f.topY * bgH);
  const boardBottom = Math.min(canvasH - 64, bgY + f.botY * bgH);
  const topLeftX = Math.max(58, bgX + f.topLeftX * bgW);
  const topRightX = Math.min(canvasW - 18, bgX + f.topRightX * bgW);
  const botLeftX = Math.max(56, bgX + f.botLeftX * bgW);
  const botRightX = Math.min(canvasW - 16, bgX + f.botRightX * bgW);

  const avgRowW = (topRightX - topLeftX + (botRightX - botLeftX)) / 2;
  const avgCellW = avgRowW / (BOARD_COLS + 0.5);
  const hexRadius = Math.max(18, Math.min(34, avgCellW / Math.sqrt(3)));

  // Seat the 9-slot bench 1:1 DIRECTLY over the painted stone tiles of the arena floor (zero artificial 68px cap!)
  const rawBenchLeft = Math.max(12, bgX + f.benchLeftX * bgW);
  const rawBenchRight = Math.min(canvasW - 12, bgX + f.benchRightX * bgW);
  const benchSlotW = Math.max(36, (rawBenchRight - rawBenchLeft) / 9);
  const benchStartX = rawBenchLeft;
  const benchSlotH = Math.max(42, f.benchH * bgH);
  const benchY = Math.min(canvasH - benchSlotH - 2, Math.max(boardBottom + 4, bgY + f.benchY * bgH));

  // Seat the enemy's 9-slot bench cleanly on the TOP painted stone ledge ABOVE the hex board!
  const topBenchStartX = topLeftX - 4;
  const topBenchW = Math.max(180, (topRightX - topLeftX) * 0.92);
  const topBenchSlotW = topBenchW / 9;
  const topBenchH = Math.max(26, Math.round(bgH * 0.052));
  const idealTopBenchY = Math.round(bgY + (f.topY - 0.078) * bgH);
  const topBenchY = Math.max(22, Math.min(boardTop - topBenchH - 4, idealTopBenchY));

  // Tactician pedestals mapped directly onto the arena's built-in side stone pedestals
  const playerPedX = Math.max(82, Math.min(botLeftX - 24, bgX + f.playerPedX * bgW));
  const playerPedY = Math.min(benchY - 22, Math.max(boardTop + 40, bgY + f.playerPedY * bgH));
  const enemyPedX = Math.min(canvasW - 42, Math.max(topRightX + 26, bgX + f.enemyPedX * bgW));
  const enemyPedY = Math.max(44, Math.min(boardBottom - 40, bgY + f.enemyPedY * bgH));

  return {
    canvasW,
    canvasH,
    arenaId,
    bgX,
    bgY,
    bgW,
    bgH,
    hexRadius,
    originX: topLeftX + avgCellW * 0.5,
    originY: boardTop + (boardBottom - boardTop) / (BOARD_ROWS * 2),
    boardLeft: botLeftX,
    boardRight: botRightX,
    boardTop,
    boardBottom,
    topLeftX,
    topRightX,
    botLeftX,
    botRightX,
    benchY,
    benchSlotW,
    benchSlotH,
    benchStartX,
    topBenchY,
    topBenchH,
    topBenchStartX,
    topBenchSlotW,
    playerPedX,
    playerPedY,
    enemyPedX,
    enemyPedY,
  };
}

export function getHexRadii(row: number, layout: BoardLayout): { rx: number; ry: number } {
  const rowT = (row + 0.5) / BOARD_ROWS;
  const rowLeft = layout.topLeftX + rowT * (layout.botLeftX - layout.topLeftX);
  const rowRight = layout.topRightX + rowT * (layout.botRightX - layout.topRightX);
  const cellW = (rowRight - rowLeft) / (BOARD_COLS + 0.5);
  const rx = cellW / Math.sqrt(3);
  const rowStepY = (layout.boardBottom - layout.boardTop) / BOARD_ROWS;
  const ry = Math.min(rx * 0.78, rowStepY * 0.65);
  return { rx, ry };
}

export function hexToPixel(col: number, row: number, layout: BoardLayout): { x: number; y: number } {
  const rowT = (row + 0.5) / BOARD_ROWS;
  const y = layout.boardTop + rowT * (layout.boardBottom - layout.boardTop);
  const rowLeft = layout.topLeftX + rowT * (layout.botLeftX - layout.topLeftX);
  const rowRight = layout.topRightX + rowT * (layout.botRightX - layout.topRightX);
  const cellW = (rowRight - rowLeft) / (BOARD_COLS + 0.5);
  const xOffset = (row & 1) === 1 ? cellW * 0.5 : 0;
  const x = rowLeft + (col + 0.5) * cellW + xOffset;
  return { x, y };
}

export function benchSlotToPixel(slot: number, layout: BoardLayout): { x: number; y: number } {
  const x = layout.benchStartX + (slot + 0.5) * layout.benchSlotW;
  const y = layout.benchY + layout.benchSlotH * 0.55;
  return { x, y };
}

export function pixelToHex(px: number, py: number, layout: BoardLayout): HexCoord | null {
  let best: HexCoord | null = null;
  let bestNormDist = 1.05;

  for (let row = 0; row < BOARD_ROWS; row++) {
    const { rx, ry } = getHexRadii(row, layout);
    for (let col = 0; col < BOARD_COLS; col++) {
      const center = hexToPixel(col, row, layout);
      const d = Math.hypot((px - center.x) / Math.max(1, rx), (py - center.y) / Math.max(1, ry));
      if (d < bestNormDist) {
        bestNormDist = d;
        best = { col, row };
      }
    }
  }
  return best;
}

export function pixelToBenchSlot(px: number, py: number, layout: BoardLayout): number | null {
  if (py < layout.benchY - 6 || py > layout.benchY + layout.benchSlotH + 8) return null;
  for (let i = 0; i < 9; i++) {
    const sx = layout.benchStartX + i * layout.benchSlotW;
    if (px >= sx && px <= sx + layout.benchSlotW) {
      return i;
    }
  }
  return null;
}

function offsetToCube(col: number, row: number): { x: number; y: number; z: number } {
  const x = col - ((row - (row & 1)) >> 1);
  const z = row;
  const y = -x - z;
  return { x, y, z };
}

export function hexDistance(a: HexCoord, b: HexCoord): number {
  const ca = offsetToCube(a.col, a.row);
  const cb = offsetToCube(b.col, b.row);
  return Math.max(Math.abs(ca.x - cb.x), Math.abs(ca.y - cb.y), Math.abs(ca.z - cb.z));
}

export function getHexNeighbors(col: number, row: number): HexCoord[] {
  const isOdd = (row & 1) === 1;
  const dirs = isOdd
    ? [
        [1, 0],
        [-1, 0],
        [0, -1],
        [1, -1],
        [0, 1],
        [1, 1],
      ]
    : [
        [1, 0],
        [-1, 0],
        [-1, -1],
        [0, -1],
        [-1, 1],
        [0, 1],
      ];

  const out: HexCoord[] = [];
  for (const [dc, dr] of dirs) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < BOARD_COLS && nr >= 0 && nr < BOARD_ROWS) {
      out.push({ col: nc, row: nr });
    }
  }
  return out;
}

export function findNextHexStep(
  from: HexCoord,
  target: HexCoord,
  occupied: Set<string>
): HexCoord | null {
  const startKey = `${from.col},${from.row}`;
  const targetKey = `${target.col},${target.row}`;
  if (startKey === targetKey) return null;

  const queue: HexCoord[] = [from];
  const cameFrom = new Map<string, HexCoord | null>();
  cameFrom.set(startKey, null);

  let closestToTarget: HexCoord | null = null;
  let closestDist = hexDistance(from, target);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = getHexNeighbors(cur.col, cur.row);
    neighbors.sort((a, b) => hexDistance(a, target) - hexDistance(b, target));

    for (const next of neighbors) {
      const key = `${next.col},${next.row}`;
      if (cameFrom.has(key)) continue;

      if (key === targetKey) {
        let step: HexCoord = cur;
        let prev = cameFrom.get(`${step.col},${step.row}`);
        if (!prev) return null;
        while (prev && `${prev.col},${prev.row}` !== startKey) {
          step = prev;
          prev = cameFrom.get(`${step.col},${step.row}`);
        }
        return step;
      }

      if (occupied.has(key)) continue;
      cameFrom.set(key, cur);
      queue.push(next);

      const d = hexDistance(next, target);
      if (d < closestDist) {
        closestDist = d;
        closestToTarget = next;
      }
    }
  }

  if (closestToTarget) {
    let step: HexCoord = closestToTarget;
    let prev = cameFrom.get(`${step.col},${step.row}`);
    while (prev && `${prev.col},${prev.row}` !== startKey) {
      step = prev;
      prev = cameFrom.get(`${step.col},${step.row}`);
    }
    if (`${step.col},${step.row}` !== startKey && !occupied.has(`${step.col},${step.row}`)) {
      return step;
    }
  }

  return null;
}

export function drawIsoHexPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    const x = cx + rx * Math.cos(angle);
    const y = cy + ry * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawHexPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
): void {
  drawIsoHexPath(ctx, cx, cy, radius, radius);
}
