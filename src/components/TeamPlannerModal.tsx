import React, { useMemo, useState } from 'react';
import { ClipboardList, Crown, Trash2, X } from 'lucide-react';
import { CHAMPIONS, PLAYABLE_CHAMPIONS, UNLOCKABLE_CHAMPIONS } from '../data/champions';
import { TRAITS } from '../data/traits';
import { getChampionPortraitSrc } from '../engine/portraitGenerator';
import { computeActiveTraits } from '../engine/traitsEngine';
import { OwnedUnit } from '../types/game';

const COST_COLOR: Record<number, string> = {
  1: '#94a3b8',
  2: '#4ade80',
  3: '#38bdf8',
  4: '#c084fc',
  5: '#facc15',
  7: '#f472b6',
};

interface TeamPlannerModalProps {
  plannedChampIds: string[];
  unlockedIds: Set<string>;
  onToggleChamp: (champId: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const TeamPlannerModal: React.FC<TeamPlannerModalProps> = ({
  plannedChampIds,
  unlockedIds,
  onToggleChamp,
  onClearAll,
  onClose,
}) => {
  const [costFilter, setCostFilter] = useState<number>(0);

  const plannedSet = useMemo(() => new Set(plannedChampIds), [plannedChampIds]);

  const plannedTraits = useMemo(() => {
    const fakeBoard: OwnedUnit[] = plannedChampIds.map((cid, idx) => ({
      uid: `plan_${idx}`,
      champId: cid,
      stars: 1,
      items: [],
      location: { type: 'board', col: idx % 7, row: 4 + Math.floor(idx / 7) },
    }));
    return computeActiveTraits(fakeBoard);
  }, [plannedChampIds]);

  const filteredPool = useMemo(() => {
    return PLAYABLE_CHAMPIONS.filter((c) => costFilter === 0 || c.cost === costFilter).sort(
      (a, b) => a.cost - b.cost || a.name.localeCompare(b.name)
    );
  }, [costFilter]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 110,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="pixel-panel-gold"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(920px, 95vw)',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '2px solid #2a3958',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ClipboardList size={18} color="#2dd4bf" />
            <span className="pixel-font" style={{ fontSize: 12, color: '#5eead4' }}>
              BỘ LẬP KẾ HOẠCH ĐỘI HÌNH ({plannedChampIds.length}/10)
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {plannedChampIds.length > 0 && (
              <button
                className="pixel-btn pixel-btn-red"
                onClick={onClearAll}
                style={{ padding: '4px 9px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={13} /> Xóa hết
              </button>
            )}
            <button className="pixel-btn" onClick={onClose} style={{ padding: '4px 8px' }}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Selected Planned Slots + Live Trait Preview */}
        <div style={{ padding: '10px 14px', background: '#090e1c', borderBottom: '1px solid #1e293b' }}>
          <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 8 }}>
            Chọn tối đa 10 tướng vào khung bài — hệ thống sẽ <strong style={{ color: '#5eead4' }}>tự động đánh dấu 📌 ĐỘI HÌNH</strong> khi tướng xuất hiện trong Cửa Hàng!
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 6, marginBottom: 8 }}>
            {Array.from({ length: 10 }).map((_, idx) => {
              const cid = plannedChampIds[idx];
              const def = cid ? CHAMPIONS[cid] : null;
              return (
                <button
                  key={idx}
                  onClick={() => def && onToggleChamp(def.id)}
                  title={def ? `Bấm để bỏ ${def.name}` : `Ô trống #${idx + 1}`}
                  style={{
                    height: 58,
                    padding: 0,
                    background: def ? '#0f172a' : 'rgba(15, 23, 42, 0.5)',
                    border: `2px solid ${def ? COST_COLOR[def.cost] || '#2dd4bf' : '#26334d'}`,
                    borderRadius: 6,
                    cursor: def ? 'pointer' : 'default',
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {def ? (
                    <>
                      <img
                        src={getChampionPortraitSrc(def)}
                        alt={def.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: '70% 24%',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          padding: '2px 2px',
                          background: 'rgba(6, 10, 20, 0.88)',
                          fontSize: 9,
                          fontWeight: 700,
                          color: '#f8fafc',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {def.name}
                      </div>
                    </>
                  ) : (
                    <span style={{ color: '#334155', fontSize: 16 }}>+</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Preview of Active Traits */}
          {plannedTraits.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {plannedTraits.map((st) => (
                <span
                  key={st.trait.id}
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 4,
                    background: st.activeBreakpoint ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.7)',
                    border: `1px solid ${st.activeBreakpoint ? '#facc15' : '#334155'}`,
                    color: st.activeBreakpoint ? '#fef08a' : '#94a3b8',
                  }}
                >
                  {st.trait.icon} {st.trait.name} ({st.count}/{st.trait.breakpoints[0].count})
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Cost Filters */}
        <div style={{ display: 'flex', gap: 6, padding: '8px 14px', borderBottom: '1px solid #1e293b', flexWrap: 'wrap' }}>
          {[0, 1, 2, 3, 4, 5, 7].map((c) => (
            <button
              key={c}
              className="pixel-btn"
              onClick={() => setCostFilter(c)}
              style={{
                padding: '4px 10px',
                fontSize: 11,
                borderColor: costFilter === c ? (c === 0 ? '#5eead4' : COST_COLOR[c]) : '#334155',
                color: costFilter === c ? (c === 0 ? '#5eead4' : COST_COLOR[c]) : '#cbd5e1',
              }}
            >
              {c === 0 ? 'Tất cả (94)' : `${c} Vàng`}
            </button>
          ))}
        </div>

        {/* Champion Picker Grid */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 12,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
            gap: 8,
          }}
        >
          {filteredPool.map((c) => {
            const isPicked = plannedSet.has(c.id);
            const isLockedNow = Boolean(c.locked && !unlockedIds.has(c.id));
            return (
              <button
                key={c.id}
                onClick={() => onToggleChamp(c.id)}
                style={{
                  padding: 5,
                  background: isPicked ? 'rgba(20, 184, 166, 0.22)' : '#0d1526',
                  border: `2px solid ${isPicked ? '#2dd4bf' : COST_COLOR[c.cost] || '#334155'}`,
                  borderRadius: 6,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  textAlign: 'left',
                  fontFamily: 'var(--font-ui)',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <img
                    src={getChampionPortraitSrc(c)}
                    alt={c.name}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 5,
                      objectFit: 'cover',
                      objectPosition: '70% 24%',
                      border: `1.5px solid ${COST_COLOR[c.cost] || '#64748b'}`,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: isPicked ? '#5eead4' : '#f8fafc',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {c.name}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: COST_COLOR[c.cost] }}>
                      {c.cost}🪙 {isLockedNow ? '🔒' : ''}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 9.5, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.traits.map((t) => `${TRAITS[t]?.icon || ''}${TRAITS[t]?.name || t}`).join(' · ')}
                </div>
                {isPicked && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 3,
                      right: 4,
                      fontSize: 9,
                      fontWeight: 800,
                      color: '#5eead4',
                    }}
                  >
                    📌
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ================= HIGH-TIER (5-COST / 7-COST UNIQUE & UNLOCKABLES) QUICK VIEW ================= */
export const HighTierOverviewModal: React.FC<{
  unlockedIds: Set<string>;
  onClose: () => void;
}> = ({ unlockedIds, onClose }) => {
  const [tab, setTab] = useState<'high' | 'unlocks'>('high');
  const highTierChamps = useMemo(
    () =>
      PLAYABLE_CHAMPIONS.filter((c) => c.cost >= 5).sort(
        (a, b) => b.cost - a.cost || a.name.localeCompare(b.name)
      ),
    []
  );

  const list = tab === 'high' ? highTierChamps : UNLOCKABLE_CHAMPIONS;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 110,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="pixel-panel-gold"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(840px, 95vw)',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '2px solid #2a3958',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Crown size={18} color="#facc15" />
            <span className="pixel-font" style={{ fontSize: 12, color: '#facc15' }}>
              TƯỚNG BẬC CAO & ĐỘC NHẤT MÙA 19
            </span>
          </div>
          <button className="pixel-btn" onClick={onClose} style={{ padding: '4px 8px' }}>
            <X size={15} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, padding: '8px 14px', borderBottom: '1px solid #1e293b' }}>
          <button
            className="pixel-btn"
            onClick={() => setTab('high')}
            style={{
              padding: '5px 12px',
              fontSize: 11.5,
              borderColor: tab === 'high' ? '#facc15' : '#334155',
              color: tab === 'high' ? '#fde047' : '#94a3b8',
            }}
          >
            👑 Tướng 5 & 7 Vàng ({highTierChamps.length})
          </button>
          <button
            className="pixel-btn"
            onClick={() => setTab('unlocks')}
            style={{
              padding: '5px 12px',
              fontSize: 11.5,
              borderColor: tab === 'unlocks' ? '#4ade80' : '#334155',
              color: tab === 'unlocks' ? '#86efac' : '#94a3b8',
            }}
          >
            🔓 Tiến Độ Mở Khóa ({unlockedIds.size}/{UNLOCKABLE_CHAMPIONS.length})
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 12,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
            gap: 8,
          }}
        >
          {list.map((c) => {
            const isOpen = !c.locked || unlockedIds.has(c.id);
            return (
              <div
                key={c.id}
                style={{
                  padding: 8,
                  background: isOpen ? '#0d1526' : 'rgba(15, 23, 42, 0.55)',
                  border: `1.5px solid ${c.cost === 7 ? '#f472b6' : isOpen ? COST_COLOR[c.cost] : '#334155'}`,
                  borderRadius: 6,
                  display: 'flex',
                  gap: 8,
                }}
              >
                <img
                  src={getChampionPortraitSrc(c)}
                  alt={c.name}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 6,
                    objectFit: 'cover',
                    objectPosition: '70% 24%',
                    border: `2px solid ${COST_COLOR[c.cost] || '#94a3b8'}`,
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#f8fafc' }}>{c.name}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: COST_COLOR[c.cost] }}>
                      {c.cost}🪙 {c.locked ? (isOpen ? '✓' : '🔒') : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>
                    {c.traits.map((t) => `${TRAITS[t]?.icon || ''} ${TRAITS[t]?.name || t}`).join(' · ')}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 3, lineHeight: 1.3 }}>
                    {c.locked && c.unlockReqText ? `🔑 ${c.unlockReqText}` : `⚡ ${c.skillName}: ${c.skillDesc}`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
