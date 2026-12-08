import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { CHAMPIONS, PLAYABLE_CHAMPIONS } from '../data/champions';
import {
  BASE_COMPONENT_IDS,
  COMPLETED_ITEMS,
  EMBLEM_COMPONENT_IDS,
  EMBLEM_ITEMS,
  ITEMS,
  TACTICIAN_ITEMS,
} from '../data/items';
import { TACTICIAN_LIST } from '../data/traits';
import { getChampionPortraitSrc } from '../engine/portraitGenerator';
import { EncounterDef, ItemId, TacticianId } from '../types/game';
import { ItemPixelIcon } from './ItemPixelIcon';

export interface CarouselSlot {
  id: number;
  champId: string;
  stars: 1 | 2;
  itemId: ItemId;
  takenBy: string | null;
}

export interface CarouselContestant {
  id: string;
  name: string;
  hp: number;
  prevHp?: number;
  lastDamageTaken?: number;
  tacticianId?: TacticianId;
  isPlayer: boolean;
}

interface CarouselModalProps {
  stage: number;
  round: number;
  encounter?: EncounterDef | null;
  playerTactician?: TacticianId;
  contestants: CarouselContestant[];
  onComplete: (picked: { champId: string; stars: 1 | 2; itemId: ItemId }) => void;
}

interface RunnerEntity {
  id: string;
  name: string;
  hp: number;
  isPlayer: boolean;
  tacticianId: TacticianId;
  waveIdx: number;
  cageX: number;
  cageY: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: number;
  released: boolean;
  pickedSlotId: number | null;
  targetSlotId: number | null;
  isMoving: boolean;
}

const COST_BORDER: Record<number, string> = {
  1: '#94a3b8',
  2: '#34d399',
  3: '#38bdf8',
  4: '#c084fc',
  5: '#facc15',
  7: '#f472b6',
};

const ARENA_SIZE = 500;
const HALF = ARENA_SIZE / 2;
const CHAMP_RING_R = 132;
const CAGE_RING_R = 212;
const TOUCH_RADIUS = 38;
const RUN_SPEED = 235; // px/sec across logical 500x500 arena

function pickChampByCost(minCost: number, maxCost: number): string {
  const pool = PLAYABLE_CHAMPIONS.filter((c) => !c.locked && c.cost >= minCost && c.cost <= maxCost);
  const c = pool[Math.floor(Math.random() * pool.length)];
  return c ? c.id : 'sett';
}

