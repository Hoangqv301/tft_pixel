import React, { useRef, useState } from 'react';
import { CHAMPIONS, PLAYABLE_CHAMPIONS, UNLOCKABLE_CHAMPIONS } from '../data/champions';
import { TRAIT_LIST, TRAITS } from '../data/traits';
import { getChampionPortraitSrc } from '../engine/portraitGenerator';
import { ActiveTraitStatus, ChampionDef, OwnedUnit, SpecialTraitState, TraitId } from '../types/game';

const BAND_ORIGINS = TRAIT_LIST.filter((t) => t.kind === 'origin');

interface LeftSidebarProps {
  activeTraits: ActiveTraitStatus[];
  boardUnits?: OwnedUnit[];
  unlockedIds?: Set<string>;
  heartsteelHearts?: number;
  heartsteelRoundsLeft?: number;
  specialTraits?: SpecialTraitState;
  onToggleTdSide?: () => void;
  onCashoutTdBling?: () => void;
  onToggleHeartsteelBias?: (champId: string) => void;
  onChangeIllbeatsAtk?: (delta: number) => void;
  onChangeSonaBand?: (band: TraitId) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTraits,
  boardUnits = [],
  unlockedIds = new Set<string>(),
  heartsteelHearts = 0,
  heartsteelRoundsLeft = 2,
  specialTraits,
  onToggleTdSide,
  onCashoutTdBling,
  onToggleHeartsteelBias,
  onChangeIllbeatsAtk,
  onChangeSonaBand,
}) => {
  const [hoveredTrait, setHoveredTrait] = useState<ActiveTraitStatus | null>(null);
  const [hoveredTraitChamp, setHoveredTraitChamp] = useState<ChampionDef | null>(null);
  const closeTraitTimerRef = useRef<number | null>(null);
  const [leftTab, setLeftTab] = useState<'traits' | 'unlocks'>('traits');
  const [unlockFilter, setUnlockFilter] = useState<'all' | 'locked' | 'unlocked'>('all');

  const openTraitTooltip = (st: ActiveTraitStatus) => {
    if (closeTraitTimerRef.current) {
      window.clearTimeout(closeTraitTimerRef.current);
      closeTraitTimerRef.current = null;
    }
    setHoveredTrait(st);
  };

  const scheduleCloseTraitTooltip = () => {
    if (closeTraitTimerRef.current) window.clearTimeout(closeTraitTimerRef.current);
    closeTraitTimerRef.current = window.setTimeout(() => {
      setHoveredTrait(null);
      setHoveredTraitChamp(null);
    }, 180);
  };

  const cancelCloseTraitTooltip = () => {
    if (closeTraitTimerRef.current) {
      window.clearTimeout(closeTraitTimerRef.current);
      closeTraitTimerRef.current = null;
    }
  };

  const tierBg: Record<string, string> = {
    bronze: 'linear-gradient(135deg, #92400e, #451a03)',
    silver: 'linear-gradient(135deg, #64748b, #334155)',
    gold: 'linear-gradient(135deg, #ca8a04, #713f12)',
    prismatic: 'linear-gradient(135deg, #9333ea, #0284c7)',
  };

  const tierBorder: Record<string, string> = {
    bronze: '#d97706',
    silver: '#cbd5e1',
    gold: '#facc15',
    prismatic: '#e879f9',
  };

  const activeMap = new Map(activeTraits.map((t) => [t.trait.id, t]));
  const tdActive = activeMap.get('truedamage')?.activeBreakpoint != null || activeMap.has('freestyle');
  const hsTrait = activeMap.get('heartsteel');
  const hsCount = hsTrait?.count || 0;
  const maxBiases = hsCount >= 5 ? 2 : hsCount >= 3 ? 1 : 0;
  const illTrait = activeMap.get('illbeats');
  const illMaxDec = illTrait?.activeBreakpoint
    ? illTrait.count >= 4
      ? 10
      : illTrait.count >= 3
      ? 7
      : 4
    : 0;
  const hasSona = boardUnits.some((u) => u.champId === 'sona');
  const hasHyperpop = activeMap.get('hyperpop')?.activeBreakpoint != null;
  const hasEightBit = activeMap.has('eightbit');

  const hsBoardChamps = Array.from(
    new Set(
      boardUnits
        .filter((u) => CHAMPIONS[u.champId]?.traits.includes('heartsteel'))
        .map((u) => u.champId)
    )
  );

  return (
    <aside
      style={{
        width: 210,
        display: 'flex',
        flexDirection: 'column',
        gap: 5,
        padding: '8px 6px 8px 8px',
        position: 'relative',
        zIndex: 65,
        overflow: 'visible',
      }}
    >
      {/* Active Traits & Set 19 Unlock Missions Switcher */}
      <div
        className="pixel-panel"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            borderBottom: '2px solid #1e293b',
          }}
        >
          <button
            onClick={() => setLeftTab('traits')}
            style={{
              padding: '7px 4px',
              background: leftTab === 'traits' ? '#1e293b' : 'transparent',
              border: 'none',
              borderBottom: leftTab === 'traits' ? '2px solid #facc15' : 'none',
              color: leftTab === 'traits' ? '#facc15' : '#94a3b8',
              fontFamily: 'var(--font-ui)',
              fontWeight: 700,
              fontSize: 10.5,
              cursor: 'pointer',
            }}
          >
            ✨ TỘC/HỆ ({activeTraits.length})
          </button>
          <button
            onClick={() => {
              setLeftTab('unlocks');
              setHoveredTrait(null);
            }}
            style={{
              padding: '7px 4px',
              background: leftTab === 'unlocks' ? '#1e293b' : 'transparent',
              border: 'none',
              borderBottom: leftTab === 'unlocks' ? '2px solid #4ade80' : 'none',
              color: leftTab === 'unlocks' ? '#4ade80' : '#94a3b8',
              fontFamily: 'var(--font-ui)',
              fontWeight: 700,
              fontSize: 10.5,
              cursor: 'pointer',
            }}
          >
            🔓 MỞ KHÓA ({unlockedIds.size}/{UNLOCKABLE_CHAMPIONS.length})
          </button>
        </div>

        {leftTab === 'unlocks' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ display: 'flex', gap: 3, padding: '5px 6px', borderBottom: '1px solid #1e293b' }}>
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'locked', label: 'Chưa mở' },
                  { id: 'unlocked', label: 'Đã mở' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setUnlockFilter(f.id)}
                  style={{
                    flex: 1,
                    padding: '3px 2px',
                    fontSize: 9.5,
                    fontWeight: 700,
                    background: unlockFilter === f.id ? '#0f172a' : 'transparent',
                    border: `1px solid ${unlockFilter === f.id ? '#4ade80' : '#334155'}`,
                    color: unlockFilter === f.id ? '#86efac' : '#94a3b8',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 6, display: 'flex', flexDirection: 'column', gap: 5 }}>
              {UNLOCKABLE_CHAMPIONS.filter((c) => {
                const isOpen = unlockedIds.has(c.id);
                if (unlockFilter === 'unlocked') return isOpen;
                if (unlockFilter === 'locked') return !isOpen;
                return true;
              })
                .sort((a, b) => {
                  const ua = unlockedIds.has(a.id) ? 1 : 0;
                  const ub = unlockedIds.has(b.id) ? 1 : 0;
                  if (ua !== ub) return ub - ua;
                  return a.cost - b.cost;
                })
                .map((c) => {
                  const isOpen = unlockedIds.has(c.id);
                  return (
                    <div
                      key={c.id}
                      style={{
                        padding: '5px 6px',
                        background: isOpen ? 'rgba(20, 83, 45, 0.32)' : 'rgba(15, 23, 42, 0.72)',
                        border: `1px solid ${isOpen ? '#4ade80' : '#1e293b'}`,
                        borderRadius: 4,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <img
                          src={getChampionPortraitSrc(c)}
                          alt={c.name}
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 4,
                            objectFit: 'cover',
                            objectPosition: '70% 24%',
                            border: `1.5px solid ${isOpen ? '#4ade80' : '#475569'}`,
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: isOpen ? '#86efac' : '#f1f5f9',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {c.name}
                            </span>
                            <span style={{ fontSize: 9.5, fontWeight: 700, color: isOpen ? '#4ade80' : '#facc15' }}>
                              {isOpen ? '✓ MỞ' : `${c.cost}🪙`}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 9.5, color: isOpen ? '#bbf7d0' : '#94a3b8', lineHeight: 1.3 }}>
                        {c.unlockReqText || 'Mở khóa bằng nhiệm vụ đặc biệt Mùa 19'}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : (
        <div style={{ flex: 1, overflowY: 'auto', padding: 6, display: 'flex', flexDirection: 'column', gap: 5 }}>
          {activeTraits.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: 12, padding: 8, textAlign: 'center' }}>
              Đặt tướng lên bàn cờ để kích hoạt Tộc & Hệ!
            </div>
          ) : (
            activeTraits.map((st) => {
              const tier = st.activeBreakpoint?.tier;
              const firstReq = st.trait.breakpoints[0].count;
              const isActivated = st.activeBreakpoint !== null;
              return (
                <div
                  key={st.trait.id}
                  onMouseEnter={() => openTraitTooltip(st)}
                  onMouseLeave={scheduleCloseTraitTooltip}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 6px',
                    background: isActivated ? 'rgba(30, 41, 59, 0.94)' : 'rgba(15, 23, 42, 0.55)',
                    border: `1.5px solid ${tier ? tierBorder[tier] : '#1e293b'}`,
                    cursor: 'help',
                  }}
                >
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: tier ? tierBg[tier] : '#1e293b',
                      border: `1.5px solid ${tier ? tierBorder[tier] : '#475569'}`,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    {st.trait.icon}
                  </div>
                  <div
                    className="pixel-font"
                    style={{
                      fontSize: 9,
                      color: isActivated ? '#fde047' : '#cbd5e1',
                      background: '#090d16',
                      border: `1px solid ${tier ? tierBorder[tier] : '#334155'}`,
                      width: 22,
                      height: 22,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {st.count}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: isActivated ? '#f8fafc' : '#94a3b8',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {st.trait.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>
                      {!isActivated ? (
                        <span>
                          <strong style={{ color: '#cbd5e1' }}>{st.count}</strong> / {firstReq}
                          {st.trait.countByStars ? '★' : ''}
                        </span>
                      ) : (
                        st.trait.breakpoints.map((bp, i) => {
                          const isCurrent = st.activeBreakpoint?.count === bp.count;
                          return (
                            <span key={bp.count}>
                              {i > 0 && ' › '}
                              <span
                                style={{
                                  color: isCurrent ? '#facc15' : st.count >= bp.count ? '#cbd5e1' : '#475569',
                                  fontWeight: isCurrent ? 700 : 500,
                                }}
                              >
                                {bp.count}
                              </span>
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        )}
      </div>

      {/* === INTERACTIVE SPECIAL SET 19 BAND & SOLO WIDGETS === */}
      {specialTraits && tdActive && onToggleTdSide && (
        <div className="pixel-panel" style={{ padding: '6px 7px', borderColor: '#22d3ee', fontSize: 10.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ color: '#22d3ee', fontWeight: 700 }}>💿 True Damage</span>
            <span style={{ color: '#fde047', fontWeight: 700 }}>{specialTraits.tdBling} Bling</span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="pixel-btn"
              onClick={onToggleTdSide}
              style={{
                flex: 1,
                padding: '3px 5px',
                fontSize: 10,
                borderColor: specialTraits.tdSide === 'A' ? '#4ade80' : '#f472b6',
                color: specialTraits.tdSide === 'A' ? '#86efac' : '#f9a8d4',
              }}
            >
              {specialTraits.tdSide === 'A' ? 'Mặt A (Thắng/Vàng)' : 'Mặt B (Thua/Hồi HP)'}
            </button>
            {specialTraits.tdBling >= 40 && onCashoutTdBling && (
              <button
                className="pixel-btn pixel-btn-gold"
                onClick={onCashoutTdBling}
                style={{ padding: '3px 6px', fontSize: 10 }}
              >
                Nổ Hũ!
              </button>
            )}
          </div>
        </div>
      )}

      {specialTraits && maxBiases > 0 && hsBoardChamps.length > 0 && onToggleHeartsteelBias && (
        <div className="pixel-panel" style={{ padding: '6px 7px', borderColor: '#fb7185', fontSize: 10.5 }}>
          <div style={{ color: '#fda4af', fontWeight: 700, marginBottom: 4 }}>
            ⭐ Bias Heartsteel ({specialTraits.heartsteelBiases.filter((id) => hsBoardChamps.includes(id)).length}/{maxBiases})
          </div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {hsBoardChamps.map((cid) => {
              const active = specialTraits.heartsteelBiases.includes(cid);
              return (
                <button
                  key={cid}
                  onClick={() => onToggleHeartsteelBias(cid)}
                  className="pixel-btn"
                  style={{
                    padding: '2px 5px',
                    fontSize: 9.5,
                    borderColor: active ? '#facc15' : '#475569',
                    color: active ? '#fef08a' : '#cbd5e1',
                  }}
                >
                  {active ? '★ ' : ''}
                  {CHAMPIONS[cid]?.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {specialTraits && illMaxDec > 0 && onChangeIllbeatsAtk && (
        <div className="pixel-panel" style={{ padding: '6px 7px', borderColor: '#a855f7', fontSize: 10.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ color: '#d8b4fe', fontWeight: 700 }}>🎛️ Mixer Illbeats</span>
            <span style={{ color: '#94a3b8' }}>
              ⚔️{Math.min(illMaxDec, specialTraits.illbeatsAtkDecibels)} / 🛡️
              {Math.max(0, illMaxDec - specialTraits.illbeatsAtkDecibels)}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="pixel-btn"
              onClick={() => onChangeIllbeatsAtk(1)}
              style={{ flex: 1, padding: '2px 4px', fontSize: 10 }}
            >
              +Công
            </button>
            <button
              className="pixel-btn"
              onClick={() => onChangeIllbeatsAtk(-1)}
              style={{ flex: 1, padding: '2px 4px', fontSize: 10 }}
            >
              +Thủ
            </button>
          </div>
        </div>
      )}

      {specialTraits && hasSona && onChangeSonaBand && (
        <div className="pixel-panel" style={{ padding: '6px 7px', borderColor: '#38bdf8', fontSize: 10.5 }}>
          <div style={{ color: '#7dd3fc', fontWeight: 700, marginBottom: 4 }}>🎵 Nhà Sản Xuất (Sona)</div>
          <select
            value={specialTraits.sonaBand}
            onChange={(e) => onChangeSonaBand(e.target.value as TraitId)}
            style={{
              width: '100%',
              background: '#090d16',
              color: '#fef08a',
              border: '1px solid #38bdf8',
              padding: '3px 5px',
              fontSize: 10.5,
              fontFamily: 'var(--font-ui)',
            }}
          >
            {BAND_ORIGINS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.icon} {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {specialTraits && hasHyperpop && (
        <div className="pixel-panel" style={{ padding: '5px 7px', borderColor: '#f472b6', fontSize: 10.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#f9a8d4', fontWeight: 700 }}>🎉 Phấn Khích Lv.{specialTraits.hyperpopLevel + 1}</span>
            <span style={{ color: '#fde047' }}>{specialTraits.hyperpopHype} Hype</span>
          </div>
        </div>
      )}

      {specialTraits && hasEightBit && (
        <div className="pixel-panel" style={{ padding: '5px 7px', borderColor: '#facc15', fontSize: 10.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#fde047', fontWeight: 700 }}>🕹️ 8-Bit Điểm</span>
            <span style={{ color: '#38bdf8' }}>{specialTraits.eightBitScore.toLocaleString()}</span>
          </div>
        </div>
      )}

      {specialTraits?.guFengMaxLevel11 && (
        <div className="pixel-panel" style={{ padding: '5px 7px', borderColor: '#10b981', fontSize: 10.5, color: '#6ee7b7', fontWeight: 700 }}>
          📜 Cổ Phong 4: Đã mở Cấp 11!
        </div>
      )}

      {/* Heartsteel Hearts Counter */}
      {heartsteelHearts > 0 && (
        <div
          className="pixel-panel"
          style={{
            padding: '6px 8px',
            borderColor: '#fb7185',
            background: 'rgba(69, 10, 26, 0.88)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11,
          }}
        >
          <span style={{ color: '#fda4af', fontWeight: 700 }}>❤️ {heartsteelHearts} Tim</span>
          <span style={{ color: '#fde047' }}>Nổ sau {heartsteelRoundsLeft}v</span>
        </div>
      )}

      {/* Interactive Trait Hover Tooltip — glide mouse right onto any champion to inspect stats, skill & unlock! */}
      {hoveredTrait && (
        <div
          onMouseEnter={cancelCloseTraitTooltip}
          onMouseLeave={scheduleCloseTraitTooltip}
          style={{
            position: 'absolute',
            left: 206,
            top: 10,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            zIndex: 92,
            pointerEvents: 'auto',
            paddingLeft: 8, // invisible hover bridge between trait row and popup!
          }}
        >
          <div
            className="pixel-panel-gold"
            style={{
              width: 295,
              padding: 12,
              boxShadow: '0 10px 30px rgba(0,0,0,0.9)',
              background: 'rgba(9, 14, 28, 0.98)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 18 }}>{hoveredTrait.trait.icon}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#facc15' }}>
                  {hoveredTrait.trait.name} ({hoveredTrait.count}
                  {hoveredTrait.trait.countByStars ? '★' : ''})
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  {hoveredTrait.trait.kind === 'origin'
                    ? 'Ban Nhạc (Origin)'
                    : hoveredTrait.trait.kind === 'solo'
                    ? 'Nghệ Sĩ Solo (Độc Nhất)'
                    : 'Hệ (Class)'}
                </div>
              </div>
            </div>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#cbd5e1', lineHeight: 1.4 }}>
              {hoveredTrait.trait.description}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
              {hoveredTrait.trait.breakpoints.map((bp) => {
                const active = hoveredTrait.count >= bp.count;
                return (
                  <div
                    key={bp.count}
                    style={{
                      fontSize: 11,
                      padding: '3px 6px',
                      background: active ? 'rgba(250, 204, 21, 0.14)' : 'rgba(15, 23, 42, 0.7)',
                      borderLeft: `3px solid ${active ? '#facc15' : '#475569'}`,
                      color: active ? '#fef08a' : '#94a3b8',
                    }}
                  >
                    <strong>({bp.count})</strong> {bp.summary}
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 11, color: '#7dd3fc', marginBottom: 5, fontWeight: 700 }}>
              Tướng cùng kích (di chuột vào tướng để xem chi tiết & cách mở khóa):
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {PLAYABLE_CHAMPIONS.filter(
                (c) =>
                  c.traits.includes(hoveredTrait.trait.id) ||
                  (hoveredTrait.trait.id === 'collab' &&
                    specialTraits?.collabChampIds.includes(c.id))
              )
                .sort((a, b) => a.cost - b.cost)
                .map((c) => {
                  const isChampHovered = hoveredTraitChamp?.id === c.id;
                  const isUnlocked = !c.locked || unlockedIds.has(c.id);
                  const costCol =
                    c.cost === 7
                      ? '#f472b6'
                      : c.cost === 5
                      ? '#facc15'
                      : c.cost === 4
                      ? '#c084fc'
                      : c.cost === 3
                      ? '#38bdf8'
                      : c.cost === 2
                      ? '#4ade80'
                      : '#94a3b8';
                  return (
                    <div
                      key={c.id}
                      onMouseEnter={() => setHoveredTraitChamp(c)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 6px',
                        borderRadius: 5,
                        background: isChampHovered ? 'rgba(56, 189, 248, 0.22)' : '#0b1222',
                        border: `1.5px solid ${isChampHovered ? '#facc15' : costCol}`,
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: isChampHovered ? '#fef08a' : '#f1f5f9',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={getChampionPortraitSrc(c)}
                        alt={c.name}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          objectPosition: '72% 24%',
                          border: `1px solid ${costCol}`,
                        }}
                      />
                      <span>
                        {c.name}
                        {c.locked ? (isUnlocked ? ' 🔓' : ' 🔒') : ''}
                      </span>
                      <span style={{ fontSize: 9.5, color: costCol }}>{c.cost}🪙</span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Side-by-Side Champion Detail & Unlock Condition Card when hovering a champion inside Trait Popup! */}
          {hoveredTraitChamp && (() => {
            const c = hoveredTraitChamp;
            const isUnlocked = !c.locked || unlockedIds.has(c.id);
            const costCol =
              c.cost === 7
                ? '#f472b6'
                : c.cost === 5
                ? '#facc15'
                : c.cost === 4
                ? '#c084fc'
                : c.cost === 3
                ? '#38bdf8'
                : c.cost === 2
                ? '#4ade80'
                : '#94a3b8';
            return (
              <div
                className="pixel-panel-gold"
                style={{
                  width: 280,
                  padding: 12,
                  background: 'rgba(8, 12, 24, 0.98)',
                  boxShadow: '0 12px 32px rgba(0,0,0,0.92)',
                }}
              >
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                  <img
                    src={getChampionPortraitSrc(c)}
                    alt={c.name}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      objectFit: 'cover',
                      objectPosition: '70% 24%',
                      border: `2px solid ${costCol}`,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 14.5, fontWeight: 800, color: '#fef08a' }}>{c.name}</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: costCol }}>{c.cost}🪙</span>
                    </div>
                    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                      {c.title} · {c.role}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 3 }}>
                      {c.traits.map((tid) => (
                        <span
                          key={tid}
                          style={{
                            fontSize: 9.5,
                            padding: '1px 5px',
                            borderRadius: 3,
                            background: '#1e293b',
                            border: `1px solid ${TRAITS[tid]?.color || '#475569'}`,
                            color: '#f1f5f9',
                          }}
                        >
                          {TRAITS[tid]?.icon} {TRAITS[tid]?.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Unlock Condition Banner if Locked/Unlockable */}
                {c.locked && (
                  <div
                    style={{
                      padding: '6px 8px',
                      marginBottom: 8,
                      borderRadius: 5,
                      background: isUnlocked ? 'rgba(20, 83, 45, 0.45)' : 'rgba(120, 53, 15, 0.38)',
                      border: `1.5px solid ${isUnlocked ? '#4ade80' : '#facc15'}`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: isUnlocked ? '#86efac' : '#fde047',
                        marginBottom: 2,
                      }}
                    >
                      {isUnlocked ? '🔓 ĐÃ MỞ KHÓA TRONG TRẬN' : '🔒 ĐIỀU KIỆN MỞ KHÓA MÙA 19'}
                    </div>
                    <div style={{ fontSize: 11, color: '#f8fafc', lineHeight: 1.35 }}>
                      {c.unlockReqText || 'Hoàn thành nhiệm vụ đặc biệt để mở khóa tướng này trong cửa hàng.'}
                    </div>
                  </div>
                )}

                {/* Base Stats */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 4,
                    padding: 6,
                    background: '#090e1c',
                    borderRadius: 5,
                    fontSize: 10.5,
                    marginBottom: 8,
                  }}
                >
                  <div>❤️ {c.maxHp}</div>
                  <div>⚔️ {c.ad}</div>
                  <div>⚡ {c.attackSpeed.toFixed(2)}</div>
                  <div>🛡️ {c.armor}/{c.mr}</div>
                  <div>💧 {c.startMana}/{c.maxMana}</div>
                  <div>🎯 Tầm {c.range}</div>
                </div>

                {/* Skill */}
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#38bdf8', marginBottom: 3 }}>
                  ✨ {c.skillName}
                </div>
                <div style={{ fontSize: 11, color: '#e2e8f0', lineHeight: 1.4 }}>
                  {c.skillDesc}
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>
                  Sát thương/Hiệu ứng: <strong style={{ color: '#facc15' }}>{c.skillValues.join(' / ')}</strong>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </aside>
  );
};
