import React, { useState } from 'react';
import { Lock, RefreshCw, TrendingUp, Unlock } from 'lucide-react';
import { CHAMPIONS, PLAYABLE_CHAMPIONS } from '../data/champions';
import { getStreakBonus, MAX_LEVEL, SHOP_ODDS, XP_TO_NEXT } from '../data/economy';
import { TRAITS } from '../data/traits';
import {
  getChampionFallbackSrc,
  getChampionPortraitSrc,
  getChampionSplashSrc,
} from '../engine/portraitGenerator';
import { ActiveTraitStatus, OwnedUnit, ShopSlot, SpecialTraitState, TraitId } from '../types/game';

export interface DraggingSellInfo {
  uid: string;
  name: string;
  stars: 1 | 2 | 3;
  sellValue: number;
  cost: number;
  itemCount: number;
}

interface ShopDockProps {
  gold: number;
  level: number;
  xp: number;
  streak: number;
  usedBoardSlots: number;
  maxBoardUnits: number;
  maxInterest: number;
  freeRerolls?: number;
  shop: ShopSlot[];
  shopLocked: boolean;
  ownedUnits: OwnedUnit[];
  plannedChampIds?: string[];
  activeTraits?: ActiveTraitStatus[];
  specialTraits?: SpecialTraitState;
  draggingSellUnit?: DraggingSellInfo | null;
  isDragOverSellZone?: boolean;
  xpPerBuy: number;
  xpReduction?: number;
  maxLevel?: number;
  getPoolCounts?: (champId: string) => { remaining: number; max: number };
  onBuyXp: () => void;
  onReroll: () => void;
  onToggleLock: () => void;
  onBuyChampion: (slotIndex: number) => void;
}

const COST_COLORS: Record<number, { border: string; bg: string; badge: string }> = {
  1: { border: '#64748b', bg: '#1e293b', badge: '#94a3b8' },
  2: { border: '#22c55e', bg: '#143326', badge: '#4ade80' },
  3: { border: '#38bdf8', bg: '#132b45', badge: '#38bdf8' },
  4: { border: '#c084fc', bg: '#2e1647', badge: '#d8b4fe' },
  5: { border: '#facc15', bg: '#3d2b0d', badge: '#fde047' },
  7: { border: '#f472b6', bg: '#2c1240', badge: '#67e8f9' },
};