function generateCarouselPool(
  stage: number,
  round: number,
  encounter?: EncounterDef | null
): { slots: CarouselSlot[]; themeLabel: string } {
  const shuffledBase = [...BASE_COMPONENT_IDS].sort(() => Math.random() - 0.5);
  const slots: CarouselSlot[] = [];
  let themeLabel = 'Mảnh Trang Bị Thành Phần';

  if (stage === 1 && round === 1) {
    const minC =
      encounter?.id === 'three_cost_start' ? 3 : encounter?.id === 'two_cost_start' ? 2 : 1;
    const stars: 1 | 2 = encounter?.id === 'upgraded_start' ? 2 : 1;
    themeLabel =
      encounter?.id === 'upgraded_start'
        ? 'Kỳ Ngộ: Tướng 2★ Mở Đầu'
        : minC > 1
        ? `Kỳ Ngộ: Tướng ${minC} Vàng Mở Đầu`
        : 'Đi Chợ Mở Đầu 1-1 · 1 Tướng + 1 Mảnh Đồ';

    for (let i = 0; i < 9; i++) {
      const itemId: ItemId =
        i < 8
          ? shuffledBase[i]
          : BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
      slots.push({
        id: i,
        champId: pickChampByCost(minC, minC),
        stars,
        itemId,
        takenBy: null,
      });
    }
    return { slots, themeLabel };
  }

  if (stage === 2 || stage === 3) {
    const isSpatRound = Math.random() < 0.18;
    const costPattern =
      stage === 2 ? [1, 1, 2, 2, 2, 3, 3, 1, 2] : [2, 2, 3, 3, 3, 4, 4, 2, 3];
    themeLabel = isSpatRound
      ? '✨ Vòng Đặc Biệt: Xẻng Vàng / Chảo Vàng!'
      : stage === 2
      ? 'Vòng 2-4 · Tướng 1–3 Vàng & Mảnh Trang Bị'
      : 'Vòng 3-4 · Tướng 2–4 Vàng & Mảnh Trang Bị';

    for (let i = 0; i < 9; i++) {
      let itemId: ItemId =
        i < 8
          ? shuffledBase[i]
          : BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
      if (isSpatRound && i < 3) {
        itemId = EMBLEM_COMPONENT_IDS[i % 2];
      }
      const cCost = costPattern[i % costPattern.length];
      slots.push({
        id: i,
        champId: pickChampByCost(cCost, cCost),
        stars: 1,
        itemId,
        takenBy: null,
      });
    }
    return { slots, themeLabel };
  }

  if (stage === 4) {
    const specialRoll = Math.random();
    const isCompletedRound = specialRoll < 0.35;
    const isEmblemRound = !isCompletedRound && specialRoll < 0.55;
    themeLabel = isCompletedRound
      ? '🔥 Vòng 4-4 Mùa 19: Trang Bị Hoàn Chỉnh!'
      : isEmblemRound
      ? '✨ Vòng 4-4 Mùa 19: Ấn Tộc / Hệ!'
      : 'Vòng 4-4 · Tướng 3–4 Vàng & Mảnh Trang Bị';

    for (let i = 0; i < 9; i++) {
      let itemId: ItemId;
      if (isCompletedRound) {
        itemId = COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;
      } else if (isEmblemRound) {
        itemId = EMBLEM_ITEMS[Math.floor(Math.random() * EMBLEM_ITEMS.length)].id;
      } else {
        itemId =
          i < 8
            ? shuffledBase[i]
            : BASE_COMPONENT_IDS[Math.floor(Math.random() * BASE_COMPONENT_IDS.length)];
      }
      const cCost = i === 0 && Math.random() < 0.35 ? 5 : i < 6 ? 4 : 3;
      slots.push({
        id: i,
        champId: pickChampByCost(cCost, cCost),
        stars: 1,
        itemId,
        takenBy: null,
      });
    }
    return { slots, themeLabel };
  }

  const hasTactician = stage >= 6;
  themeLabel = hasTactician
    ? `👑 Siêu Chợ ${stage}-4: Trang Bị Lớn, Ấn & Vương Miện Chiến Thuật!`
    : `⚡ Chợ Cuối Trận ${stage}-4: Trang Bị Hoàn Chỉnh & Ấn Tộc/Hệ`;

  for (let i = 0; i < 9; i++) {
    let itemId: ItemId;
    if (hasTactician && i === 0) {
      itemId = TACTICIAN_ITEMS[Math.floor(Math.random() * TACTICIAN_ITEMS.length)].id;
    } else if (i % 3 === 1) {
      itemId = EMBLEM_ITEMS[Math.floor(Math.random() * EMBLEM_ITEMS.length)].id;
    } else {
      itemId = COMPLETED_ITEMS[Math.floor(Math.random() * COMPLETED_ITEMS.length)].id;
    }
    const cCost = i < 3 ? 5 : 4;
    slots.push({
      id: i,
      champId: pickChampByCost(cCost, cCost),
      stars: 1,
      itemId,
      takenBy: null,
    });
  }
  return { slots, themeLabel };
}

function scoreCarouselSlotForBot(sl: CarouselSlot): number {
  const it = ITEMS[sl.itemId];
  const ch = CHAMPIONS[sl.champId];
  return (
    (it?.grantsTeamSize ? 45 : 0) +
    (sl.itemId === 'spatula' || sl.itemId === 'pan' ? 28 : 0) +
    (it?.grantsTrait ? 20 : 0) +
    (!it?.isComponent ? 12 : 0) +
    (ch?.cost || 1) * 3.5 +
    Math.random() * 7
  );
}

