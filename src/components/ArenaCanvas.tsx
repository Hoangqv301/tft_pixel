import React, { useEffect, useRef, useState } from 'react';
import { AUGMENT_MAP } from '../data/augments';
import { CHAMPIONS, PLAYABLE_CHAMPIONS } from '../data/champions';
import { ARENA_LIST, ARENAS } from '../data/cosmetics';
import { TACTICIAN_LIST } from '../data/traits';
import { BOARD_COLS, BOARD_ROWS } from '../data/economy';
import { combineComponents, COMPONENT_IDS, formatItemStatsList, getItemMetaInfo, isComponentItem, ITEMS } from '../data/items';
import { drawBoomVfx } from '../engine/boomVfx';
import { drawChampionCharacter, drawTacticianCharacter } from '../engine/championRig';
import { CombatSimulation } from '../engine/combatEngine';
import {
  BoardLayout,
  computeBoardLayout,
  drawIsoHexPath,
  getHexRadii,
  hexToPixel,
  pixelToBenchSlot,
  pixelToHex,
} from '../engine/hexGrid';
import { EnemySpawn } from '../engine/lobbyBots';
import { drawPixelUnit } from '../engine/pixelSprites';
import {
  getLoadedChampionImage,
  getLoadedItemImage,
} from '../engine/portraitGenerator';
import { drawPixelProjectile, drawPixelSpellVfx } from '../engine/spellVfx';
import { getBoardUsedSlots } from '../engine/traitsEngine';
import { ArenaId, BoomVfxEvent, FinisherEvent, ItemId, LootOrb, OwnedUnit, RoundPhase, TacticianId } from '../types/game';
import { ItemPixelIcon } from './ItemPixelIcon';
import { FinisherOverlay } from './FinisherOverlay';