export const ShopDock: React.FC<ShopDockProps> = ({
  gold,
  level,
  xp,
  streak,
  usedBoardSlots,
  maxBoardUnits,
  maxInterest,
  freeRerolls = 0,
  shop,
  shopLocked,
  ownedUnits,
  plannedChampIds = [],
  activeTraits = [],
  specialTraits,
  draggingSellUnit = null,
  isDragOverSellZone = false,
  xpPerBuy,
  xpReduction = 0,
  maxLevel = MAX_LEVEL,
  getPoolCounts,
  onBuyXp,
  onReroll,
  onToggleLock,
  onBuyChampion,
}) => {
  const [hoveredCard, setHoveredCard] = useState<{ champId: string; slotIdx: number } | null>(null);
  const [hoveredTrait, setHoveredTrait] = useState<{ traitId: TraitId; slotIdx: number } | null>(null);
  const [hoverEconomy, setHoverEconomy] = useState(false);

  const xpNeeded = Math.max(2, (XP_TO_NEXT[level] || 999) - xpReduction);
  const odds = SHOP_ODDS[level] || SHOP_ODDS[9];
  const currentInterest = Math.min(maxInterest, Math.floor(gold / 10));
  const currentStreakGold = getStreakBonus(streak);
  const ownedChampSet = new Set(ownedUnits.map((u) => u.champId));
  const plannedSet = new Set(plannedChampIds);
  const activeTraitMap = new Map(activeTraits.map((t) => [t.trait.id, t]));

  // Detect if buying a champ triggers a 2★ or 3★ upgrade!
  const getUpgradeHint = (champId: string): '2★' | '3★' | null => {
    const ones = ownedUnits.filter((u) => u.champId === champId && u.stars === 1).length;
    const twos = ownedUnits.filter((u) => u.champId === champId && u.stars === 2).length;
    if (ones >= 2 && twos >= 2) return '3★';
    if (ones >= 2) return '2★';
    return null;
  };

  // Compute tooltip horizontal anchor over the 5 shop cards (never overflows viewport)
  const getTooltipLeftStyle = (slotIdx: number): React.CSSProperties => {
    if (slotIdx <= 0) return { left: 0 };
    if (slotIdx >= 4) return { right: 0 };
    const pct = (slotIdx + 0.5) * 20;
    return { left: `${pct}%`, transform: 'translateX(-50%)' };
  };

  const tooltipChamp = !draggingSellUnit && !hoveredTrait && hoveredCard ? CHAMPIONS[hoveredCard.champId] : null;
  const tooltipTraitDef = !draggingSellUnit && hoveredTrait ? TRAITS[hoveredTrait.traitId] : null;
  const tooltipTraitStatus = hoveredTrait ? activeTraitMap.get(hoveredTrait.traitId) : undefined;

  return (
    <footer
      className="pixel-panel-gold"
      style={{
        height: 164,
        display: 'flex',
        flexDirection: 'column',
        padding: '5px 12px 7px',
        gap: 6,
        zIndex: 70,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      {/* ZONE 5 TOP HEADER BAR: Level/XP/Cap (Left) · Gold + Win/Loss Streak (Center) · Tier Odds + Lock (Right) */}
      <div
        style={{
          height: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '0 8px',
          background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.96), rgba(8, 12, 24, 0.96))',
          border: '1.5px solid #2a3958',
          borderRadius: 6,
        }}
      >
        {/* Left: Level, Board Cap & XP Progress Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 250 }}>
          <span className="pixel-font" style={{ fontSize: 10.5, color: '#facc15', whiteSpace: 'nowrap' }}>
            Lv.{level}
          </span>
          <span
            title="Số tướng trên sân / Tối đa"
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: usedBoardSlots < maxBoardUnits ? '#38bdf8' : '#fde047',
              background: '#090e1c',
              border: `1px solid ${usedBoardSlots < maxBoardUnits ? '#38bdf8' : '#c89b3c'}`,
              borderRadius: 4,
              padding: '1px 6px',
              whiteSpace: 'nowrap',
            }}
          >
            ⚔️ {usedBoardSlots}/{maxBoardUnits}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
            <div style={{ flex: 1, height: 7, background: '#050811', borderRadius: 3, overflow: 'hidden', minWidth: 64 }}>
              <div
                style={{
                  width: level >= maxLevel ? '100%' : `${Math.min(100, (xp / xpNeeded) * 100)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                }}
              />
            </div>
            <span style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {level >= maxLevel ? 'TỐI ĐA' : `${xp}/${xpNeeded} XP`}
            </span>
          </div>
        </div>

        {/* Center: Total Gold + Win/Loss Streak Icon + Interest (with full TFT Economy Breakdown Hover!) */}
        <div
          onMouseEnter={() => setHoverEconomy(true)}
          onMouseLeave={() => setHoverEconomy(false)}
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '2px 14px',
            background: 'rgba(11, 18, 34, 0.95)',
            border: '1.5px solid #c89b3c',
            borderRadius: 14,
            boxShadow: '0 0 12px rgba(250, 204, 21, 0.2)',
            cursor: 'help',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 14 }}>🪙</span>
            <span className="pixel-font" style={{ fontSize: 13, color: '#facc15' }}>
              {gold}
            </span>
          </div>

          <span style={{ fontSize: 10.5, fontWeight: 700, color: '#fde047', opacity: 0.9 }}>
            (+{currentInterest}g)
          </span>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              padding: '1px 7px',
              borderRadius: 10,
              fontSize: 11,
              fontWeight: 800,
              background:
                streak > 0
                  ? 'rgba(234, 179, 8, 0.2)'
                  : streak < 0
                  ? 'rgba(56, 189, 248, 0.2)'
                  : 'rgba(30, 41, 59, 0.6)',
              border: `1px solid ${streak > 0 ? '#facc15' : streak < 0 ? '#38bdf8' : '#334155'}`,
              color: streak > 0 ? '#fde047' : streak < 0 ? '#7dd3fc' : '#64748b',
            }}
          >
            {streak > 0 ? `🔥 ${streak}` : streak < 0 ? `💧 ${Math.abs(streak)}` : '🔥 0'}
            {currentStreakGold > 0 && (
              <span style={{ color: '#4ade80', fontSize: 9.5 }}>(+{currentStreakGold})</span>
            )}
          </div>

          {hoverEconomy && (
            <div
              className="pixel-panel-gold"
              style={{
                position: 'absolute',
                bottom: 'calc(100% + 10px)',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 285,
                padding: '10px 12px',
                background: 'rgba(8, 12, 24, 0.98)',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.92)',
                zIndex: 98,
                pointerEvents: 'none',
                fontSize: 11,
                color: '#e2e8f0',
                lineHeight: 1.45,
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#facc15', marginBottom: 6 }}>
                🪙 BẢNG TÍNH VÀNG & LỢI TỨC CHUẨN TFT
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span>• Lợi tức hiện tại ({gold}g):</span>
                <strong style={{ color: '#fde047' }}>+{currentInterest}g (tối đa +{maxInterest}g)</strong>
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 6 }}>
                0–9: +0 · 10–19: +1 · 20–29: +2 · 30–39: +3 · 40–49: +4 · 50+: +5
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span>
                  • {streak > 0 ? `Chuỗi thắng ${streak}` : streak < 0 ? `Chuỗi thua ${Math.abs(streak)}` : 'Chuỗi hiện tại'}:
                </span>
                <strong style={{ color: '#4ade80' }}>+{currentStreakGold}g</strong>
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 6 }}>
                2–4 trận: +1g · 5 trận: +2g · 6+ trận: +3g
              </div>
              <div style={{ fontSize: 10, color: '#7dd3fc', borderTop: '1px solid #1e293b', paddingTop: 5 }}>
                • Vàng vòng: 1-2 (+2), 1-3 (+2), 1-4 (+3), 2-1 (+4), 2-2+ (+5)
                <br />• Thắng PvP: +1g (tính trước khi khóa lợi tức)
              </div>
            </div>
          )}
        </div>

        {/* Right: Tier Roll Odds (1..5 & 7 Cost) + Lock Shop */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10.5, fontWeight: 700 }}>
            {[
              { cost: '1', pct: odds[0], color: '#94a3b8' },
              { cost: '2', pct: odds[1], color: '#4ade80' },
              { cost: '3', pct: odds[2], color: '#38bdf8' },
              { cost: '4', pct: odds[3], color: '#c084fc' },
              { cost: '5', pct: odds[4], color: '#facc15' },
              ...(odds[5] > 0 ? [{ cost: '7', pct: odds[5], color: '#f472b6' }] : []),
            ].map((o) => (
              <span key={o.cost} style={{ display: 'flex', alignItems: 'center', gap: 3, color: o.color }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: o.color,
                    display: 'inline-block',
                  }}
                />
                {o.pct}%
              </span>
            ))}
          </div>

          <button
            className="pixel-btn"
            onClick={onToggleLock}
            title={shopLocked ? 'Mở khóa cửa hàng' : 'Khóa cửa hàng qua vòng sau'}
            style={{
              padding: '3px 7px',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10.5,
              borderColor: shopLocked ? '#facc15' : '#334155',
              color: shopLocked ? '#facc15' : '#94a3b8',
            }}
          >
            {shopLocked ? <Lock size={12} /> : <Unlock size={12} />}
            <span>{shopLocked ? 'Đã khóa' : 'Khóa'}</span>
          </button>
        </div>
      </div>

      {/* BOTTOM ROW: Buy XP + Reroll (Left) & 5 Champion Cards (Right) */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'stretch', gap: 10, minHeight: 0 }}>
        <div
          style={{
            width: 186,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          {/* Buy XP Button */}
          <button
            className="pixel-btn pixel-btn-blue"
            disabled={gold < 4 || level >= maxLevel}
            onClick={onBuyXp}
            style={{
              flex: 1,
              padding: '6px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <TrendingUp size={15} /> Mua XP (F)
            </span>
            <span style={{ color: '#fde047', fontWeight: 800 }}>
              +{xpPerBuy} · 4🪙
            </span>
          </button>

          {/* Reroll Button */}
          <button
            className="pixel-btn pixel-btn-gold"
            disabled={freeRerolls <= 0 && gold < 2}
            onClick={onReroll}
            style={{
              flex: 1,
              padding: '6px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <RefreshCw size={15} /> Đổi Shop (D)
            </span>
            <span style={{ color: freeRerolls > 0 ? '#4ade80' : '#fef08a', fontWeight: 800 }}>
              {freeRerolls > 0 ? `MIỄN PHÍ (${freeRerolls})` : '2🪙'}
            </span>
          </button>
        </div>

        {/* Right: 5 Champion Shop Cards + Hover Tooltips + Drag-Down-To-Sell Drop Zone */}
        <div
        style={{
          flex: 1,
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 8,
        }}
        onMouseLeave={() => {
          setHoveredCard(null);
          setHoveredTrait(null);
        }}
      >
        {/* === FLOATING CHAMPION HOVER TOOLTIP === */}
        {tooltipChamp && hoveredCard && (
          <div
            className="pixel-panel-gold"
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 12px)',
              width: 318,
              padding: 12,
              zIndex: 95,
              pointerEvents: 'none',
              background: 'rgba(9, 14, 28, 0.97)',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.9)',
              ...getTooltipLeftStyle(hoveredCard.slotIdx),
            }}
          >
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
              <img
                src={getChampionPortraitSrc(tooltipChamp)}
                alt={tooltipChamp.name}
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 8,
                  objectFit: 'cover',
                  objectPosition: '70% 24%',
                  border: `2px solid ${(COST_COLORS[tooltipChamp.cost] || COST_COLORS[1]).border}`,
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#f8fafc' }}>{tooltipChamp.name}</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: (COST_COLORS[tooltipChamp.cost] || COST_COLORS[1]).badge,
                    }}
                  >
                    {tooltipChamp.cost}🪙
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 1 }}>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>{tooltipChamp.role}</span>
                  {getPoolCounts && (() => {
                    const pc = getPoolCounts(tooltipChamp.id);
                    const poolCol = pc.remaining <= 0 ? '#f87171' : pc.remaining <= 4 ? '#facc15' : '#4ade80';
                    return (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          color: poolCol,
                          background: 'rgba(15, 23, 42, 0.92)',
                          border: `1px solid ${poolCol}66`,
                          borderRadius: 4,
                          padding: '1px 5px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        📦 Bể: {pc.remaining}/{pc.max}
                      </span>
                    );
                  })()}
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                  {tooltipChamp.traits.map((tid) => {
                    const tr = TRAITS[tid];
                    return (
                      <span
                        key={tid}
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: '#e2e8f0',
                          background: 'rgba(15, 23, 42, 0.9)',
                          border: `1px solid ${tr.color}`,
                          borderRadius: 4,
                          padding: '1px 5px',
                        }}
                      >
                        {tr.icon} {tr.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Compact Base Stats Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 4,
                padding: '6px 7px',
                background: 'rgba(15, 23, 42, 0.78)',
                border: '1px solid #1e293b',
                borderRadius: 5,
                fontSize: 10.5,
                marginBottom: 8,
              }}
            >
              <span style={{ color: '#4ade80' }}>❤️ {tooltipChamp.maxHp}</span>
              <span style={{ color: '#f87171' }}>⚔️ {tooltipChamp.ad}</span>
              <span style={{ color: '#38bdf8' }}>💧 {tooltipChamp.startMana}/{tooltipChamp.maxMana}</span>
              <span style={{ color: '#fbbf24' }}>🛡️ {tooltipChamp.armor}/{tooltipChamp.mr}</span>
              <span style={{ color: '#facc15' }}>⚡ {tooltipChamp.attackSpeed.toFixed(2)}</span>
              <span style={{ color: '#cbd5e1' }}>🏹 Tầm {tooltipChamp.range}</span>
            </div>

            {/* Signature Skill Box */}
            <div
              style={{
                padding: '7px 8px',
                background: 'rgba(15, 23, 42, 0.85)',
                borderLeft: `3px solid ${tooltipChamp.accentColor || '#38bdf8'}`,
                borderRadius: 4,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#fde047' }}>
                  ✨ {tooltipChamp.skillName}
                </span>
                <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }}>
                  {tooltipChamp.skillDamageType === 'magic'
                    ? 'ST Phép'
                    : tooltipChamp.skillDamageType === 'true'
                    ? 'ST Chuẩn'
                    : 'ST Vật Lý'}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#e2e8f0', lineHeight: 1.4 }}>{tooltipChamp.skillDesc}</div>
              {tooltipChamp.skillValues && (
                <div style={{ marginTop: 4, fontSize: 10.5, color: '#7dd3fc', fontWeight: 700 }}>
                  Sức mạnh (1★/2★/3★): {tooltipChamp.skillValues.join(' / ')}
                </div>
              )}
              {tooltipChamp.effects && tooltipChamp.effects.length > 0 && (
                <div style={{ marginTop: 4, fontSize: 10, color: '#f9a8d4', fontWeight: 700 }}>
                  Hiệu ứng: {tooltipChamp.effects.join(' · ')}
                </div>
              )}
            </div>
            <div style={{ marginTop: 6, fontSize: 10, color: '#64748b', textAlign: 'right' }}>
              Di chuột vào Tộc/Hệ trên thẻ để xem chi tiết mốc kích hoạt
            </div>
          </div>
        )}

        {/* === FLOATING TRAIT HOVER TOOLTIP (WHEN HOVERING A TRAIT BADGE ON A SHOP CARD) === */}
        {tooltipTraitDef && hoveredTrait && (
          <div
            className="pixel-panel-gold"
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 12px)',
              width: 325,
              padding: 12,
              zIndex: 96,
              pointerEvents: 'none',
              background: 'rgba(9, 14, 28, 0.98)',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.92)',
              ...getTooltipLeftStyle(hoveredTrait.slotIdx),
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
                  fontSize: 17,
                  background: 'rgba(15, 23, 42, 0.95)',
                  border: `2px solid ${tooltipTraitDef.color}`,
                }}
              >
                {tooltipTraitDef.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#facc15' }}>
                  {tooltipTraitDef.name}
                  {tooltipTraitStatus ? ` (${tooltipTraitStatus.count}${tooltipTraitDef.countByStars ? '★' : ''})` : ''}
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                  {tooltipTraitDef.kind === 'origin'
                    ? 'Ban Nhạc (Tộc)'
                    : tooltipTraitDef.kind === 'solo'
                    ? 'Nghệ Sĩ Solo (Độc Nhất)'
                    : 'Hệ (Class)'}
                </div>
              </div>
            </div>

            <p style={{ margin: '0 0 8px', fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.4 }}>
              {tooltipTraitDef.description}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 3.5, marginBottom: 8 }}>
              {tooltipTraitDef.breakpoints.map((bp) => {
                const active = (tooltipTraitStatus?.count || 0) >= bp.count;
                return (
                  <div
                    key={bp.count}
                    style={{
                      fontSize: 11,
                      padding: '3px 6px',
                      background: active ? 'rgba(250, 204, 21, 0.16)' : 'rgba(15, 23, 42, 0.72)',
                      borderLeft: `3px solid ${active ? '#facc15' : '#475569'}`,
                      color: active ? '#fef08a' : '#94a3b8',
                    }}
                  >
                    <strong>({bp.count})</strong> {bp.summary}
                  </div>
                );
              })}
            </div>

            <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 5, fontWeight: 700 }}>
              Tướng thuộc {tooltipTraitDef.name}:
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {PLAYABLE_CHAMPIONS.filter(
                (c) =>
                  c.traits.includes(tooltipTraitDef.id) ||
                  (tooltipTraitDef.id === 'collab' && specialTraits?.collabChampIds.includes(c.id))
              ).map((c) => {
                const owned = ownedChampSet.has(c.id);
                const cCol = (COST_COLORS[c.cost] || COST_COLORS[1]).border;
                return (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 6px 2px 3px',
                      background: owned ? 'rgba(20, 83, 45, 0.7)' : '#0b1222',
                      border: `1.5px solid ${owned ? '#4ade80' : cCol}`,
                      borderRadius: 5,
                      fontSize: 10.5,
                      color: owned ? '#dcfce7' : '#e2e8f0',
                      fontWeight: owned ? 700 : 500,
                    }}
                  >
                    <img
                      src={getChampionPortraitSrc(c)}
                      alt={c.name}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        objectPosition: '72% 24%',
                      }}
                    />
                    <span>
                      {c.name}
                      {c.locked ? ' 🔒' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === DRAG-DOWN-TO-SELL DROP ZONE OVERLAY === */}
        {draggingSellUnit && (
          <div
            style={{
              position: 'absolute',
              inset: -4,
              zIndex: 40,
              borderRadius: 8,
              border: `2.5px dashed ${isDragOverSellZone ? '#fde047' : '#f87171'}`,
              background: isDragOverSellZone
                ? 'radial-gradient(circle, rgba(185, 28, 28, 0.94) 0%, rgba(69, 10, 26, 0.96) 100%)'
                : 'radial-gradient(circle, rgba(127, 29, 29, 0.88) 0%, rgba(15, 23, 42, 0.94) 100%)',
              boxShadow: isDragOverSellZone
                ? '0 0 28px rgba(250, 204, 21, 0.65), inset 0 0 24px rgba(248, 113, 113, 0.45)'
                : '0 0 18px rgba(239, 68, 68, 0.4)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              pointerEvents: 'none',
              transition: 'all 0.1s ease',
            }}
          >
            <div
              className="pixel-font"
              style={{
                fontSize: 13,
                color: isDragOverSellZone ? '#fef08a' : '#fca5a5',
                textShadow: '0 2px 10px rgba(0,0,0,0.85)',
              }}
            >
              💰 THẢ VÀO ĐÂY ĐỂ BÁN TƯỚNG
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#ffffff' }}>
              {draggingSellUnit.name} ({draggingSellUnit.stars}★) — Nhận{' '}
              <span style={{ color: '#facc15' }}>+{draggingSellUnit.sellValue}🪙</span>
            </div>
            {draggingSellUnit.itemCount > 0 && (
              <div style={{ fontSize: 11, color: '#bae6fd', fontWeight: 600 }}>
                ({draggingSellUnit.itemCount} trang bị đang cầm sẽ tự động trả về Kho Đồ)
              </div>
            )}
          </div>
        )}
        {shop.map((slot, idx) => {
          const champ = CHAMPIONS[slot.champId];
          if (!champ || slot.purchased) {
            return (
              <div
                key={idx}
                style={{
                  background: 'rgba(9, 14, 26, 0.65)',
                  border: '2px dashed #1e293b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#334155',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                ĐÃ MUA
              </div>
            );
          }

          const style = COST_COLORS[champ.cost] || COST_COLORS[1];
          const canAfford = gold >= champ.cost;
          const upgradeHint = getUpgradeHint(champ.id);
          const isPlanned = plannedSet.has(champ.id);

          return (
            <button
              key={idx}
              onClick={() => onBuyChampion(idx)}
              disabled={!canAfford}
              className={
                champ.cost === 7 ? 'prismatic-card' : upgradeHint ? 'upgrade-glow' : undefined
              }
              style={{
                position: 'relative',
                padding: 0,
                background: style.bg,
                border: `2px solid ${upgradeHint ? '#facc15' : isPlanned ? '#2dd4bf' : style.border}`,
                boxShadow: isPlanned ? '0 0 14px rgba(45, 212, 191, 0.6)' : undefined,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                cursor: canAfford ? 'pointer' : 'not-allowed',
                opacity: canAfford ? 1 : 0.55,
                textAlign: 'left',
                fontFamily: 'var(--font-ui)',
                transition: 'transform 0.08s ease, filter 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (canAfford) e.currentTarget.style.filter = 'brightness(1.12)';
                setHoveredCard({ champId: champ.id, slotIdx: idx });
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.filter = 'none';
                setHoveredCard((prev) => (prev?.slotIdx === idx ? null : prev));
                setHoveredTrait((prev) => (prev?.slotIdx === idx ? null : prev));
              }}
            >
              {/* Authentic TFT Full-Splash Champion Card! */}
              <div
                style={{
                  position: 'relative',
                  flex: 1,
                  width: '100%',
                  minHeight: 0,
                  background: '#070b14',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={getChampionSplashSrc(champ)}
                  alt={champ.name}
                  onError={(e) => {
                    const fb = getChampionFallbackSrc(champ);
                    if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                  }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: '66% 24%',
                    display: 'block',
                  }}
                />

                {/* Smooth dark scrim so traits & badges pop crisply over splash art */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(90deg, rgba(6,10,20,0.82) 0%, rgba(6,10,20,0.38) 46%, rgba(6,10,20,0.08) 100%), linear-gradient(180deg, rgba(6,10,20,0.06) 0%, rgba(6,10,20,0.68) 100%)',
                  }}
                />

                {/* Traits column floating neatly on the left side like real TFT */}
                <div
                  style={{
                    position: 'absolute',
                    left: 6,
                    bottom: 6,
                    maxWidth: '72%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    zIndex: 2,
                  }}
                >
                  {champ.traits.map((tid) => {
                    const tr = TRAITS[tid];
                    const isTraitHovered = hoveredTrait?.traitId === tid && hoveredTrait?.slotIdx === idx;
                    return (
                      <div
                        key={tid}
                        onMouseEnter={(e) => {
                          e.stopPropagation();
                          setHoveredTrait({ traitId: tid, slotIdx: idx });
                        }}
                        onMouseLeave={(e) => {
                          e.stopPropagation();
                          setHoveredTrait((prev) =>
                            prev?.traitId === tid && prev?.slotIdx === idx ? null : prev
                          );
                        }}
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: isTraitHovered ? '#fef08a' : '#f8fafc',
                          background: isTraitHovered ? 'rgba(30, 41, 59, 0.96)' : 'rgba(7, 11, 22, 0.8)',
                          borderLeft: `2.5px solid ${tr.color}`,
                          border: isTraitHovered ? `1px solid #facc15` : undefined,
                          borderRadius: 3,
                          padding: '1.5px 6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          backdropFilter: 'blur(2px)',
                          cursor: 'help',
                        }}
                      >
                        <span>{tr.icon}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{tr.name}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Team Planner Highlight Badge */}
                {isPlanned && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 5,
                      left: 5,
                      background: 'linear-gradient(135deg, #0d9488, #0f766e)',
                      border: '1.5px solid #5eead4',
                      borderRadius: 4,
                      color: '#ccfbf1',
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: '1.5px 6px',
                      boxShadow: '0 2px 10px rgba(45, 212, 191, 0.65)',
                      zIndex: 3,
                    }}
                  >
                    📌 ĐỘI HÌNH
                  </div>
                )}

                {/* Upgrade 2★/3★ Badge */}
                {upgradeHint && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 5,
                      right: 5,
                      background: 'linear-gradient(135deg, #eab308, #b45309)',
                      border: '1.5px solid #fef08a',
                      borderRadius: 4,
                      color: '#fef9c3',
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 6px',
                      boxShadow: '0 2px 10px rgba(250, 204, 21, 0.65)',
                      zIndex: 3,
                    }}
                  >
                    LÊN {upgradeHint}!
                  </div>
                )}
              </div>

              {/* Footer: Name & Gold Cost */}
              <div
                style={{
                  padding: '5px 8px',
                  background: '#0b1222',
                  borderTop: `2px solid ${style.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#f8fafc',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {champ.name}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: style.badge,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {champ.cost}🪙
                </span>
              </div>
            </button>
          );
        })}
        </div>
      </div>
    </footer>
  );
};