export const CarouselModal: React.FC<CarouselModalProps> = ({
  stage,
  round,
  encounter,
  playerTactician = 'pengu',
  contestants,
  onComplete,
}) => {
  // Sort ALL alive contestants strictly by lowest HP first.
  // Tie-break: lower prevHp from previous round -> higher recent damage -> random.
  // Released in pairs of 2 per wave!
  const sortedWaves = useMemo(() => {
    const tieNoise = new Map<string, number>();
    contestants.forEach((c) => tieNoise.set(c.id, Math.random()));
    const sorted = [...contestants].sort((a, b) => {
      if (a.hp !== b.hp) return a.hp - b.hp;
      const prevA = a.prevHp ?? a.hp;
      const prevB = b.prevHp ?? b.hp;
      if (prevA !== prevB) return prevA - prevB;
      const dmgDiff = (b.lastDamageTaken || 0) - (a.lastDamageTaken || 0);
      if (dmgDiff !== 0) return dmgDiff;
      return (tieNoise.get(a.id) || 0) - (tieNoise.get(b.id) || 0);
    });
    const waves: CarouselContestant[][] = [];
    for (let i = 0; i < sorted.length; i += 2) {
      waves.push(sorted.slice(i, i + 2));
    }
    return waves;
  }, [contestants]);

  const playerWaveIdx = useMemo(() => {
    const idx = sortedWaves.findIndex((w) => w.some((c) => c.isPlayer));
    return idx === -1 ? 0 : idx;
  }, [sortedWaves]);

  const initial = useMemo(
    () => generateCarouselPool(stage, round, encounter),
    [stage, round, encounter]
  );

  // Build 8 outer Hextech cages around the Carousel ring (player always sits at bottom cage 6 o'clock!)
  const initialRunners = useMemo<RunnerEntity[]>(() => {
    const flat: Array<{ c: CarouselContestant; waveIdx: number }> = [];
    sortedWaves.forEach((w, wIdx) => w.forEach((c) => flat.push({ c, waveIdx: wIdx })));

    const playerEntry = flat.find((e) => e.c.isPlayer);
    const others = flat.filter((e) => !e.c.isPlayer);
    const ordered = playerEntry ? [playerEntry, ...others] : flat;
    const total = Math.max(1, ordered.length);

    return ordered.map((entry, idx) => {
      // Index 0 (Player) at +PI/2 (bottom center), rest spaced evenly around the circle
      const theta = Math.PI / 2 + (idx * Math.PI * 2) / total;
      const cageX = Math.cos(theta) * CAGE_RING_R;
      const cageY = Math.sin(theta) * CAGE_RING_R;
      const tactId: TacticianId = entry.c.isPlayer
        ? playerTactician
        : entry.c.tacticianId ||
          TACTICIAN_LIST[(entry.c.name.charCodeAt(0) + idx) % TACTICIAN_LIST.length].id;

      return {
        id: entry.c.id,
        name: entry.c.name,
        hp: entry.c.hp,
        isPlayer: entry.c.isPlayer,
        tacticianId: tactId,
        waveIdx: entry.waveIdx,
        cageX,
        cageY,
        x: cageX,
        y: cageY,
        tx: cageX,
        ty: cageY,
        facing: cageX >= 0 ? -1 : 1,
        released: false,
        pickedSlotId: null,
        targetSlotId: null,
        isMoving: false,
      };
    });
  }, [sortedWaves, playerTactician]);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const slotsRef = useRef<CarouselSlot[]>(initial.slots.map((s) => ({ ...s })));
  const runnersRef = useRef<RunnerEntity[]>(initialRunners.map((r) => ({ ...r })));
  const angleRef = useRef<number>(0);
  const doneRef = useRef<boolean>(false);
  const currentWaveRef = useRef<number>(0);
  const rippleRef = useRef<{ x: number; y: number; age: number } | null>(null);

  const [slots, setSlots] = useState<CarouselSlot[]>(initial.slots);
  const [runners, setRunners] = useState<RunnerEntity[]>(initialRunners);
  const [angle, setAngle] = useState(0);
  const [currentWave, setCurrentWave] = useState(0);
  const [hoveredSlotId, setHoveredSlotId] = useState<number | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [pickTimer, setPickTimer] = useState(14);
  const [done, setDone] = useState(false);
  const [pickedBanner, setPickedBanner] = useState<string | null>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; age: number } | null>(null);

  const isPlayerTurn = currentWave >= playerWaveIdx && !done;

  // Helper: compute rotating champion's live coordinates
  const getSlotPos = (slotIndex: number, ang: number) => {
    const theta = ang + (slotIndex * Math.PI * 2) / slotsRef.current.length;
    return {
      x: Math.cos(theta) * CHAMP_RING_R,
      y: Math.sin(theta) * CHAMP_RING_R,
    };
  };

  // Release pairs of 2 contestants every 2.4s (lowest HP wave 0 releases almost immediately at 0.65s!)
  useEffect(() => {
    const timers: number[] = [];
    const totalWaves = sortedWaves.length;
    for (let w = 0; w < totalWaves; w++) {
      const delay = w === 0 ? 650 : 650 + w * 2350;
      const tid = window.setTimeout(() => {
        if (doneRef.current) return;
        currentWaveRef.current = Math.max(currentWaveRef.current, w);
        setCurrentWave((prev) => Math.max(prev, w));
        // Unlock cages for everyone in wave <= w and assign initial targets for bots
        const curSlots = slotsRef.current;
        for (const r of runnersRef.current) {
          if (r.waveIdx <= w && !r.released) {
            r.released = true;
            if (!r.isPlayer && r.pickedSlotId === null) {
              const avail = curSlots.filter((s) => !s.takenBy);
              if (avail.length > 0) {
                avail.sort((a, b) => scoreCarouselSlotForBot(b) - scoreCarouselSlotForBot(a));
                r.targetSlotId = avail[0].id;
              }
            }
          }
        }
      }, delay);
      timers.push(tid);
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [sortedWaves]);

  // Real-time 60 FPS Carousel simulation:
  // - 9 champions continuously rotate around the central ring
  // - Released Bot Little Legends physically sprint across the arena floor to touch & grab champions
  // - Released Player Little Legend smoothly runs wherever you click/right-click & grabs ANY champion it touches ("Chạm là lấy")!
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const finishPlayerPick = (slot: CarouselSlot) => {
      if (doneRef.current) return;
      doneRef.current = true;
      slot.takenBy = 'Bạn';
      const champDef = CHAMPIONS[slot.champId];
      const itemDef = ITEMS[slot.itemId];
      setDone(true);
      setSlots(slotsRef.current.map((s) => ({ ...s })));
      setPickedBanner(
        `✨ CHẠM TRÚNG ${champDef?.name.toUpperCase() || slot.champId} + ${itemDef?.shortName || ''}!`
      );
      window.setTimeout(() => {
        onComplete({ champId: slot.champId, stars: slot.stars, itemId: slot.itemId });
      }, 520);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      // 1. Rotate central carousel ring smoothly
      if (!doneRef.current) {
        angleRef.current = (angleRef.current + dt * 0.34) % (Math.PI * 2);
      }
      const curAngle = angleRef.current;
      const curSlots = slotsRef.current;
      let slotsDirty = false;

      // 2. Step every Little Legend (bots + player)
      for (const r of runnersRef.current) {
        if (!r.released) continue;

        if (!r.isPlayer) {
          // Bot AI: chase its target rotating champion; retarget if stolen; walk back to cage after grabbing!
          if (r.pickedSlotId === null) {
            let targetIdx = curSlots.findIndex((s) => s.id === r.targetSlotId && !s.takenBy);
            if (targetIdx === -1) {
              const avail = curSlots.filter((s) => !s.takenBy);
              if (avail.length > 0) {
                avail.sort((a, b) => scoreCarouselSlotForBot(b) - scoreCarouselSlotForBot(a));
                r.targetSlotId = avail[0].id;
                targetIdx = curSlots.findIndex((s) => s.id === r.targetSlotId);
              }
            }
            if (targetIdx !== -1) {
              const pos = getSlotPos(targetIdx, curAngle);
              r.tx = pos.x;
              r.ty = pos.y;
            }
          } else {
            r.tx = r.cageX;
            r.ty = r.cageY;
          }
        } else if (r.pickedSlotId === null && r.targetSlotId !== null) {
          // If player clicked directly on a rotating champion, track its live position!
          const idx = curSlots.findIndex((s) => s.id === r.targetSlotId && !s.takenBy);
          if (idx !== -1) {
            const pos = getSlotPos(idx, curAngle);
            r.tx = pos.x;
            r.ty = pos.y;
          } else {
            r.targetSlotId = null;
          }
        }

        const dx = r.tx - r.x;
        const dy = r.ty - r.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 2) {
          const spd = r.isPlayer ? RUN_SPEED : RUN_SPEED * 0.86;
          const step = Math.min(dist, spd * dt);
          r.x += (dx / dist) * step;
          r.y += (dy / dist) * step;
          if (Math.abs(dx) > 1.5) r.facing = dx >= 0 ? 1 : -1;
          r.isMoving = true;
        } else {
          r.x = r.tx;
          r.y = r.ty;
          r.isMoving = false;
        }

        // Physical collision check ("CHẠM LÀ LẤY"!) against ALL available rotating champions!
        if (r.pickedSlotId === null && !doneRef.current) {
          for (let i = 0; i < curSlots.length; i++) {
            const sl = curSlots[i];
            if (sl.takenBy) continue;
            const pos = getSlotPos(i, curAngle);
            const hitDist = Math.hypot(r.x - pos.x, r.y - pos.y);
            if (hitDist <= TOUCH_RADIUS) {
              r.pickedSlotId = sl.id;
              r.targetSlotId = null;
              if (r.isPlayer) {
                r.tx = pos.x;
                r.ty = pos.y;
                finishPlayerPick(sl);
              } else {
                sl.takenBy = r.name;
                slotsDirty = true;
              }
              break;
            }
          }
        }
      }

      // 3. Age click destination ripple
      if (rippleRef.current) {
        rippleRef.current.age += dt;
        if (rippleRef.current.age > 0.5) rippleRef.current = null;
        setRipple(rippleRef.current ? { ...rippleRef.current } : null);
      }

      setAngle(curAngle);
      setRunners(runnersRef.current.map((r) => ({ ...r })));
      if (slotsDirty) {
        setSlots(curSlots.map((s) => ({ ...s })));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  // Countdown auto-pick safety once player's cage opens (14s) -> randomly assigns an unclaimed champion!
  useEffect(() => {
    if (!isPlayerTurn || done) return;
    const iv = window.setInterval(() => {
      setPickTimer((t) => {
        if (t <= 1) {
          window.clearInterval(iv);
          if (!doneRef.current) {
            const avail = slotsRef.current.filter((s) => !s.takenBy);
            const fallback = avail[Math.floor(Math.random() * avail.length)] || slotsRef.current[0];
            if (fallback) {
              doneRef.current = true;
              fallback.takenBy = 'Bạn';
              setDone(true);
              setSlots(slotsRef.current.map((s) => ({ ...s })));
              onComplete({
                champId: fallback.champId,
                stars: fallback.stars,
                itemId: fallback.itemId,
              });
            }
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [isPlayerTurn, done, onComplete]);

  // Steer player's Little Legend by clicking OR right-clicking anywhere inside the Carousel ring!
  const commandPlayerMove = (clientX: number, clientY: number, lockSlotId: number | null = null) => {
    if (!isPlayerTurn || doneRef.current) return;
    const el = arenaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scaleX = ARENA_SIZE / Math.max(1, rect.width);
    const scaleY = ARENA_SIZE / Math.max(1, rect.height);
    let lx = (clientX - rect.left) * scaleX - HALF;
    let ly = (clientY - rect.top) * scaleY - HALF;

    // Clamp inside outer carousel stadium wall
    const d = Math.hypot(lx, ly);
    if (d > CAGE_RING_R) {
      lx = (lx / d) * CAGE_RING_R;
      ly = (ly / d) * CAGE_RING_R;
    }

    const me = runnersRef.current.find((r) => r.isPlayer);
    if (!me || !me.released || me.pickedSlotId !== null) return;
    me.tx = lx;
    me.ty = ly;
    me.targetSlotId = lockSlotId;
    rippleRef.current = { x: lx, y: ly, age: 0 };
    setRipple({ x: lx, y: ly, age: 0 });
  };

  if (minimized) {
    return (
      <div style={{ position: 'fixed', top: 62, left: '50%', transform: 'translateX(-50%)', zIndex: 92 }}>
        <button
          className="pixel-btn pixel-btn-gold upgrade-glow"
          onClick={() => setMinimized(false)}
          style={{ padding: '10px 22px', fontSize: 13 }}
        >
          🎠 QUAY LẠI VÒNG ĐI CHỢ ({stage}-{round}) {isPlayerTurn ? `· Còn ${pickTimer}s!` : ''}
        </button>
      </div>
    );
  }

  const hoveredSlot = slots.find((s) => s.id === hoveredSlotId) || null;
  const hoveredChamp = hoveredSlot ? CHAMPIONS[hoveredSlot.champId] : null;
  const hoveredItem = hoveredSlot ? ITEMS[hoveredSlot.itemId] : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 50% 48%, rgba(22, 34, 64, 0.94) 0%, rgba(5, 8, 18, 0.98) 76%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 18px 14px',
        zIndex: 88,
      }}
    >
      {/* Header & Release Order Bar */}
      <div style={{ textAlign: 'center', width: '100%', maxWidth: 920 }}>
        <div className="pixel-font" style={{ fontSize: 15.5, color: '#facc15', marginBottom: 4 }}>
          🎠 VÒNG ĐI CHỢ ({stage}-{round}) · ĐẤU TRƯỜNG CHỌN CHUNG
        </div>
        <div style={{ fontSize: 12.5, color: '#7dd3fc', fontWeight: 700, marginBottom: 7 }}>
          {initial.themeLabel}
        </div>

        {/* Release Order Waves (Lowest HP First, 2 Players Per Wave, Tie-break by Previous Round HP!) */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 7,
            flexWrap: 'wrap',
            marginBottom: 6,
          }}
        >
          {sortedWaves.map((wave, wIdx) => {
            const isActiveWave = wIdx === currentWave && !done;
            const isPassed = wIdx < currentWave;
            const hasMe = wave.some((c) => c.isPlayer);
            return (
              <div
                key={wIdx}
                style={{
                  padding: '3px 9px',
                  borderRadius: 6,
                  background: isActiveWave
                    ? 'rgba(250, 204, 21, 0.2)'
                    : hasMe
                    ? 'rgba(56, 189, 248, 0.14)'
                    : 'rgba(15, 23, 42, 0.82)',
                  border: `1.5px solid ${
                    isActiveWave ? '#facc15' : hasMe ? '#38bdf8' : isPassed ? '#334155' : '#475569'
                  }`,
                  opacity: isPassed ? 0.6 : 1,
                  fontSize: 11,
                  color: '#e2e8f0',
                }}
              >
                <span style={{ color: '#facc15', fontWeight: 800, marginRight: 5 }}>
                  Cặp {wIdx + 1}:
                </span>
                {wave
                  .map((c) => `${c.isPlayer ? '★ BẠN' : c.name.slice(0, 10)} (${c.hp}❤)`)
                  .join(' & ')}
              </div>
            );
          })}
        </div>

        {/* Live Status Banner */}
        <div
          style={{
            display: 'inline-block',
            padding: '4px 16px',
            borderRadius: 99,
            background: pickedBanner
              ? 'rgba(250, 204, 21, 0.25)'
              : isPlayerTurn
              ? 'rgba(22, 163, 74, 0.28)'
              : 'rgba(239, 68, 68, 0.22)',
            border: `1.5px solid ${pickedBanner ? '#facc15' : isPlayerTurn ? '#4ade80' : '#f87171'}`,
            color: pickedBanner ? '#fef08a' : isPlayerTurn ? '#86efac' : '#fca5a5',
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          {pickedBanner
            ? pickedBanner
            : isPlayerTurn
            ? `🔓 ĐÃ MỞ LỒNG! CLICK / CHUỘT PHẢI ĐIỀU KHIỂN LINH THÚ CHẠY TỚI CHẠM TƯỚNG — CHẠM LÀ LẤY! (${pickTimer}s)`
            : `🔒 ĐANG CHỜ MỞ LỒNG... (Cặp ${currentWave + 1}/${playerWaveIdx + 1} — 2 nhà ít máu nhất ra trước!)`}
        </div>
      </div>

      {/* Live Interactive 500x500 Carousel Stadium Arena */}
      <div
        ref={arenaRef}
        onClick={(e) => commandPlayerMove(e.clientX, e.clientY, null)}
        onContextMenu={(e) => {
          e.preventDefault();
          commandPlayerMove(e.clientX, e.clientY, null);
        }}
        style={{
          position: 'relative',
          width: ARENA_SIZE,
          height: ARENA_SIZE,
          maxWidth: '88vw',
          maxHeight: '58vh',
          aspectRatio: '1 / 1',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(30, 58, 108, 0.52) 0%, rgba(15, 23, 42, 0.88) 64%, rgba(7, 11, 22, 0.96) 100%)',
          border: `3px solid ${isPlayerTurn ? 'rgba(74, 222, 128, 0.6)' : 'rgba(250, 204, 21, 0.4)'}`,
          boxShadow:
            '0 0 55px rgba(56, 189, 248, 0.25), inset 0 0 55px rgba(250, 204, 21, 0.14)',
          cursor: isPlayerTurn ? 'crosshair' : 'default',
          userSelect: 'none',
          overflow: 'visible',
        }}
      >
        {/* Outer Cage Track Ring */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${(CAGE_RING_R * 2 * 100) / ARENA_SIZE}%`,
            height: `${(CAGE_RING_R * 2 * 100) / ARENA_SIZE}%`,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: '1.5px dashed rgba(148, 163, 184, 0.24)',
            pointerEvents: 'none',
          }}
        />

        {/* Rotating Champion Turntable Ring */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${(CHAMP_RING_R * 2 * 100) / ARENA_SIZE}%`,
            height: `${(CHAMP_RING_R * 2 * 100) / ARENA_SIZE}%`,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: '2px solid rgba(250, 204, 21, 0.42)',
            boxShadow: 'inset 0 0 32px rgba(250, 204, 21, 0.16)',
            pointerEvents: 'none',
          }}
        />

        {/* Center Info Medallion */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 122,
            height: 122,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: '1.5px solid rgba(250, 204, 21, 0.5)',
            background: 'rgba(8, 12, 26, 0.9)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 8,
            pointerEvents: 'none',
            zIndex: 3,
          }}
        >
          {hoveredSlot && hoveredChamp && hoveredItem ? (
            <>
              <ItemPixelIcon itemId={hoveredItem.id} size={26} />
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fef08a', marginTop: 3, lineHeight: 1.2 }}>
                {hoveredItem.shortName}
              </div>
              <div style={{ fontSize: 10, color: '#7dd3fc', fontWeight: 700 }}>
                {hoveredChamp.name} ({hoveredChamp.cost}🪙)
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 20 }}>🎵</div>
              <div style={{ fontSize: 9.5, color: '#cbd5e1', fontWeight: 700, marginTop: 2, lineHeight: 1.3 }}>
                {isPlayerTurn ? 'Chạm vào vòng chân tướng để lấy!' : 'Chờ mở lồng bảo vệ...'}
              </div>
            </>
          )}
        </div>

        {/* Click Destination Ripple */}
        {ripple && (
          <div
            style={{
              position: 'absolute',
              left: `${((HALF + ripple.x) / ARENA_SIZE) * 100}%`,
              top: `${((HALF + ripple.y) / ARENA_SIZE) * 100}%`,
              width: 16 + ripple.age * 46,
              height: 16 + ripple.age * 46,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              border: '2px solid #38bdf8',
              opacity: Math.max(0, 1 - ripple.age / 0.5),
              pointerEvents: 'none',
              zIndex: 8,
            }}
          />
        )}

        {/* 8 Outer Hextech Barrier Cages */}
        {runners.map((r) => (
          <div
            key={`cage_${r.id}`}
            style={{
              position: 'absolute',
              left: `${((HALF + r.cageX) / ARENA_SIZE) * 100}%`,
              top: `${((HALF + r.cageY) / ARENA_SIZE) * 100}%`,
              transform: 'translate(-50%, -50%)',
              width: 48,
              height: 48,
              borderRadius: '50%',
              border: r.released
                ? '1.5px dashed rgba(74, 222, 128, 0.35)'
                : `2.5px solid ${r.isPlayer ? '#facc15' : '#f87171'}`,
              background: r.released ? 'rgba(15, 23, 42, 0.28)' : 'rgba(239, 68, 68, 0.16)',
              boxShadow: r.released
                ? 'none'
                : r.isPlayer
                ? '0 0 18px rgba(250, 204, 21, 0.65), inset 0 0 12px rgba(250, 204, 21, 0.3)'
                : '0 0 10px rgba(248, 113, 113, 0.45)',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          />
        ))}

        {/* 9 Rotating Champions Holding Items */}
        {slots.map((slot, idx) => {
          const champ = CHAMPIONS[slot.champId];
          const item = ITEMS[slot.itemId];
          if (!champ || !item) return null;

          const theta = angle + (idx * Math.PI * 2) / slots.length;
          const cx = Math.cos(theta) * CHAMP_RING_R;
          const cy = Math.sin(theta) * CHAMP_RING_R;
          const taken = Boolean(slot.takenBy);
          const isHov = hoveredSlotId === slot.id;
          const borderCol = taken ? '#334155' : COST_BORDER[champ.cost] || '#94a3b8';

          return (
            <div
              key={slot.id}
              onClick={(e) => {
                e.stopPropagation();
                if (!taken && isPlayerTurn) {
                  commandPlayerMove(e.clientX, e.clientY, slot.id);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!taken && isPlayerTurn) {
                  commandPlayerMove(e.clientX, e.clientY, slot.id);
                }
              }}
              onMouseEnter={() => setHoveredSlotId(slot.id)}
              onMouseLeave={() => setHoveredSlotId((cur) => (cur === slot.id ? null : cur))}
              style={{
                position: 'absolute',
                left: `${((HALF + cx) / ARENA_SIZE) * 100}%`,
                top: `${((HALF + cy) / ARENA_SIZE) * 100}%`,
                transform: `translate(-50%, -50%) scale(${isHov && !taken ? 1.12 : 1})`,
                width: 66,
                height: 66,
                borderRadius: '50%',
                background: taken ? 'rgba(9, 13, 24, 0.45)' : 'rgba(11, 18, 34, 0.9)',
                border: `2.5px solid ${isHov && !taken ? '#fde047' : borderCol}`,
                boxShadow:
                  isHov && !taken
                    ? '0 0 22px rgba(250, 204, 21, 0.85)'
                    : taken
                    ? 'none'
                    : `0 4px 12px rgba(0, 0, 0, 0.7), 0 0 12px ${borderCol}44`,
                opacity: taken ? 0.28 : 1,
                cursor: isPlayerTurn && !taken ? 'pointer' : 'default',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: isHov ? 22 : 10,
                transition: 'opacity 0.25s ease',
              }}
            >
              {/* Floating Item Badge on top-right */}
              <div
                style={{
                  position: 'absolute',
                  top: -10,
                  right: -8,
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: '#090d16',
                  border: `2px solid ${item.color}`,
                  boxShadow: `0 0 10px ${item.color}88`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ItemPixelIcon itemId={item.id} size={20} />
              </div>

              <img
                src={`/assets/chibi/${champ.id}.png`}
                alt={champ.name}
                onError={(e) => {
                  const fb = getChampionPortraitSrc(champ);
                  if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                }}
                style={{
                  width: 48,
                  height: 48,
                  objectFit: 'contain',
                  pointerEvents: 'none',
                  filter: taken ? 'grayscale(1)' : 'drop-shadow(0 2px 3px rgba(0,0,0,0.85))',
                }}
              />

              <div
                style={{
                  position: 'absolute',
                  bottom: -11,
                  padding: '1px 5px',
                  borderRadius: 4,
                  background: 'rgba(7, 11, 20, 0.92)',
                  border: `1px solid ${borderCol}`,
                  fontSize: 9,
                  fontWeight: 800,
                  color: taken ? '#f87171' : '#f8fafc',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                }}
              >
                {taken ? slot.takenBy?.slice(0, 8) : `${champ.name}${slot.stars === 2 ? ' 2★' : ''}`}
              </div>
            </div>
          );
        })}

        {/* 8 Live Running Chibi Little Legends (Player + 7 Bots!) */}
        {runners.map((r) => {
          const hopY = r.isMoving ? -Math.abs(Math.sin(performance.now() * 0.016)) * 5 : 0;
          return (
            <div
              key={r.id}
              style={{
                position: 'absolute',
                left: `${((HALF + r.x) / ARENA_SIZE) * 100}%`,
                top: `${((HALF + r.y + hopY) / ARENA_SIZE) * 100}%`,
                transform: 'translate(-50%, -50%)',
                width: r.isPlayer ? 44 : 36,
                height: r.isPlayer ? 44 : 36,
                borderRadius: '50%',
                background: r.isPlayer
                  ? r.released
                    ? 'rgba(34, 197, 94, 0.34)'
                    : 'rgba(250, 204, 21, 0.25)'
                  : 'rgba(15, 23, 42, 0.72)',
                border: `2.5px solid ${
                  r.isPlayer ? (r.released ? '#4ade80' : '#facc15') : r.released ? '#38bdf8' : '#f87171'
                }`,
                boxShadow: r.isPlayer
                  ? '0 0 18px rgba(74, 222, 128, 0.85)'
                  : '0 2px 8px rgba(0, 0, 0, 0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: r.isPlayer ? 35 : 25,
                pointerEvents: 'none',
              }}
            >
              <img
                src={`/assets/chibi/tactician_${r.tacticianId}.png`}
                alt={r.name}
                style={{
                  width: r.isPlayer ? 38 : 30,
                  height: r.isPlayer ? 38 : 30,
                  objectFit: 'contain',
                  transform: `scaleX(${r.facing})`,
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: -13,
                  padding: '0 4px',
                  borderRadius: 4,
                  background: r.isPlayer ? 'rgba(22, 163, 74, 0.92)' : 'rgba(15, 23, 42, 0.88)',
                  color: r.isPlayer ? '#fef08a' : '#cbd5e1',
                  fontSize: 8.5,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                }}
              >
                {r.isPlayer ? '★ BẠN' : r.name.slice(0, 8)} {!r.released ? '🔒' : ''}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer: Hover item details + Minimize to Scout Board */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
        {hoveredItem && (
          <div
            style={{
              padding: '5px 12px',
              borderRadius: 8,
              background: 'rgba(11, 18, 34, 0.94)',
              border: `1.5px solid ${hoveredItem.color}`,
              fontSize: 11.5,
              color: '#e2e8f0',
              maxWidth: 460,
            }}
          >
            <strong style={{ color: '#facc15' }}>{hoveredItem.name}</strong>
            {hoveredItem.passive ? ` — ${hoveredItem.passive}` : ''}
          </div>
        )}
        <button
          className="pixel-btn"
          onClick={() => setMinimized(true)}
          style={{ padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}
        >
          <Eye size={14} /> Xem Bàn Cờ & Tộc Hệ
        </button>
      </div>
    </div>
  );
};