const COST_BORDER_COLORS: Record<number, string> = {
  1: '#94a3b8',
  2: '#34d399',
  3: '#38bdf8',
  4: '#c084fc',
  5: '#facc15',
  7: '#f472b6',
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

interface ArenaCanvasProps {
  phase: RoundPhase;
  ownedUnits: OwnedUnit[];
  enemyPreview: EnemySpawn[];
  enemyBench?: { champId: string; stars: 1 | 2 | 3 }[];
  combatSimRef: React.MutableRefObject<CombatSimulation | null>;
  lootOrbs: LootOrb[];
  maxBoardUnits: number;
  gold: number;
  maxInterest: number;
  activeAugments: string[];
  selectedUnitUid: string | null;
  selectedItemIndex: number | null;
  itemInventory: ItemId[];
  playerTactician: TacticianId;
  selectedArena: ArenaId;
  boomVfxEvents: BoomVfxEvent[];
  playerHp: number;
  enemyName: string;
  enemyHp?: number;
  finisherEvent: FinisherEvent | null;
  roundBanner: { text: string; sub?: string; color: string } | null;
  onLayoutChange: (layout: BoardLayout) => void;
  onMoveUnit: (
    uid: string,
    dest: { type: 'board'; col: number; row: number } | { type: 'bench'; slot: number }
  ) => void;
  onQuickToggleUnit: (uid: string) => void;
  onSelectUnit: (uid: string | null) => void;
  onSelectItem: (idx: number | null) => void;
  onEquipItem: (itemIdx: number, unitUid: string) => void;
  onCombineInventoryItems: (idxA: number, idxB: number) => void;
  onCollectOrb: (orbId: string) => void;
  onSellUnit: (uid: string) => void;
  onInspectEnemy?: (enemy: {
    uid?: string;
    champId: string;
    stars: 1 | 2 | 3;
    items: ItemId[];
    name?: string;
  }) => void;
  onDragUnitStateChange?: (uid: string | null, overSellZone: boolean) => void;
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = ({
  phase,
  ownedUnits,
  enemyPreview,
  enemyBench = [],
  combatSimRef,
  lootOrbs,
  maxBoardUnits,
  gold,
  maxInterest,
  activeAugments,
  selectedUnitUid,
  selectedItemIndex,
  itemInventory,
  playerTactician,
  selectedArena,
  boomVfxEvents,
  playerHp,
  enemyName,
  enemyHp,
  finisherEvent,
  roundBanner,
  onLayoutChange,
  onMoveUnit,
  onQuickToggleUnit,
  onSelectUnit,
  onSelectItem,
  onEquipItem,
  onCombineInventoryItems,
  onCollectOrb,
  onSellUnit,
  onInspectEnemy,
  onDragUnitStateChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arenaImgsRef = useRef<Map<ArenaId, HTMLImageElement>>(new Map());
  const layoutRef = useRef<BoardLayout>(computeBoardLayout(920, 560, selectedArena));

  const tacticianPosRef = useRef<{
    x: number;
    y: number;
    tx: number;
    ty: number;
    customWalk: boolean;
    facing: number;
    isMoving: boolean;
    lastFrameMs: number;
    rippleX: number;
    rippleY: number;
    rippleAge: number;
    stepAccum: number;
    sparkles: { x: number; y: number; age: number; size: number }[];
  }>({
    x: 90,
    y: 340,
    tx: 90,
    ty: 340,
    customWalk: false,
    facing: 1,
    isMoving: false,
    lastFrameMs: 0,
    rippleX: 0,
    rippleY: 0,
    rippleAge: 99,
    stepAccum: 0,
    sparkles: [],
  });

  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [itemRackCollapsed, setItemRackCollapsed] = useState(false);
  const orbPopupsRef = useRef<
    { x: number; y: number; text: string; color: string; itemId?: ItemId; age: number }[]
  >([]);
  const autoPickedOrbIdsRef = useRef<Set<string>>(new Set());
  const [hoverTarget, setHoverTarget] = useState<
    | { type: 'board'; col: number; row: number }
    | { type: 'bench'; slot: number }
    | null
  >(null);
  const [hoveredRackItem, setHoveredRackItem] = useState<ItemId | null>(null);
  const [hoveredRackIdx, setHoveredRackIdx] = useState<number | null>(null);
  const [draggingItemIdx, setDraggingItemIdx] = useState<number | null>(null);
  const itemDragHoverUidRef = useRef<string | null>(null);
  const [hoveredAugSlot, setHoveredAugSlot] = useState<number | null>(null);

  const renderStateRef = useRef({
    phase,
    ownedUnits,
    enemyPreview,
    enemyBench,
    lootOrbs,
    maxBoardUnits,
    gold,
    maxInterest,
    selectedUnitUid,
    selectedItemIndex,
    itemInventory,
    playerTactician,
    selectedArena,
    boomVfxEvents,
    playerHp,
    enemyName,
    enemyHp,
    draggingUid,
    dragPos,
    hoverTarget,
    onLayoutChange,
    onCollectOrb,
  });
  renderStateRef.current = {
    phase,
    ownedUnits,
    enemyPreview,
    enemyBench,
    lootOrbs,
    maxBoardUnits,
    gold,
    maxInterest,
    selectedUnitUid,
    selectedItemIndex,
    itemInventory,
    playerTactician,
    selectedArena,
    boomVfxEvents,
    playerHp,
    enemyName,
    enemyHp,
    draggingUid,
    dragPos,
    hoverTarget,
    onLayoutChange,
    onCollectOrb,
  };
  const lastSizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 0, h: 0, dpr: 0 });

  // Preload ALL 4 HD Arenas + core playable champions so switching arenas mid-game is instant!
  useEffect(() => {
    for (const arena of ARENA_LIST) {
      const img = new Image();
      img.src = arena.imageUrl;
      img.onload = () => {
        arenaImgsRef.current.set(arena.id, img);
      };
    }

    // Warm up the first batch of champions smoothly for Bench cards
    for (const champ of PLAYABLE_CHAMPIONS) {
      if (champ.cost <= 2 || champ.cost === 7) {
        getLoadedChampionImage(champ);
      }
    }
  }, []);

  // Re-align 2.5D perspective hex grid immediately when user swaps Arena Skin!
  useEffect(() => {
    const { w, h } = lastSizeRef.current;
    if (w > 0 && h > 0) {
      const nextLayout = computeBoardLayout(w, h, selectedArena);
      layoutRef.current = nextLayout;
      renderStateRef.current.onLayoutChange(nextLayout);
      if (combatSimRef.current) {
        combatSimRef.current.updateLayout(nextLayout);
      }
      tacticianPosRef.current.customWalk = false;
    }
  }, [selectedArena, combatSimRef]);

  // Resize observer — runs ONLY when actual container dimensions change (zero flicker!)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleResize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(520, Math.floor(rect.width));
      const h = Math.max(380, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (
        lastSizeRef.current.w === w &&
        lastSizeRef.current.h === h &&
        lastSizeRef.current.dpr === dpr
      ) {
        return;
      }
      lastSizeRef.current = { w, h, dpr };

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const nextLayout = computeBoardLayout(w, h, renderStateRef.current.selectedArena);
      layoutRef.current = nextLayout;
      renderStateRef.current.onLayoutChange(nextLayout);
      if (combatSimRef.current) {
        combatSimRef.current.updateLayout(nextLayout);
      }
    };

    handleResize();
    const obs = new ResizeObserver(handleResize);
    obs.observe(el);
    return () => obs.disconnect();
  }, [combatSimRef]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const findUnitAtPos = (px: number, py: number, hitRadius = 38): OwnedUnit | null => {
    const layout = layoutRef.current;
    // 1. Always check player bench slots first
    const benchSlot = pixelToBenchSlot(px, py, layout);
    if (benchSlot !== null) {
      return (
        ownedUnits.find((u) => u.location.type === 'bench' && u.location.slot === benchSlot) ||
        null
      );
    }

    // 2. During live Combat / Round End: hit-test REAL moving Chibi coordinates (u.x, u.y) anywhere on the arena!
    const sim = combatSimRef.current;
    if ((phase === 'combat' || phase === 'round_end') && sim) {
      let bestOwned: OwnedUnit | null = null;
      let bestDist = hitRadius;
      for (const cu of sim.units) {
        if (!cu.alive || cu.team !== 'player') continue;
        const d = Math.hypot(px - cu.x, py - (cu.y - 16));
        if (d <= bestDist) {
          const match = ownedUnits.find((u) => u.uid === cu.uid);
          if (match) {
            bestDist = d;
            bestOwned = match;
          }
        }
      }
      if (bestOwned) return bestOwned;
    }

    // 3. Prep / Non-combat: check sprite proximity around every player board unit (body + head!), then exact hex!
    let nearestPrep: OwnedUnit | null = null;
    let nearestPrepDist = Math.max(34, hitRadius);
    for (const u of ownedUnits) {
      if (u.location.type !== 'board') continue;
      const pos = hexToPixel(u.location.col, u.location.row, layout);
      const d = Math.hypot(px - pos.x, py - (pos.y - 16));
      if (d <= nearestPrepDist) {
        nearestPrepDist = d;
        nearestPrep = u;
      }
    }
    if (nearestPrep) return nearestPrep;

    const hex = pixelToHex(px, py, layout);
    if (hex && hex.row >= 4) {
      return (
        ownedUnits.find(
          (u) => u.location.type === 'board' && u.location.col === hex.col && u.location.row === hex.row
        ) || null
      );
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    if (e.button === 2) {
      tacticianPosRef.current.tx = x;
      tacticianPosRef.current.ty = y;
      tacticianPosRef.current.customWalk = true;
      tacticianPosRef.current.rippleX = x;
      tacticianPosRef.current.rippleY = y;
      tacticianPosRef.current.rippleAge = 0;
      return;
    }

    const triggerOrbOpen = (orb: LootOrb) => {
      if (autoPickedOrbIdsRef.current.has(orb.id)) return;
      autoPickedOrbIdsRef.current.add(orb.id);
      let label = 'MỞ CẦU!';
      let color = '#facc15';
      if (orb.rewardType === 'gold' && orb.goldAmount) {
        label = `+${orb.goldAmount}🪙`;
        color = '#fde047';
      } else if (orb.rewardType === 'item' && orb.itemId) {
        label = `+${ITEMS[orb.itemId]?.shortName || 'Trang bị'}`;
        color = ITEMS[orb.itemId]?.color || '#38bdf8';
      } else if (orb.rewardType === 'champion' && orb.champId) {
        label = `+${CHAMPIONS[orb.champId]?.name || 'Tướng'}`;
        color = '#4ade80';
      } else if (orb.rewardType === 'anvil') {
        label = '⚒️ Đe Mảnh Đồ!';
        color = '#facc15';
      } else if (orb.rewardType === 'completed_anvil') {
        label = '⚒️ Đe Đồ Hoàn Chỉnh!';
        color = '#facc15';
      }
      orbPopupsRef.current.push({
        x: orb.x,
        y: orb.y,
        text: label,
        color,
        itemId: orb.itemId,
        age: 0,
      });
      onCollectOrb(orb.id);
    };

    for (const orb of lootOrbs) {
      if (!orb.collected && Math.hypot(x - orb.x, y - orb.y) <= 34) {
        tacticianPosRef.current.tx = orb.x;
        tacticianPosRef.current.ty = orb.y;
        tacticianPosRef.current.customWalk = true;
        tacticianPosRef.current.rippleX = orb.x;
        tacticianPosRef.current.rippleY = orb.y;
        tacticianPosRef.current.rippleAge = 0;
        triggerOrbOpen(orb);
        return;
      }
    }

    const clickedUnit = findUnitAtPos(x, y, selectedItemIndex !== null ? 52 : 38);
    if (selectedItemIndex !== null && clickedUnit) {
      onEquipItem(selectedItemIndex, clickedUnit.uid);
      return;
    }

    if (clickedUnit) {
      onSelectUnit(clickedUnit.uid);
      if (clickedUnit.lockedUntilStage) {
        return;
      }
      const canDrag = phase !== 'combat' || clickedUnit.location.type === 'bench';
      if (canDrag) {
        setDraggingUid(clickedUnit.uid);
        setDragPos({ x, y });
        onDragUnitStateChange?.(clickedUnit.uid, false);
      }
      return;
    }

    // Check if player clicked an Enemy Champion on the arena (during Combat OR Prep!) to inspect its items, stats & skill!
    if (onInspectEnemy) {
      const sim = combatSimRef.current;
      if ((phase === 'combat' || phase === 'round_end') && sim) {
        let hitEnemy: (typeof sim.units)[number] | null = null;
        let bestEnemyDist = 38;
        for (const u of sim.units) {
          if (!u.alive || u.team !== 'enemy') continue;
          const d = Math.hypot(x - u.x, y - (u.y - 16));
          if (d <= bestEnemyDist) {
            bestEnemyDist = d;
            hitEnemy = u;
          }
        }
        if (hitEnemy) {
          onSelectUnit(null);
          onInspectEnemy({
            uid: hitEnemy.uid,
            champId: hitEnemy.champId,
            stars: hitEnemy.stars,
            items: [...hitEnemy.items],
            name: enemyName,
          });
          return;
        }
      } else {
        let hitPreview: (typeof enemyPreview)[number] | null = null;
        let bestPrevDist = 34;
        for (const ep of enemyPreview) {
          const pos = hexToPixel(ep.col, ep.row, layoutRef.current);
          const d = Math.hypot(x - pos.x, y - (pos.y - 16));
          if (d <= bestPrevDist) {
            bestPrevDist = d;
            hitPreview = ep;
          }
        }
        if (!hitPreview) {
          const hex = pixelToHex(x, y, layoutRef.current);
          if (hex && hex.row < 4) {
            hitPreview = enemyPreview.find((e) => e.col === hex.col && e.row === hex.row) || null;
          }
        }
        if (hitPreview) {
          onSelectUnit(null);
          onInspectEnemy({
            champId: hitPreview.champId,
            stars: hitPreview.stars,
            items: [...hitPreview.items],
            name: enemyName,
          });
          return;
        }
      }

      // Allow clicking any Enemy Bench Champion standing on the top stone bench ABOVE the board!
      if (enemyBench && enemyBench.length > 0) {
        const lay = layoutRef.current;
        const topBenchCenterY = Math.max(40, lay.topBenchY + lay.topBenchH * 0.56);
        for (let idx = 0; idx < Math.min(9, enemyBench.length); idx++) {
          const ex = lay.topBenchStartX + (idx + 0.5) * lay.topBenchSlotW;
          if (Math.hypot(x - ex, y - (topBenchCenterY - 14)) <= Math.max(20, lay.topBenchSlotW * 0.5)) {
            onSelectUnit(null);
            onInspectEnemy({
              champId: enemyBench[idx].champId,
              stars: enemyBench[idx].stars,
              items: [],
              name: `${enemyName} (Hàng chờ)`,
            });
            return;
          }
        }
      }
    }

    onSelectUnit(null);
  };

  // Global window drag tracking so dragging a champion downward onto the Shop Dock ALWAYS sells cleanly!
  useEffect(() => {
    if (!draggingUid) return;

    const handleWindowMouseMove = (ev: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const overSell = ev.clientY >= rect.bottom - 14;
      setDragPos({ x, y });
      onDragUnitStateChange?.(draggingUid, overSell);

      if (overSell) {
        setHoverTarget(null);
        return;
      }
      const layout = layoutRef.current;
      const benchSlot = pixelToBenchSlot(x, y, layout);
      if (benchSlot !== null) {
        setHoverTarget({ type: 'bench', slot: benchSlot });
        return;
      }
      const hex = pixelToHex(x, y, layout);
      setHoverTarget(hex ? { type: 'board', col: hex.col, row: hex.row } : null);
    };

    const handleWindowMouseUp = (ev: MouseEvent) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const x = ev.clientX - rect.left;
        const y = ev.clientY - rect.top;
        const layout = layoutRef.current;

        if (ev.clientY >= rect.bottom - 14) {
          onSellUnit(draggingUid);
        } else {
          const benchSlot = pixelToBenchSlot(x, y, layout);
          if (benchSlot !== null) {
            onMoveUnit(draggingUid, { type: 'bench', slot: benchSlot });
          } else {
            const hex = pixelToHex(x, y, layout);
            if (hex && hex.row >= 4 && renderStateRef.current.phase !== 'combat') {
              onMoveUnit(draggingUid, { type: 'board', col: hex.col, row: hex.row });
            }
          }
        }
      }
      setDraggingUid(null);
      setDragPos(null);
      setHoverTarget(null);
      onDragUnitStateChange?.(null, false);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [draggingUid, onMoveUnit, onSellUnit, onDragUnitStateChange]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggingUid) return; // handled smoothly by window mousemove listener
    const { x, y } = getCanvasCoords(e);
    const layout = layoutRef.current;

    const benchSlot = pixelToBenchSlot(x, y, layout);
    if (benchSlot !== null) {
      setHoverTarget({ type: 'bench', slot: benchSlot });
      return;
    }
    const hex = pixelToHex(x, y, layout);
    if (hex) {
      setHoverTarget({ type: 'board', col: hex.col, row: hex.row });
      return;
    }
    setHoverTarget(null);
  };

  const handleMouseUp = () => {
    // Drop & Sell handled reliably by global window mouseup listener
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    const clickedUnit = findUnitAtPos(x, y);
    if (clickedUnit && phase !== 'combat') {
      onQuickToggleUnit(clickedUnit.uid);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const layout = layoutRef.current;

    // Live hit-test the moving champion (or bench/prep champion) right under the dragged item!
    const targetUnit = findUnitAtPos(x, y, 54);
    itemDragHoverUidRef.current = targetUnit ? targetUnit.uid : null;

    const benchSlot = pixelToBenchSlot(x, y, layout);
    if (benchSlot !== null) setHoverTarget({ type: 'bench', slot: benchSlot });
    else {
      const hex = pixelToHex(x, y, layout);
      setHoverTarget(hex ? { type: 'board', col: hex.col, row: hex.row } : null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    itemDragHoverUidRef.current = null;
    const itemIdxStr = e.dataTransfer.getData('text/tft-item-index');
    if (!itemIdxStr) return;
    const itemIdx = parseInt(itemIdxStr, 10);
    if (Number.isNaN(itemIdx)) return;

    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const unit = findUnitAtPos(x, y, 54);
    if (unit) onEquipItem(itemIdx, unit.uid);
  };

  // Continuous 60 FPS Smooth HD Render Loop
  useEffect(() => {
    let rafId = 0;
    const render = (nowMs: number) => {
      const time = nowMs / 1000;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) drawFrame(ctx, time, nowMs);
      }
      rafId = requestAnimationFrame(render);
    };

    const drawBoardChampionToken = (
      ctx: CanvasRenderingContext2D,
      opts: {
        champId: string;
        x: number;
        y: number;
        stars: 1 | 2 | 3;
        team: 'player' | 'enemy';
        hp: number;
        maxHp: number;
        shield: number;
        mana: number;
        maxMana: number;
        items: ItemId[];
        facing: number;
        time: number;
        attackAnim: number;
        castAnim: number;
        hitFlash: number;
        stunned: boolean;
        isSelected?: boolean;
        isMonster?: boolean;
        showName?: boolean;
        isMoving?: boolean;
        isCelebrating?: boolean;
        hexRadius: number;
      }
    ) => {
      const def = CHAMPIONS[opts.champId];
      if (!def) return;

      if (opts.isMonster && !opts.champId.startsWith('pve_')) {
        drawPixelUnit({
          ctx,
          champId: opts.champId,
          x: opts.x,
          y: opts.y,
          stars: opts.stars,
          team: opts.team,
          hp: opts.hp,
          maxHp: opts.maxHp,
          shield: opts.shield,
          mana: opts.mana,
          maxMana: opts.maxMana,
          items: opts.items,
          facing: opts.facing,
          time: opts.time,
          attackAnim: opts.attackAnim,
          castAnim: opts.castAnim,
          hitFlash: opts.hitFlash,
          stunned: opts.stunned,
          isMonster: true,
        });
        return;
      }

      // === FULL-BODY 2.5D CHARACTER FIGURINE ON THE HEX BOARD (NOT AN AVATAR CIRCLE!) ===
      drawChampionCharacter(ctx, opts);
    };

    const drawFrame = (ctx: CanvasRenderingContext2D, time: number, nowMs: number) => {
      const {
        phase: curPhase,
        ownedUnits: curOwnedUnits,
        enemyPreview: curEnemyPreview,
        enemyBench: curEnemyBench,
        lootOrbs: curLootOrbs,
        maxBoardUnits: curMaxBoardUnits,
        gold: curGold,
        maxInterest: curMaxInterest,
        selectedUnitUid: curSelectedUnitUid,
        selectedItemIndex: curSelectedItemIndex,
        itemInventory: curItemInventory,
        playerTactician: curTactician,
        selectedArena: curArenaId,
        boomVfxEvents: curBoomEvents,
        playerHp: curPlayerHp,
        enemyName: curEnemyName,
        enemyHp: curEnemyHp,
        draggingUid: curDraggingUid,
        dragPos: curDragPos,
        hoverTarget: curHoverTarget,
      } = renderStateRef.current;
      const layout = layoutRef.current;
      const { canvasW, canvasH, hexRadius } = layout;
      const arenaDef = ARENAS[curArenaId] || ARENAS.celestial_festival;

      ctx.clearRect(0, 0, canvasW, canvasH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // 1. Selected HD Arena Background drawn at exact layout.bgX/bgY/bgW/bgH (100% locked to courtyard!)
      const activeArenaImg =
        arenaImgsRef.current.get(curArenaId) || arenaImgsRef.current.get('celestial_festival');
      if (activeArenaImg) {
        ctx.save();
        ctx.drawImage(activeArenaImg, layout.bgX, layout.bgY, layout.bgW, layout.bgH);
        ctx.fillStyle = 'rgba(6, 10, 20, 0.16)';
        ctx.fillRect(0, 0, canvasW, canvasH);
        ctx.restore();
      } else {
        ctx.fillStyle = '#090e1c';
        ctx.fillRect(0, 0, canvasW, canvasH);
      }

      // 2. 2.5D Perspective Hex Board — SHOWN ONLY DURING PREP (100% HIDDEN IN COMBAT & ROUND_END!)
      const showHexGrid =
        curPhase === 'prep' || curPhase === 'augment' || curPhase === 'anvil' || curPhase === 'carousel';
      if (showHexGrid) {
        for (let row = 0; row < BOARD_ROWS; row++) {
          const { rx, ry } = getHexRadii(row, layout);
          for (let col = 0; col < BOARD_COLS; col++) {
            const { x, y } = hexToPixel(col, row, layout);
            const isPlayerHalf = row >= 4;
            const isHovered =
              curHoverTarget?.type === 'board' &&
              curHoverTarget.col === col &&
              curHoverTarget.row === row;

            const hrX = Math.max(8, rx - 1.6);
            const hrY = Math.max(6, ry - 1.3);
            drawIsoHexPath(ctx, x, y, hrX, hrY);

            if (isHovered && isPlayerHalf && (curDraggingUid || curSelectedItemIndex !== null)) {
              const pulseGlow = 0.32 + Math.sin(time * 9) * 0.08;
              ctx.save();
              ctx.fillStyle = `rgba(250, 204, 21, ${pulseGlow})`;
              ctx.shadowColor = '#facc15';
              ctx.shadowBlur = 12;
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2.4;
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            } else if (isPlayerHalf) {
              const hexGrad = ctx.createRadialGradient(x, y - hrY * 0.25, 2, x, y, hrX);
              hexGrad.addColorStop(0, isHovered ? 'rgba(250, 204, 21, 0.22)' : 'rgba(255, 255, 255, 0.08)');
              hexGrad.addColorStop(1, arenaDef.hexPlayerFill);
              ctx.fillStyle = hexGrad;
              ctx.strokeStyle = isHovered ? 'rgba(250, 204, 21, 0.72)' : arenaDef.hexPlayerStroke;
              ctx.lineWidth = isHovered ? 1.8 : 1.3;
              ctx.fill();
              ctx.stroke();

              // Crisp inner rim highlight for refined 2.5D stone-tile look
              drawIsoHexPath(ctx, x, y, Math.max(4, hrX - 3), Math.max(3, hrY - 2.4));
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
              ctx.lineWidth = 0.75;
              ctx.stroke();
            } else {
              ctx.fillStyle = 'rgba(38, 14, 34, 0.2)';
              ctx.strokeStyle = 'rgba(248, 113, 113, 0.22)';
              ctx.lineWidth = 0.95;
              ctx.fill();
              ctx.stroke();
            }
          }
        }
      }

      // 2B. AUTHENTIC TFT INTEREST ORB COLUMNS ON BOTH ARENA FLANKS (5 GOLDEN FURNACES PER SIDE!)
      const drawInterestColumn = (
        baseX: number,
        startY: number,
        stepY: number,
        litCount: number,
        isPlayerSide: boolean
      ) => {
        const orbsToDraw = 5;
        ctx.save();
        for (let i = 0; i < orbsToDraw; i++) {
          const ox = baseX + (isPlayerSide ? -i * 2.5 : i * 2.5);
          const oy = startY + i * stepY;
          const isLit = i < litCount;
          const pulse = isLit ? 0.85 + Math.sin(time * 4.5 + i * 0.9) * 0.15 : 1;

          // Stone socket base
          ctx.fillStyle = 'rgba(10, 15, 28, 0.88)';
          ctx.strokeStyle = isLit ? '#facc15' : '#334155';
          ctx.lineWidth = isLit ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.ellipse(ox, oy + 4, 10.5, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (isLit) {
            const glow = ctx.createRadialGradient(ox, oy - 1, 1, ox, oy - 1, 14 * pulse);
            glow.addColorStop(0, '#fef9c3');
            glow.addColorStop(0.45, '#facc15');
            glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(ox, oy - 1, 14 * pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#ca8a04';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(ox, oy - 1, 5.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
            ctx.beginPath();
            ctx.arc(ox, oy - 1, 4.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (isPlayerSide) {
          const ly = startY + orbsToDraw * stepY + 2;
          const tag = `+${Math.min(curMaxInterest, Math.floor(curGold / 10))}🪙`;
          ctx.font = '800 9.5px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(7, 11, 20, 0.92)';
          ctx.strokeText(tag, baseX - 5, ly);
          ctx.fillStyle = litCount > 0 ? '#fde047' : '#64748b';
          ctx.fillText(tag, baseX - 5, ly);
        }
        ctx.restore();
      };

      const playerInterestCount = Math.min(curMaxInterest, Math.floor(curGold / 10));
      const leftFlankX = Math.max(92, (layout.topLeftX + layout.botLeftX) * 0.5 - 26);
      const rightFlankX = Math.min(canvasW - 22, (layout.topRightX + layout.botRightX) * 0.5 + 24);
      const flankStepY = Math.max(20, Math.min(27, (layout.boardBottom - layout.boardTop) * 0.11));
      const flankStartY = layout.boardTop + (layout.boardBottom - layout.boardTop) * 0.24;
      drawInterestColumn(leftFlankX, flankStartY, flankStepY, playerInterestCount, true);
      drawInterestColumn(rightFlankX, flankStartY - 8, flankStepY, Math.min(5, Math.max(1, Math.floor(curGold / 12))), false);

      // Team Cap Badge beside Player side during Prep
      const usedSlots = getBoardUsedSlots(curOwnedUnits);
      const capX = Math.max(82, layout.playerPedX);
      const capY = Math.max(54, layout.playerPedY - 64);
      if (curPhase === 'prep') {
        ctx.save();
        drawRoundedRectPath(ctx, capX - 25, capY - 19, 50, 38, 8);
        ctx.fillStyle = 'rgba(10, 15, 28, 0.9)';
        ctx.fill();
        ctx.strokeStyle = usedSlots < curMaxBoardUnits ? '#38bdf8' : '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = usedSlots < curMaxBoardUnits ? '#38bdf8' : '#facc15';
        ctx.font = '700 14px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${usedSlots}/${curMaxBoardUnits}`, capX, capY - 4);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 8.5px "Be Vietnam Pro", sans-serif';
        ctx.fillText('TƯỚNG', capX, capY + 11);
        ctx.restore();
      }

      // 3. ALWAYS-VISIBLE FULL-BODY PLAYER & ENEMY TACTICIANS WITH SMOOTH TFT WALKING!
      const playerPedX = layout.playerPedX;
      const playerPedY = layout.playerPedY;
      const tp = tacticianPosRef.current;
      const dt = tp.lastFrameMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - tp.lastFrameMs) / 1000)) : 0.016;
      tp.lastFrameMs = nowMs;

      if (!tp.customWalk) {
        tp.tx = playerPedX;
        tp.ty = playerPedY;
        if (Math.hypot(tp.x - tp.tx, tp.y - tp.ty) > 160) {
          tp.x = tp.tx;
          tp.y = tp.ty;
        }
      }

      const dxT = tp.tx - tp.x;
      const dyT = tp.ty - tp.y;
      const distT = Math.hypot(dxT, dyT);
      if (distT > 1.8) {
        // Authentic smooth TFT Little Legend walking speed (~148 px/s with soft ease-out slowdown near destination)
        const maxSpeed = 148;
        const speed = distT < 28 ? Math.max(36, maxSpeed * (distT / 28)) : maxSpeed;
        const step = Math.min(distT, speed * dt);
        tp.x += (dxT / distT) * step;
        tp.y += (dyT / distT) * step;
        if (Math.abs(dxT) > 2) tp.facing = dxT >= 0 ? 1 : -1;
        tp.isMoving = true;
        tp.stepAccum += dt;
        if (tp.stepAccum >= 0.085) {
          tp.stepAccum = 0;
          tp.sparkles.push({
            x: tp.x + (Math.random() - 0.5) * 10,
            y: tp.y + 13 + (Math.random() - 0.5) * 4,
            age: 0,
            size: 2.2 + Math.random() * 1.8,
          });
        }
      } else {
        tp.x = tp.tx;
        tp.y = tp.ty;
        tp.isMoving = false;
      }

      // Draw right-click destination ripple ring on arena floor
      if (tp.rippleAge < 0.55) {
        tp.rippleAge += dt;
        const rt = tp.rippleAge / 0.55;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - rt);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2 * (1 - rt * 0.5);
        ctx.beginPath();
        ctx.ellipse(tp.rippleX, tp.rippleY + 6, 8 + rt * 22, 4 + rt * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw soft walking footstep sparkles
      for (let i = tp.sparkles.length - 1; i >= 0; i--) {
        const sp = tp.sparkles[i];
        sp.age += dt;
        if (sp.age >= 0.42) {
          tp.sparkles.splice(i, 1);
          continue;
        }
        const a = 1 - sp.age / 0.42;
        ctx.save();
        ctx.globalAlpha = a * 0.75;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y - sp.age * 10, sp.size * a, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawTacticianCharacter(
        ctx,
        tp.x,
        tp.y,
        time,
        curTactician,
        'Bạn',
        curPlayerHp,
        true,
        curPhase === 'round_end',
        tp.facing,
        tp.isMoving
      );

      // Enemy Full-Body Chibi Tactician on Built-In Top-Right Pedestal (picks from all 9 Chibi Tacticians!)
      const enemyPedX = layout.enemyPedX;
      const enemyPedY = layout.enemyPedY;
      const enemyTact: TacticianId =
        TACTICIAN_LIST[(curEnemyName.charCodeAt(0) + curEnemyName.length) % TACTICIAN_LIST.length].id;
      drawTacticianCharacter(
        ctx,
        enemyPedX,
        enemyPedY,
        time + 1.1,
        enemyTact,
        curEnemyName,
        curEnemyHp,
        false,
        false,
        -1,
        false
      );

      // Helper: Full-Body 2D Chibi Champion standing 1:1 CENTERED on its exact painted stone bench tile!
      const drawBenchChibiUnit = (
        u: OwnedUnit,
        sx: number,
        sy: number,
        sw: number,
        sh: number,
        isSelected: boolean
      ) => {
        const def = CHAMPIONS[u.champId];
        if (!def) return;
        const hpMult = u.stars === 1 ? 1 : u.stars === 2 ? 1.8 : 3.2;
        const cx = sx + sw * 0.5;
        // Foot anchor lands dead-center on the painted stone square!
        const cy = sy + sh * 0.56;
        const benchHexRadius = Math.max(22, Math.min(28, sw * 0.38));

        drawChampionCharacter(ctx, {
          champId: u.champId,
          x: cx,
          y: cy,
          stars: u.stars,
          team: 'player',
          hp: Math.round(def.maxHp * hpMult),
          maxHp: Math.round(def.maxHp * hpMult),
          shield: 0,
          mana: def.startMana,
          maxMana: def.maxMana,
          items: u.items,
          facing: 1,
          time,
          attackAnim: 0,
          castAnim: 0,
          hitFlash: 0,
          stunned: false,
          isSelected,
          showName: true,
          compactBench: true,
          hexRadius: benchHexRadius,
        });

        // Lee Sin 5-cost bench padlock overlay (locked until 4-6!)
        if (u.lockedUntilStage) {
          ctx.save();
          drawRoundedRectPath(ctx, sx + 3, sy + sh * 0.34, sw - 6, 18, 5);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.font = '800 9px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`🔒 MỞ ${u.lockedUntilStage}-${u.lockedUntilRound}`, cx, sy + sh * 0.34 + 9.5);
          ctx.restore();
        }
      };

      // 4. Built-in Arena Stone Bench Slots (1:1 aligned to the 9 painted stone squares! Subtle glow ONLY on hover/drag!)
      for (let i = 0; i < 9; i++) {
        const sx = layout.benchStartX + i * layout.benchSlotW;
        const sy = layout.benchY;
        const isHovered = curHoverTarget?.type === 'bench' && curHoverTarget.slot === i;
        if (isHovered || curDraggingUid || curSelectedItemIndex !== null) {
          drawRoundedRectPath(ctx, sx + 2, sy + 2, layout.benchSlotW - 4, layout.benchSlotH - 4, 5);
          ctx.fillStyle = isHovered ? 'rgba(250, 204, 21, 0.24)' : 'rgba(255, 255, 255, 0.04)';
          ctx.fill();
          ctx.strokeStyle = isHovered ? '#fef08a' : 'rgba(200, 155, 60, 0.34)';
          ctx.lineWidth = isHovered ? 2.2 : 1;
          ctx.stroke();
        }
      }

      // 4B. Enemy Bought Bench Champions standing cleanly on the TOP painted stone bench ABOVE the board!
      if (curEnemyBench && curEnemyBench.length > 0) {
        const topBenchCenterY = Math.max(40, layout.topBenchY + layout.topBenchH * 0.56);
        for (let i = 0; i < 9; i++) {
          const esx = layout.topBenchStartX + i * layout.topBenchSlotW;
          drawRoundedRectPath(ctx, esx + 1.5, layout.topBenchY, layout.topBenchSlotW - 3, layout.topBenchH, 4);
          ctx.fillStyle = i < curEnemyBench.length ? 'rgba(38, 14, 34, 0.36)' : 'rgba(10, 15, 28, 0.18)';
          ctx.fill();
          ctx.strokeStyle = i < curEnemyBench.length ? 'rgba(248, 113, 113, 0.45)' : 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        curEnemyBench.slice(0, 9).forEach((eu, idx) => {
          const def = CHAMPIONS[eu.champId];
          if (!def) return;
          const ex = layout.topBenchStartX + (idx + 0.5) * layout.topBenchSlotW;
          const hpMult = eu.stars === 1 ? 1 : eu.stars === 2 ? 1.8 : 3.2;
          drawChampionCharacter(ctx, {
            champId: eu.champId,
            x: ex,
            y: topBenchCenterY,
            stars: eu.stars,
            team: 'enemy',
            hp: Math.round(def.maxHp * hpMult),
            maxHp: Math.round(def.maxHp * hpMult),
            shield: 0,
            mana: def.startMana,
            maxMana: def.maxMana,
            items: [],
            facing: -1,
            time,
            attackAnim: 0,
            castAnim: 0,
            hitFlash: 0,
            stunned: false,
            showName: false,
            compactBench: true,
            hexRadius: Math.max(15, Math.min(20, layout.topBenchSlotW * 0.35)),
          });
        });
      }

      // 5. 3-Tier Authentic TFT Loot Orbs (Hộp Xám / Hộp Xanh / Hộp Vàng Hiếm!)
      // Auto-open immediately when player's Little Legend walks over an orb!
      for (const orb of curLootOrbs) {
        if (orb.collected || autoPickedOrbIdsRef.current.has(orb.id)) continue;

        if (Math.hypot(tp.x - orb.x, tp.y - orb.y) <= 38) {
          autoPickedOrbIdsRef.current.add(orb.id);
          let label = 'MỞ CẦU!';
          let color = '#facc15';
          if (orb.rewardType === 'gold' && orb.goldAmount) {
            label = `+${orb.goldAmount}🪙`;
            color = '#fde047';
          } else if (orb.rewardType === 'item' && orb.itemId) {
            label = `+${ITEMS[orb.itemId]?.shortName || 'Trang bị'}`;
            color = ITEMS[orb.itemId]?.color || '#38bdf8';
          } else if (orb.rewardType === 'champion' && orb.champId) {
            label = `+${CHAMPIONS[orb.champId]?.name || 'Tướng'}`;
            color = '#4ade80';
          } else if (orb.rewardType === 'anvil') {
            label = '⚒️ Đe Mảnh Đồ!';
            color = '#facc15';
          } else if (orb.rewardType === 'completed_anvil') {
            label = '⚒️ Đe Đồ Hoàn Chỉnh!';
            color = '#facc15';
          }
          orbPopupsRef.current.push({
            x: orb.x,
            y: orb.y,
            text: label,
            color,
            itemId: orb.itemId,
            age: 0,
          });
          renderStateRef.current.onCollectOrb(orb.id);
          continue;
        }

        const pulse = 1 + Math.sin(time * 5.5 + orb.spawnTime) * 0.12;
        const isGold = orb.tier === 'gold';
        const isBlue = orb.tier === 'rare';
        const orbColor = isGold ? '#facc15' : isBlue ? '#38bdf8' : '#cbd5e1';
        const coreColor = isGold ? '#fef08a' : isBlue ? '#bae6fd' : '#f8fafc';
        const tierLabel =
          orb.rewardType === 'completed_anvil'
            ? '⚒️ ĐE ĐỒ LỚN!'
            : orb.rewardType === 'anvil'
            ? '⚒️ ĐE ĐỒ!'
            : isGold
            ? 'VÀNG!'
            : isBlue
            ? 'XANH'
            : 'XÁM';
        const r = (isGold ? 22 : isBlue ? 19 : 16) * pulse;

        ctx.save();
        // Ground contact ring
        ctx.strokeStyle = orbColor + 'aa';
        ctx.lineWidth = isGold ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.ellipse(orb.x, orb.y + 8, r * 0.85, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating rays for rare Gold Orbs!
        if (isGold) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
          ctx.lineWidth = 2;
          for (let i = 0; i < 6; i++) {
            const a = time * 2.2 + (i * Math.PI * 2) / 6;
            ctx.beginPath();
            ctx.moveTo(orb.x + Math.cos(a) * 8, orb.y + Math.sin(a) * 8);
            ctx.lineTo(orb.x + Math.cos(a) * (r + 5), orb.y + Math.sin(a) * (r + 5));
            ctx.stroke();
          }
        }

        const orbGrad = ctx.createRadialGradient(orb.x - 3, orb.y - 3, 2, orb.x, orb.y, r);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.35, coreColor);
        orbGrad.addColorStop(0.7, orbColor);
        orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '800 10px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(7, 11, 20, 0.9)';
        ctx.strokeText(tierLabel, orb.x, orb.y - r - 4);
        ctx.fillStyle = coreColor;
        ctx.fillText(tierLabel, orb.x, orb.y - r - 4);
        ctx.restore();
      }

      // Render burst + revealed reward popups whenever an orb is opened!
      for (let i = orbPopupsRef.current.length - 1; i >= 0; i--) {
        const pop = orbPopupsRef.current[i];
        pop.age += dt;
        if (pop.age >= 1.35) {
          orbPopupsRef.current.splice(i, 1);
          continue;
        }
        const t = pop.age / 1.35;
        const alpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
        const riseY = pop.y - 14 - t * 38;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Expanding opening shockwave ring in the first 0.4s
        if (pop.age < 0.4) {
          const rt = pop.age / 0.4;
          ctx.strokeStyle = pop.color;
          ctx.lineWidth = 2.6 * (1 - rt);
          ctx.beginPath();
          ctx.arc(pop.x, pop.y, 12 + rt * 32, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (pop.itemId) {
          const itImg = getLoadedItemImage(pop.itemId);
          if (itImg) {
            ctx.drawImage(itImg, pop.x - 13, riseY - 30, 26, 26);
          }
        }
        ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(7, 11, 20, 0.94)';
        ctx.strokeText(pop.text, pop.x, riseY);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, riseY);
        ctx.restore();
      }

      // 6. Units Rendering (Combat vs Prep)
      const sim = combatSimRef.current;

      if ((curPhase === 'combat' || curPhase === 'round_end') && sim) {
        const sorted = [...sim.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
        for (const u of sorted) {
          const isItemDropTarget = u.team === 'player' && itemDragHoverUidRef.current === u.uid;
          if (isItemDropTarget) {
            ctx.save();
            const pulse = 1 + Math.sin(time * 12) * 0.08;
            ctx.strokeStyle = '#fde047';
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(u.x, u.y + 4, 28 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          drawBoardChampionToken(ctx, {
            champId: u.champId,
            x: u.x,
            y: u.y,
            stars: u.stars,
            team: u.team,
            hp: u.hp,
            maxHp: u.maxHp,
            shield: u.shield,
            mana: u.mana,
            maxMana: u.maxMana,
            items: u.items,
            facing: u.facing,
            time,
            attackAnim: u.attackAnimTimer,
            castAnim: u.castAnimTimer,
            hitFlash: u.hitFlashTimer,
            stunned: u.stunTimer > 0,
            isSelected: u.uid === curSelectedUnitUid || isItemDropTarget,
            isMonster: u.isMonster,
            showName: false,
            isMoving: Math.hypot(u.targetX - u.x, u.targetY - u.y) > 3.5,
            isCelebrating: curPhase === 'round_end' && sim.winner === u.team,
            hexRadius,
          });
          if (isItemDropTarget && curSelectedItemIndex !== null && curItemInventory[curSelectedItemIndex]) {
            const dragItemId = curItemInventory[curSelectedItemIndex];
            const ownedMatch = curOwnedUnits.find((ou) => ou.uid === u.uid);
            const existingComp = ownedMatch?.items.find((it) => isComponentItem(it));
            const combinedPreview =
              isComponentItem(dragItemId) && existingComp && isComponentItem(existingComp)
                ? combineComponents(dragItemId, existingComp)
                : null;
            const tagText = combinedPreview
              ? `⚒️ GHÉP: ${ITEMS[combinedPreview].shortName}`
              : `✨ LẮP: ${ITEMS[dragItemId].shortName}`;
            ctx.save();
            ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
            const tw = ctx.measureText(tagText).width + 14;
            drawRoundedRectPath(ctx, u.x - tw / 2, u.y - 78, tw, 18, 6);
            ctx.fillStyle = 'rgba(8, 12, 26, 0.94)';
            ctx.fill();
            ctx.strokeStyle = combinedPreview ? '#facc15' : '#4ade80';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = combinedPreview ? '#fef08a' : '#86efac';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tagText, u.x, u.y - 69);
            ctx.restore();
          }
        }

        for (const u of curOwnedUnits) {
          if (u.location.type !== 'bench' || u.uid === curDraggingUid) continue;
          const sx = layout.benchStartX + u.location.slot * layout.benchSlotW;
          drawBenchChibiUnit(u, sx, layout.benchY, layout.benchSlotW, layout.benchSlotH, u.uid === curSelectedUnitUid);
        }

        for (const fx of sim.effects) drawPixelSpellVfx(ctx, fx);
        for (const p of sim.projectiles) drawPixelProjectile(ctx, p);

        for (const ft of sim.floatingTexts) {
          const alpha = Math.max(0, 1 - ft.age / ft.duration);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = ft.isCrit
            ? `800 ${Math.round(16 * ft.scale)}px "Be Vietnam Pro", sans-serif`
            : `700 ${Math.round(12.5 * ft.scale)}px "Be Vietnam Pro", sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(7, 11, 20, 0.92)';
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }
      } else {
        for (const e of curEnemyPreview) {
          const pos = hexToPixel(e.col, e.row, layout);
          const def = CHAMPIONS[e.champId];
          if (!def) continue;
          const hpMult = e.stars === 1 ? 1 : e.stars === 2 ? 1.8 : 3.2;
          drawBoardChampionToken(ctx, {
            champId: e.champId,
            x: pos.x,
            y: pos.y,
            stars: e.stars,
            team: 'enemy',
            hp: Math.round(def.maxHp * hpMult),
            maxHp: Math.round(def.maxHp * hpMult),
            shield: 0,
            mana: def.startMana,
            maxMana: def.maxMana,
            items: e.items,
            facing: -1,
            time,
            attackAnim: 0,
            castAnim: 0,
            hitFlash: 0,
            stunned: false,
            isMonster: def.isMonster,
            showName: !def.isMonster,
            hexRadius,
          });
        }

        for (const u of curOwnedUnits) {
          if (u.uid === curDraggingUid) continue;
          const def = CHAMPIONS[u.champId];
          if (!def) continue;
          const hpMult = u.stars === 1 ? 1 : u.stars === 2 ? 1.8 : 3.2;

          if (u.location.type === 'bench') {
            const sx = layout.benchStartX + u.location.slot * layout.benchSlotW;
            drawBenchChibiUnit(
              u,
              sx,
              layout.benchY,
              layout.benchSlotW,
              layout.benchSlotH,
              u.uid === curSelectedUnitUid || itemDragHoverUidRef.current === u.uid
            );
          } else {
            const pos = hexToPixel(u.location.col, u.location.row, layout);
            drawBoardChampionToken(ctx, {
              champId: u.champId,
              x: pos.x,
              y: pos.y,
              stars: u.stars,
              team: 'player',
              hp: Math.round(def.maxHp * hpMult),
              maxHp: Math.round(def.maxHp * hpMult),
              shield: 0,
              mana: def.startMana,
              maxMana: def.maxMana,
              items: u.items,
              facing: 1,
              time,
              attackAnim: 0,
              castAnim: 0,
              hitFlash: 0,
              stunned: false,
              isSelected: u.uid === curSelectedUnitUid || itemDragHoverUidRef.current === u.uid,
              showName: true,
              hexRadius,
            });
          }

          if (curSelectedItemIndex !== null && (curHoverTarget || itemDragHoverUidRef.current)) {
            const matchesHover =
              itemDragHoverUidRef.current === u.uid ||
              (curHoverTarget?.type === 'board' &&
                u.location.type === 'board' &&
                curHoverTarget.col === u.location.col &&
                curHoverTarget.row === u.location.row) ||
              (curHoverTarget?.type === 'bench' &&
                u.location.type === 'bench' &&
                curHoverTarget.slot === u.location.slot);
            if (matchesHover) {
              const heldItem = curItemInventory[curSelectedItemIndex];
              if (heldItem && isComponentItem(heldItem)) {
                const existingComp = u.items.find((it) => isComponentItem(it));
                if (existingComp && isComponentItem(existingComp)) {
                  const resultId = combineComponents(heldItem, existingComp);
                  if (resultId) {
                    const resDef = ITEMS[resultId];
                    const pos =
                      u.location.type === 'board'
                        ? hexToPixel(u.location.col, u.location.row, layout)
                        : {
                            x: layout.benchStartX + (u.location.slot + 0.5) * layout.benchSlotW,
                            y: layout.benchY + 12,
                          };
                    ctx.save();
                    drawRoundedRectPath(ctx, pos.x - 68, pos.y - 70, 136, 26, 6);
                    ctx.fillStyle = 'rgba(10, 15, 28, 0.94)';
                    ctx.fill();
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#fef08a';
                    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(`→ ${resDef.shortName}`, pos.x, pos.y - 53);
                    ctx.restore();
                  }
                }
              }
            }
          }
        }
      }

      // 7. LIVE ANIMATED BOOM (CHƯỞNG LỰC) BEAMS & EXPLOSIONS!
      for (const bev of curBoomEvents) {
        drawBoomVfx(ctx, bev, nowMs);
      }

      if (curDraggingUid && curDragPos) {
        const u = curOwnedUnits.find((o) => o.uid === curDraggingUid);
        if (u) {
          const def = CHAMPIONS[u.champId];
          const hpMult = u.stars === 1 ? 1 : u.stars === 2 ? 1.8 : 3.2;
          if (def) {
            drawChampionCharacter(ctx, {
              champId: u.champId,
              x: curDragPos.x,
              y: curDragPos.y,
              stars: u.stars,
              team: 'player',
              hp: Math.round(def.maxHp * hpMult),
              maxHp: Math.round(def.maxHp * hpMult),
              shield: 0,
              mana: def.startMana,
              maxMana: def.maxMana,
              items: u.items,
              facing: 1,
              time,
              attackAnim: 0,
              castAnim: 0,
              hitFlash: 0,
              stunned: false,
              isSelected: true,
              showName: true,
              compactBench: curDragPos.y >= layout.benchY - 8,
              hexRadius,
            });
          }
        }
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [combatSimRef]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: draggingUid
          ? 'grabbing'
          : selectedItemIndex !== null
          ? 'crosshair'
          : 'default',
      }}
    >
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onContextMenu={(e) => e.preventDefault()}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />

      {/* === TRỤ LÕI NĂNG LƯỢNG (AUTHENTIC TFT AUGMENT PILLAR ON LEFT FLANK OF ARENA!) === */}
      <div
        style={{
          position: 'absolute',
          left: 8,
          top: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 5,
          padding: '6px 6px 8px',
          background: 'linear-gradient(180deg, rgba(14, 22, 42, 0.92), rgba(7, 11, 22, 0.94))',
          border: '1.5px solid #c89b3c',
          borderRadius: 10,
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.72)',
          zIndex: 20,
        }}
      >
        <div
          style={{
            fontSize: 8.5,
            fontWeight: 800,
            color: '#facc15',
            letterSpacing: 0.6,
          }}
        >
          TRỤ LÕI
        </div>
        {[0, 1, 2].map((slot) => {
          const augId = activeAugments[slot];
          const aug = augId ? AUGMENT_MAP[augId] : null;
          const tierColor = !aug
            ? '#334155'
            : aug.tier === 'prismatic'
            ? '#e879f9'
            : aug.tier === 'gold'
            ? '#facc15'
            : '#cbd5e1';
          const tierBg = !aug
            ? 'rgba(9, 13, 24, 0.85)'
            : aug.tier === 'prismatic'
            ? 'radial-gradient(circle, rgba(168,85,247,0.55) 0%, rgba(14,165,233,0.35) 100%)'
            : aug.tier === 'gold'
            ? 'radial-gradient(circle, rgba(250,204,21,0.4) 0%, rgba(120,53,15,0.5) 100%)'
            : 'radial-gradient(circle, rgba(226,232,240,0.35) 0%, rgba(51,65,85,0.6) 100%)';

          return (
            <div
              key={slot}
              onMouseEnter={() => setHoveredAugSlot(slot)}
              onMouseLeave={() => setHoveredAugSlot((prev) => (prev === slot ? null : prev))}
              style={{
                position: 'relative',
                width: 34,
                height: 34,
                borderRadius: 8,
                background: tierBg,
                border: `2px solid ${tierColor}`,
                boxShadow: aug ? `0 0 10px ${tierColor}66` : 'inset 0 0 6px rgba(0,0,0,0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: aug ? 16 : 12,
                color: aug ? '#ffffff' : '#475569',
                cursor: 'help',
              }}
            >
              {aug ? aug.icon : '◇'}
              {hoveredAugSlot === slot && (
                <div
                  className="pixel-panel-gold"
                  style={{
                    position: 'absolute',
                    left: 'calc(100% + 10px)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 245,
                    padding: 10,
                    zIndex: 90,
                    pointerEvents: 'none',
                    background: 'rgba(8, 12, 24, 0.97)',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.88)',
                    textAlign: 'left',
                  }}
                >
                  {aug ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <span style={{ fontSize: 16 }}>{aug.icon}</span>
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: tierColor }}>
                            {aug.name}
                          </div>
                          <div style={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 700 }}>
                            {aug.tier === 'prismatic'
                              ? 'Lõi Kim Cương'
                              : aug.tier === 'gold'
                              ? 'Lõi Vàng'
                              : 'Lõi Bạc'}{' '}
                            · Ô #{slot + 1}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: '#e2e8f0', lineHeight: 1.4 }}>
                        {aug.description}
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      Ô Lõi Năng Lượng #{slot + 1} — Mở khóa ở vòng{' '}
                      <strong style={{ color: '#facc15' }}>
                        {slot === 0 ? '2-1' : slot === 1 ? '3-2' : '4-2'}
                      </strong>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* === COLLAPSIBLE AUTHENTIC TFT ITEM BENCH RIGHT BESIDE THE 9-SLOT BENCH === */}
      {itemRackCollapsed ? (
        <button
          onClick={() => setItemRackCollapsed(false)}
          title="Mở rộng Kho Trang Bị"
          style={{
            position: 'absolute',
            left: 8,
            bottom: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            padding: '8px 6px',
            background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.94), rgba(8, 12, 24, 0.96))',
            border: '2px solid #c89b3c',
            borderRadius: 8,
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.72)',
            color: '#facc15',
            fontSize: 10.5,
            fontWeight: 700,
            fontFamily: 'var(--font-ui)',
            cursor: 'pointer',
            zIndex: 18,
          }}
        >
          <span style={{ fontSize: 15 }}>🎒</span>
          <span>({itemInventory.length})</span>
          <span style={{ fontSize: 10, color: '#94a3b8' }}>▶</span>
        </button>
      ) : (
        <div
          style={{
            position: 'absolute',
            left: 8,
            bottom: 12,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            padding: '5px 5px 6px',
            background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.94), rgba(8, 12, 24, 0.96))',
            border: '2px solid #c89b3c',
            borderRadius: 8,
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.78)',
            zIndex: 18,
          }}
        >
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 3,
              marginBottom: 1,
            }}
          >
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#facc15',
                letterSpacing: 0.3,
              }}
            >
              ĐỒ ({itemInventory.length}/10)
            </span>
            <button
              onClick={() => {
                setItemRackCollapsed(true);
                setHoveredRackItem(null);
              }}
              title="Thu gọn Kho Trang Bị"
              style={{
                background: 'rgba(30, 41, 59, 0.85)',
                border: '1px solid #475569',
                borderRadius: 4,
                color: '#cbd5e1',
                fontSize: 9,
                lineHeight: 1,
                padding: '2px 4px',
                cursor: 'pointer',
              }}
            >
              ◀
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 32px)', gap: 3 }}>
          {Array.from({ length: 10 }).map((_, idx) => {
            const itemId = itemInventory[idx];
            const item = itemId ? ITEMS[itemId] : null;
            const isSelected = selectedItemIndex === idx;
            const activeSourceIdx = draggingItemIdx !== null ? draggingItemIdx : selectedItemIndex;
            const sourceItemId =
              activeSourceIdx !== null && activeSourceIdx !== idx ? itemInventory[activeSourceIdx] : null;
            const craftPreviewId =
              sourceItemId &&
              itemId &&
              isComponentItem(sourceItemId) &&
              isComponentItem(itemId)
                ? combineComponents(sourceItemId, itemId)
                : null;
            const isCraftTarget = Boolean(craftPreviewId && hoveredRackIdx === idx);

            return (
              <div
                key={idx}
                draggable={!!item}
                onDragStart={(e) => {
                  if (!item) return;
                  e.dataTransfer.setData('text/tft-item-index', String(idx));
                  setDraggingItemIdx(idx);
                  onSelectItem(idx);
                }}
                onDragEnd={() => {
                  setDraggingItemIdx(null);
                  setHoveredRackIdx(null);
                  itemDragHoverUidRef.current = null;
                }}
                onDragOver={(e) => {
                  if (draggingItemIdx !== null && draggingItemIdx !== idx && itemId) {
                    const srcId = itemInventory[draggingItemIdx];
                    if (srcId && isComponentItem(srcId) && isComponentItem(itemId) && combineComponents(srcId, itemId)) {
                      e.preventDefault();
                      setHoveredRackIdx(idx);
                    }
                  }
                }}
                onDragLeave={() => {
                  setHoveredRackIdx((prev) => (prev === idx ? null : prev));
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const srcStr = e.dataTransfer.getData('text/tft-item-index');
                  const srcIdx = parseInt(srcStr, 10);
                  setDraggingItemIdx(null);
                  setHoveredRackIdx(null);
                  if (!Number.isNaN(srcIdx) && srcIdx !== idx) {
                    onCombineInventoryItems(srcIdx, idx);
                  }
                }}
                onClick={() => {
                  if (!item) {
                    onSelectItem(null);
                    return;
                  }
                  if (
                    selectedItemIndex !== null &&
                    selectedItemIndex !== idx &&
                    itemInventory[selectedItemIndex] &&
                    isComponentItem(itemInventory[selectedItemIndex]) &&
                    isComponentItem(item.id) &&
                    combineComponents(itemInventory[selectedItemIndex], item.id)
                  ) {
                    onCombineInventoryItems(selectedItemIndex, idx);
                    return;
                  }
                  onSelectItem(isSelected ? null : idx);
                }}
                onMouseEnter={() => {
                  setHoveredRackIdx(idx);
                  if (item) setHoveredRackItem(item.id);
                }}
                onMouseLeave={() => {
                  setHoveredRackIdx((prev) => (prev === idx ? null : prev));
                  setHoveredRackItem(null);
                }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isCraftTarget
                    ? 'radial-gradient(circle, rgba(250, 204, 21, 0.45) 0%, #090d16 100%)'
                    : item
                    ? 'radial-gradient(circle, #1e293b 0%, #090d16 100%)'
                    : 'rgba(9, 13, 22, 0.65)',
                  border: `2px solid ${
                    isCraftTarget
                      ? '#fef08a'
                      : craftPreviewId
                      ? '#4ade80'
                      : isSelected
                      ? '#fde047'
                      : item
                      ? item.color
                      : '#26334d'
                  }`,
                  boxShadow: isCraftTarget
                    ? '0 0 14px rgba(250, 204, 21, 0.95)'
                    : isSelected
                    ? '0 0 12px rgba(250, 204, 21, 0.85)'
                    : 'inset 0 0 4px rgba(0,0,0,0.7)',
                  cursor: item ? 'grab' : 'default',
                  position: 'relative',
                }}
              >
                {item ? (
                  <ItemPixelIcon itemId={item.id} size={22} />
                ) : (
                  <div style={{ width: 5, height: 5, background: '#1e293b', transform: 'rotate(45deg)' }} />
                )}
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* Instant Inventory Combine Preview Banner when dragging or selecting a component over another component! */}
      {(() => {
        const srcIdx = draggingItemIdx !== null ? draggingItemIdx : selectedItemIndex;
        if (srcIdx === null || hoveredRackIdx === null || srcIdx === hoveredRackIdx) return null;
        const a = itemInventory[srcIdx];
        const b = itemInventory[hoveredRackIdx];
        if (!a || !b || !isComponentItem(a) || !isComponentItem(b)) return null;
        const resId = combineComponents(a, b);
        if (!resId || !ITEMS[resId]) return null;
        const res = ITEMS[resId];
        return (
          <div
            className="pixel-panel-gold"
            style={{
              position: 'absolute',
              left: 92,
              bottom: 205,
              padding: '8px 12px',
              borderRadius: 8,
              zIndex: 55,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(8, 12, 24, 0.97)',
              boxShadow: '0 8px 24px rgba(250, 204, 21, 0.35)',
            }}
          >
            <ItemPixelIcon itemId={a} size={20} />
            <span style={{ color: '#94a3b8', fontWeight: 800 }}>+</span>
            <ItemPixelIcon itemId={b} size={20} />
            <span style={{ color: '#facc15', fontWeight: 800 }}>→</span>
            <ItemPixelIcon itemId={resId} size={26} />
            <div>
              <div style={{ fontSize: 10, color: '#4ade80', fontWeight: 800 }}>⚒️ THẢ HOẶC BẤM ĐỂ GHÉP NGAY!</div>
              <div style={{ fontSize: 13, color: '#fef08a', fontWeight: 800 }}>{res.name}</div>
            </div>
          </div>
        );
      })()}

      {/* TFT Item Rack Hover Tooltip */}
      {hoveredRackItem && ITEMS[hoveredRackItem] && (
        <div
          className="pixel-panel-gold"
          style={{
            position: 'absolute',
            left: 92,
            bottom: 16,
            width: 265,
            padding: 10,
            borderRadius: 8,
            zIndex: 45,
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#090d16',
                border: `2px solid ${ITEMS[hoveredRackItem].color}`,
              }}
            >
              <ItemPixelIcon itemId={hoveredRackItem} size={24} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#facc15' }}>
                {ITEMS[hoveredRackItem].name}
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>
                {ITEMS[hoveredRackItem].isConsumable
                  ? 'Vật phẩm tiêu hao (Kéo/bấm lên tướng)'
                  : ITEMS[hoveredRackItem].isComponent
                  ? 'Mảnh trang bị (Kéo lên tướng để ghép)'
                  : ITEMS[hoveredRackItem].grantsTrait
                  ? 'Ấn Tộc / Hệ (Cộng thêm Tộc/Hệ cho tướng!)'
                  : ITEMS[hoveredRackItem].grantsTeamSize
                  ? 'Vật phẩm Chiến Thuật Gia (+1 Slot đội hình!)'
                  : 'Trang bị hoàn chỉnh'}
              </div>
            </div>
          </div>

          <div style={{ fontSize: 11, color: '#38bdf8', marginBottom: 4 }}>
            {formatItemStatsList(hoveredRackItem).join(' · ')}
          </div>

          {ITEMS[hoveredRackItem].passive && (
            <div style={{ fontSize: 11, color: '#e2e8f0', lineHeight: 1.35, marginBottom: 6 }}>
              {ITEMS[hoveredRackItem].passive}
            </div>
          )}

          {/* Completed Item Recipe & Mobalytics/OP.GG Meta Info */}
          {ITEMS[hoveredRackItem].recipe && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 6px',
                marginBottom: 6,
                background: '#090e1c',
                border: '1px solid #1e293b',
                borderRadius: 5,
                fontSize: 10.5,
                color: '#cbd5e1',
              }}
            >
              <span style={{ color: '#94a3b8' }}>Công thức:</span>
              <ItemPixelIcon itemId={ITEMS[hoveredRackItem].recipe![0]} size={16} />
              <span>+</span>
              <ItemPixelIcon itemId={ITEMS[hoveredRackItem].recipe![1]} size={16} />
              <span style={{ color: '#fef08a', fontWeight: 700 }}>
                ({ITEMS[ITEMS[hoveredRackItem].recipe![0]].shortName} + {ITEMS[ITEMS[hoveredRackItem].recipe![1]].shortName})
              </span>
            </div>
          )}

          {(() => {
            const meta = getItemMetaInfo(hoveredRackItem);
            if (!meta) return null;
            const tierColor = meta.tier === 'S' ? '#facc15' : meta.tier === 'A' ? '#38bdf8' : '#94a3b8';
            return (
              <div
                style={{
                  padding: '5px 7px',
                  background: 'rgba(15, 23, 42, 0.85)',
                  borderLeft: `3px solid ${tierColor}`,
                  borderRadius: 4,
                  fontSize: 10,
                  marginBottom: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ color: tierColor, fontWeight: 800 }}>
                    📊 Meta Tier {meta.tier} · {meta.category}
                  </span>
                  <span style={{ color: '#4ade80', fontWeight: 700 }}>TB {meta.avgPlace}</span>
                </div>
                <div style={{ color: '#cbd5e1', lineHeight: 1.3 }}>
                  <strong style={{ color: '#7dd3fc' }}>Hợp với:</strong> {meta.bestFor}
                </div>
              </div>
            );
          })()}

          {isComponentItem(hoveredRackItem) && (
            <div style={{ borderTop: '1px solid #334155', paddingTop: 6 }}>
              <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 4 }}>Công thức ghép:</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                {COMPONENT_IDS.map((other) => {
                  const res = combineComponents(hoveredRackItem, other);
                  if (!res) return null;
                  return (
                    <div key={other} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#cbd5e1' }}>
                      <span>+</span>
                      <ItemPixelIcon itemId={other} size={14} />
                      <span>=</span>
                      <ItemPixelIcon itemId={res} size={14} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ITEMS[res].shortName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selected item helper banner */}
      {selectedItemIndex !== null && itemInventory[selectedItemIndex] && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '5px 14px',
            background: 'rgba(15, 23, 42, 0.94)',
            border: '2px solid #facc15',
            borderRadius: 8,
            color: '#fef08a',
            fontSize: 12,
            fontWeight: 700,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            zIndex: 10,
          }}
        >
          <ItemPixelIcon itemId={itemInventory[selectedItemIndex]} size={16} />
          <span>
            Đang chọn: {ITEMS[itemInventory[selectedItemIndex]].name} — Nhấp vào tướng để lắp/ghép!
          </span>
        </div>
      )}

      {/* Center Round Result / Phase Banner */}
      {roundBanner && (
        <div
          style={{
            position: 'absolute',
            top: '36%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            padding: '14px 28px',
            background: 'rgba(8, 12, 24, 0.92)',
            border: `2.5px solid ${roundBanner.color}`,
            borderRadius: 12,
            boxShadow: `0 0 32px ${roundBanner.color}66`,
            textAlign: 'center',
            pointerEvents: 'none',
            zIndex: 12,
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 800, color: roundBanner.color, letterSpacing: 1 }}>
            {roundBanner.text}
          </div>
          {roundBanner.sub && (
            <div style={{ marginTop: 5, fontSize: 13, color: '#e2e8f0', fontWeight: 600 }}>
              {roundBanner.sub}
            </div>
          )}
        </div>
      )}

      {/* DRAMATIC 60 FPS ANIMATED CANVAS FINISHER CUTSCENE (9 UNIQUE FINISHERS MATCHING EVERY TACTICIAN NAME!) */}
      {finisherEvent && <FinisherOverlay event={finisherEvent} />}
    </div>
  );
};
