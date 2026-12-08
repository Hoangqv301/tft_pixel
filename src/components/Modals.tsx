import React, { useState } from 'react';
import { Eye, Lock, RefreshCw, Sparkles, Trash2, Trophy, Unlock, X } from 'lucide-react';
import { CHAMPIONS, PLAYABLE_CHAMPIONS, UNLOCKABLE_CHAMPIONS } from '../data/champions';
import { ARENA_LIST, ARENAS, BOOM_LIST } from '../data/cosmetics';
import { getSellValue } from '../data/economy';
import { combineComponents, COMPONENT_IDS, formatItemStatsList, getItemMetaInfo, ITEMS } from '../data/items';
import { TACTICIAN_LIST, TRAIT_LIST, TRAITS } from '../data/traits';
import {
  getChampionFallbackSrc,
  getChampionPortraitSrc,
  getChampionSplashSrc,
  getTacticianPortraitSrc,
} from '../engine/portraitGenerator';
import { ActiveTraitStatus, ArenaId, AugmentDef, BoomId, ItemId, OwnedUnit, TacticianId, TraitId } from '../types/game';
import { ItemPixelIcon } from './ItemPixelIcon';

/* ================= TITLE SCREEN ================= */
export const TitleScreen: React.FC<{
  selectedTactician: TacticianId;
  onSelectTactician: (id: TacticianId) => void;
  selectedArena: ArenaId;
  onSelectArena: (id: ArenaId) => void;
  selectedBoom: BoomId;
  onSelectBoom: (id: BoomId) => void;
  onStartGame: () => void;
  onOpenCreateRoom: () => void;
  onOpenJoinRoom: () => void;
}> = ({
  selectedTactician,
  onSelectTactician,
  selectedArena,
  onSelectArena,
  selectedBoom,
  onSelectBoom,
  onStartGame,
  onOpenCreateRoom,
  onOpenJoinRoom,
}) => {
  const [loadoutTab, setLoadoutTab] = useState<'tactician' | 'arena' | 'boom'>('tactician');
  const activeArenaDef = ARENAS[selectedArena] || ARENAS.celestial_festival;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundImage: `url(${activeArenaDef.imageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        transition: 'background-image 0.25s ease',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle, rgba(7,11,20,0.68) 0%, rgba(5,8,16,0.94) 100%)',
        }}
      />

      <div
        className="pixel-panel-gold"
        style={{
          position: 'relative',
          maxWidth: 660,
          width: '92%',
          padding: '32px 36px',
          textAlign: 'center',
        }}
      >
        <div
          className="pixel-font"
          style={{
            fontSize: 10,
            color: '#38bdf8',
            letterSpacing: 2,
            marginBottom: 8,
          }}
        >
          MÙA 19 · NHẠC HỘI MUÔN MÀU (PRISMATIC TOUR)
        </div>

        <h1
          className="pixel-font"
          style={{
            margin: '0 0 8px',
            fontSize: 28,
            color: '#facc15',
            textShadow: '4px 4px 0 #78350f',
            lineHeight: 1.35,
          }}
        >
          PIXEL TFT
        </h1>

        <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#cbd5e1', fontWeight: 600 }}>
          94 Tướng Chuẩn Bản 19.1 (36 Mở Khóa 🔒) · 47 Tộc/Hệ · 25 Kỳ Ngộ · 7 Lõi Anh Hùng
        </p>

        {/* Showcase row of Set 19 Official HD Champion Portraits */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 6,
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          {['sona', 'baron_nashor', 'aphelios', 'leesin', 'yone', 'jhin', 'ahri', 'kaisa', 'ekko', 'bard'].map(
            (id) => (
              <img
                key={id}
                src={getChampionPortraitSrc(CHAMPIONS[id])}
                alt={CHAMPIONS[id].name}
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  objectPosition: '72% 24%',
                  background: '#070b14',
                  border: `2px solid ${CHAMPIONS[id].accentColor}`,
                  boxShadow: `0 0 12px ${CHAMPIONS[id].accentColor}66`,
                }}
              />
            )
          )}
        </div>

        {/* Full TFT Loadout Selector: Linh Thú / Sàn Đấu / Chưởng Lực */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 10 }}>
            {(
              [
                { id: 'tactician', label: '🐾 Linh Thú (4)' },
                { id: 'arena', label: '🏟️ Sàn Đấu (4)' },
                { id: 'boom', label: '💥 Chưởng Lực (5)' },
              ] as const
            ).map((tb) => (
              <button
                key={tb.id}
                onClick={() => setLoadoutTab(tb.id)}
                className={`pixel-btn ${loadoutTab === tb.id ? 'pixel-btn-gold' : ''}`}
                style={{ padding: '5px 12px', fontSize: 11.5, borderRadius: 6 }}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {loadoutTab === 'tactician' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, maxHeight: 220, overflowY: 'auto' }}>
              {TACTICIAN_LIST.map((t) => {
                const active = selectedTactician === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onSelectTactician(t.id)}
                    style={{
                      padding: '6px 6px',
                      borderRadius: 8,
                      background: active ? 'rgba(250, 204, 21, 0.16)' : '#0b1222',
                      border: `2px solid ${active ? t.accentColor : '#334155'}`,
                      color: '#f8fafc',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                    }}
                  >
                    <img
                      src={getTacticianPortraitSrc(t.id)}
                      alt={t.name}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        objectFit: 'contain',
                        background: 'radial-gradient(circle, rgba(30,41,59,0.9), rgba(7,11,22,0.95))',
                        border: `2px solid ${t.accentColor}`,
                        padding: 2,
                        marginBottom: 4,
                        boxShadow: active ? `0 0 12px ${t.accentColor}88` : 'none',
                      }}
                    />
                    <div style={{ fontSize: 11, fontWeight: 700, color: active ? '#fef08a' : '#e2e8f0' }}>
                      {t.name}
                    </div>
                    <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 2 }}>{t.finisherName}</div>
                  </button>
                );
              })}
            </div>
          )}

          {loadoutTab === 'arena' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7, maxHeight: 220, overflowY: 'auto' }}>
              {ARENA_LIST.map((ar) => {
                const active = selectedArena === ar.id;
                return (
                  <button
                    key={ar.id}
                    onClick={() => onSelectArena(ar.id)}
                    style={{
                      padding: 4,
                      borderRadius: 8,
                      background: active ? 'rgba(250, 204, 21, 0.16)' : '#0b1222',
                      border: `2px solid ${active ? ar.accentColor : '#334155'}`,
                      color: '#f8fafc',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                      textAlign: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={ar.imageUrl}
                      alt={ar.name}
                      style={{
                        width: '100%',
                        height: 60,
                        objectFit: 'cover',
                        borderRadius: 5,
                        display: 'block',
                        marginBottom: 5,
                      }}
                    />
                    <div style={{ fontSize: 11, fontWeight: 700, color: active ? '#fef08a' : '#e2e8f0' }}>
                      {ar.name}
                    </div>
                    <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 1 }}>{ar.subtitle}</div>
                  </button>
                );
              })}
            </div>
          )}

          {loadoutTab === 'boom' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {BOOM_LIST.map((b) => {
                const active = selectedBoom === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => onSelectBoom(b.id)}
                    style={{
                      padding: '8px 5px',
                      borderRadius: 8,
                      background: active
                        ? `linear-gradient(180deg, ${b.color}33, #0b1222)`
                        : '#0b1222',
                      border: `2px solid ${active ? b.color : '#334155'}`,
                      color: '#f8fafc',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 4 }}>{b.icon}</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: active ? '#fef08a' : '#e2e8f0' }}>
                      {b.name}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <button
            className="pixel-btn pixel-btn-gold pixel-font"
            onClick={onStartGame}
            style={{
              padding: '14px 30px',
              fontSize: 13,
              letterSpacing: 1,
              width: '100%',
              maxWidth: 420,
            }}
          >
            ▶ CHƠI ĐƠN (1 vs 7 BOT)
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, width: '100%', maxWidth: 420 }}>
            <button
              className="pixel-btn pixel-btn-green"
              onClick={onOpenCreateRoom}
              style={{ padding: '11px 12px', fontSize: 13 }}
            >
              👑 TẠO PHÒNG (8–10 NGƯỜI)
            </button>
            <button
              className="pixel-btn pixel-btn-blue"
              onClick={onOpenJoinRoom}
              style={{ padding: '11px 12px', fontSize: 13 }}
            >
              🔗 VÀO PHÒNG BẰNG MÃ
            </button>
          </div>
        </div>

        <div style={{ marginTop: 14, fontSize: 12, color: '#94a3b8' }}>
          Phím tắt: <strong>D</strong> Đổi Shop · <strong>F</strong> Mua XP · <strong>E</strong> Bán
          tướng đang chọn · <strong>Space</strong> Đấu ngay
        </div>
      </div>
    </div>
  );
};

/* ================= AUGMENT MODAL (WITH HIDE/SHOW BOARD INSPECT TOGGLE!) ================= */
interface AugmentModalProps {
  choices: AugmentDef[];
  rerollsRemaining: number[];
  stageLabel: string;
  onPick: (augment: AugmentDef) => void;
  onRerollSlot: (slotIndex: number) => void;
}

export const AugmentModal: React.FC<AugmentModalProps> = ({
  choices,
  rerollsRemaining,
  stageLabel,
  onPick,
  onRerollSlot,
}) => {
  const [minimized, setMinimized] = useState(false);

  const tierStyles = {
    silver: { label: 'LÕI BẠC', border: '#cbd5e1', color: '#e2e8f0', bg: '#1e293b' },
    gold: { label: 'LÕI VÀNG', border: '#facc15', color: '#fde047', bg: '#2b2109' },
    prismatic: { label: 'LÕI KIM CƯƠNG', border: '#c084fc', color: '#e879f9', bg: '#26113b' },
  };

  if (minimized) {
    return (
      <div
        style={{
          position: 'fixed',
          top: 62,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 85,
        }}
      >
        <button
          className="pixel-btn pixel-btn-gold upgrade-glow"
          onClick={() => setMinimized(false)}
          style={{
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
          }}
        >
          <Sparkles size={16} /> MỞ LẠI CHỌN LÕI CÔNG NGHỆ ({stageLabel})
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.80)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 80,
        padding: 20,
      }}
    >
      <div
        className="pixel-font"
        style={{ fontSize: 17, color: '#facc15', marginBottom: 8, textShadow: '3px 3px 0 #000' }}
      >
        CHỌN LÕI CÔNG NGHỆ MÙA 19 ({stageLabel})
      </div>
      <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 18 }}>
        Mỗi lõi có 1 lượt đổi miễn phí — Có thể ẩn bảng để xem Tộc/Hệ trên bàn cờ trước khi chọn!
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(215px, 265px))',
          gap: 18,
          marginBottom: 18,
        }}
      >
        {choices.map((aug, idx) => {
          const ts = tierStyles[aug.tier];
          return (
            <div key={`${aug.id}_${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                onClick={() => onPick(aug)}
                className={aug.tier === 'prismatic' ? 'prismatic-card' : undefined}
                style={{
                  flex: 1,
                  background: `linear-gradient(180deg, ${ts.bg}, #0a0f1c)`,
                  border: `3px solid ${ts.border}`,
                  padding: '20px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  fontFamily: 'var(--font-ui)',
                  color: '#f8fafc',
                  transition: 'transform 0.12s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <span className="pixel-font" style={{ fontSize: 9, color: ts.color }}>
                    {ts.label}
                  </span>
                  {aug.tag && (
                    <span
                      style={{
                        fontSize: 10,
                        padding: '1px 6px',
                        background: 'rgba(56, 189, 248, 0.2)',
                        border: '1px solid #38bdf8',
                        color: '#7dd3fc',
                      }}
                    >
                      {aug.tag}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 32,
                    background: '#090d16',
                    border: `2px solid ${ts.border}`,
                    marginBottom: 12,
                  }}
                >
                  {aug.icon}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: ts.color, marginBottom: 8 }}>
                  {aug.name}
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.45 }}>
                  {aug.description}
                </div>
              </button>

              <button
                className="pixel-btn"
                disabled={(rerollsRemaining[idx] ?? 0) <= 0}
                onClick={() => onRerollSlot(idx)}
                style={{
                  padding: '7px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 12,
                }}
              >
                <RefreshCw size={13} />{' '}
                {(rerollsRemaining[idx] ?? 0) <= 0
                  ? 'Hết lượt đổi'
                  : `Đổi Lõi (${rerollsRemaining[idx]})`}
              </button>
            </div>
          );
        })}
      </div>

      <button
        className="pixel-btn pixel-btn-blue"
        onClick={() => setMinimized(true)}
        style={{
          padding: '9px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          fontSize: 13,
        }}
      >
        <Eye size={15} /> Ẩn Lõi để Xem Bàn Cờ & Tộc/Hệ
      </button>
    </div>
  );
};

/* ================= ITEM ANVIL / ARMORY MODAL (VÒNG CHỌN TRANG BỊ!) ================= */
export const ItemAnvilModal: React.FC<{
  choices: ItemId[];
  stageLabel: string;
  onPickItem: (itemId: ItemId) => void;
}> = ({ choices, stageLabel, onPickItem }) => {
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <div style={{ position: 'fixed', top: 62, left: '50%', transform: 'translateX(-50%)', zIndex: 85 }}>
        <button
          className="pixel-btn pixel-btn-blue upgrade-glow"
          onClick={() => setMinimized(false)}
          style={{ padding: '10px 20px', fontSize: 13 }}
        >
          ⚒️ MỞ LẠI GÓI CHỌN TRANG BỊ ({stageLabel})
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.78)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 80,
        padding: 20,
      }}
    >
      <div className="pixel-font" style={{ fontSize: 16, color: '#38bdf8', marginBottom: 8 }}>
        ⚒️ GÓI TRANG BỊ SÂN KHẤU ({stageLabel})
      </div>
      <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 18 }}>
        Chọn 1 trong 4 trang bị để tăng sức mạnh cho chủ lực của bạn!
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(170px, 210px))', gap: 14, marginBottom: 18 }}>
        {choices.map((itemId, idx) => {
          const item = ITEMS[itemId];
          return (
            <button
              key={`${itemId}_${idx}`}
              onClick={() => onPickItem(itemId)}
              style={{
                background: 'linear-gradient(180deg, #162036, #0a0f1c)',
                border: `2.5px solid ${item.color}`,
                padding: '18px 12px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                fontFamily: 'var(--font-ui)',
                color: '#f8fafc',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#090d16',
                  border: `2px solid ${item.color}`,
                  marginBottom: 10,
                }}
              >
                <ItemPixelIcon itemId={item.id} size={34} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#fef08a', marginBottom: 6 }}>
                {item.name}
              </div>
              <div style={{ fontSize: 11, color: '#38bdf8', marginBottom: 6 }}>
                {item.isComponent ? 'Trang bị thành phần' : 'Trang bị hoàn chỉnh'}
              </div>
              {item.passive && (
                <div style={{ fontSize: 11, color: '#cbd5e1', lineHeight: 1.35 }}>{item.passive}</div>
              )}
            </button>
          );
        })}
      </div>

      <button
        className="pixel-btn"
        onClick={() => setMinimized(true)}
        style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}
      >
        <Eye size={14} /> Ẩn để Xem Bàn Cờ & Kho Đồ
      </button>
    </div>
  );
};

/* ================= UNIT INSPECTOR FLOATING CARD ================= */
interface UnitInspectorProps {
  unit: OwnedUnit;
  canSell: boolean;
  isEnemy?: boolean;
  enemyLabel?: string;
  activeTraits?: ActiveTraitStatus[];
  onSell: (uid: string) => void;
  onClose: () => void;
}

export const UnitInspector: React.FC<UnitInspectorProps> = ({
  unit,
  canSell,
  isEnemy = false,
  enemyLabel,
  activeTraits = [],
  onSell,
  onClose,
}) => {
  const [hoveredTraitId, setHoveredTraitId] = useState<TraitId | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<ItemId | null>(null);

  const def = CHAMPIONS[unit.champId];
  if (!def) return null;

  const hpMult = unit.stars === 1 ? 1 : unit.stars === 2 ? 1.8 : 3.2;
  const adMult = unit.stars === 1 ? 1 : unit.stars === 2 ? 1.65 : 2.8;
  const sellVal = getSellValue(def.cost, unit.stars);
  const activeTraitMap = new Map(activeTraits.map((t) => [t.trait.id, t]));

  return (
    <div
      className="pixel-panel-gold"
      style={{
        position: 'absolute',
        right: 248,
        top: 62,
        width: 268,
        padding: 12,
        zIndex: 40,
      }}
    >
      {/* Wide HD Splash Art Header Banner */}
      <div
        style={{
          position: 'relative',
          height: 84,
          margin: '-12px -12px 10px -12px',
          overflow: 'hidden',
          borderBottom: `2px solid ${def.accentColor}`,
        }}
      >
        <img
          src={getChampionSplashSrc(def)}
          alt={def.name}
          onError={(e) => {
            const fb = getChampionFallbackSrc(def);
            if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '66% 24%',
            display: 'block',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(7,11,20,0.18) 0%, rgba(7,11,20,0.92) 100%)',
          }}
        />
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            background: 'rgba(7,11,20,0.75)',
            border: '1px solid #475569',
            borderRadius: 4,
            color: '#e2e8f0',
            cursor: 'pointer',
            padding: 3,
          }}
        >
          <X size={14} />
        </button>
        <div style={{ position: 'absolute', left: 10, right: 10, bottom: 7 }}>
          <div style={{ fontWeight: 700, fontSize: 16, color: '#fef08a' }}>
            {def.name}{' '}
            <span style={{ color: '#facc15' }}>{'★'.repeat(unit.stars)}</span>
          </div>
          <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>{def.title}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
        {def.traits.map((tid) => {
          const isHov = hoveredTraitId === tid;
          return (
            <span
              key={tid}
              onMouseEnter={() => {
                setHoveredItemId(null);
                setHoveredTraitId(tid);
              }}
              onMouseLeave={() => setHoveredTraitId((prev) => (prev === tid ? null : prev))}
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                padding: '2.5px 7px',
                borderRadius: 4,
                background: isHov ? 'rgba(56, 189, 248, 0.25)' : '#1e293b',
                border: `1.5px solid ${isHov ? '#facc15' : TRAITS[tid].color}`,
                color: isHov ? '#fef08a' : '#f1f5f9',
                cursor: 'help',
              }}
            >
              {TRAITS[tid].icon} {TRAITS[tid].name}
            </span>
          );
        })}
      </div>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 5,
          background: '#090d16',
          padding: 7,
          marginBottom: 8,
          fontSize: 11,
        }}
      >
        <div>❤️ {Math.round(def.maxHp * hpMult)}</div>
        <div>⚔️ {Math.round(def.ad * adMult)}</div>
        <div>🔮 {def.ap}%</div>
        <div>🛡️ {def.armor}</div>
        <div>💠 {def.mr}</div>
        <div>⚡ {def.attackSpeed.toFixed(2)}</div>
      </div>

      {/* Skill */}
      <div
        style={{
          background: '#0d1526',
          border: '1px solid #1e293b',
          padding: 8,
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#38bdf8', marginBottom: 3 }}>
          <span>{def.skillName}</span>
          <span>💧 {def.startMana}/{def.maxMana}</span>
        </div>
        <div style={{ fontSize: 11, color: '#cbd5e1', lineHeight: 1.4 }}>{def.skillDesc}</div>
        <div style={{ fontSize: 11, color: '#facc15', marginTop: 4 }}>
          Giá trị chiêu: {def.skillValues[0]} / {def.skillValues[1]} / {def.skillValues[2]}
        </div>
      </div>

      {/* Equipped Items — hover any item to inspect full stats, recipe & Mobalytics/OP.GG meta info! */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>
          Trang bị ({unit.items.length}/3) · <span style={{ color: '#7dd3fc' }}>Trỏ để xem công thức</span>:
        </div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {unit.items.length === 0 ? (
            <span style={{ fontSize: 11, color: '#64748b' }}>Chưa trang bị</span>
          ) : (
            unit.items.map((it, i) => {
              const isHov = hoveredItemId === it;
              return (
                <div
                  key={i}
                  onMouseEnter={() => {
                    setHoveredTraitId(null);
                    setHoveredItemId(it);
                  }}
                  onMouseLeave={() => setHoveredItemId((prev) => (prev === it ? null : prev))}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 6px',
                    borderRadius: 4,
                    background: isHov ? 'rgba(250, 204, 21, 0.2)' : '#162036',
                    border: `1.5px solid ${isHov ? '#facc15' : ITEMS[it].color}`,
                    color: isHov ? '#fef08a' : '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'help',
                  }}
                >
                  <ItemPixelIcon itemId={it} size={15} /> {ITEMS[it].shortName}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Trait Tooltip to the left of UnitInspector when hovering a Trait pill! */}
      {hoveredTraitId && TRAITS[hoveredTraitId] && (() => {
        const tr = TRAITS[hoveredTraitId];
        const status = activeTraitMap.get(hoveredTraitId);
        return (
          <div
            className="pixel-panel-gold"
            style={{
              position: 'absolute',
              right: 'calc(100% + 10px)',
              top: 40,
              width: 268,
              padding: 11,
              background: 'rgba(8, 12, 24, 0.98)',
              boxShadow: '0 12px 32px rgba(0,0,0,0.9)',
              pointerEvents: 'none',
              zIndex: 60,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 18 }}>{tr.icon}</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#facc15' }}>
                  {tr.name} {status ? `(${status.count})` : ''}
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  {tr.kind === 'origin' ? 'Ban Nhạc (Tộc)' : tr.kind === 'solo' ? 'Nghệ Sĩ Độc Nhất' : 'Hệ Chiến Đấu'}
                </div>
              </div>
            </div>
            <div style={{ fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.4, marginBottom: 8 }}>
              {tr.description}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {tr.breakpoints.map((bp) => {
                const active = Boolean(status && status.count >= bp.count);
                return (
                  <div
                    key={bp.count}
                    style={{
                      fontSize: 10.5,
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
          </div>
        );
      })()}

      {/* Floating Item Tooltip to the left of UnitInspector when hovering an Equipped Item! */}
      {hoveredItemId && ITEMS[hoveredItemId] && (() => {
        const itDef = ITEMS[hoveredItemId];
        const meta = getItemMetaInfo(hoveredItemId);
        const tierColor = meta?.tier === 'S' ? '#facc15' : meta?.tier === 'A' ? '#38bdf8' : '#94a3b8';
        return (
          <div
            className="pixel-panel-gold"
            style={{
              position: 'absolute',
              right: 'calc(100% + 10px)',
              bottom: 16,
              width: 278,
              padding: 11,
              background: 'rgba(8, 12, 24, 0.98)',
              boxShadow: '0 12px 32px rgba(0,0,0,0.9)',
              pointerEvents: 'none',
              zIndex: 60,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 6,
                  background: '#090d16',
                  border: `2px solid ${itDef.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ItemPixelIcon itemId={hoveredItemId} size={24} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#facc15' }}>{itDef.name}</div>
                <div style={{ fontSize: 10.5, color: '#38bdf8', fontWeight: 700 }}>
                  {formatItemStatsList(hoveredItemId).join(' · ') || 'Trang bị đặc biệt'}
                </div>
              </div>
            </div>
            {itDef.passive && (
              <div style={{ fontSize: 11, color: '#e2e8f0', lineHeight: 1.4, marginBottom: 6 }}>
                {itDef.passive}
              </div>
            )}
            {itDef.recipe && (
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
                <ItemPixelIcon itemId={itDef.recipe[0]} size={16} />
                <span>+</span>
                <ItemPixelIcon itemId={itDef.recipe[1]} size={16} />
                <span style={{ color: '#fef08a', fontWeight: 700 }}>
                  ({ITEMS[itDef.recipe[0]].shortName} + {ITEMS[itDef.recipe[1]].shortName})
                </span>
              </div>
            )}
            {meta && (
              <div
                style={{
                  padding: '5px 7px',
                  background: 'rgba(15, 23, 42, 0.85)',
                  borderLeft: `3px solid ${tierColor}`,
                  borderRadius: 4,
                  fontSize: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ color: tierColor, fontWeight: 800 }}>
                    📊 Meta Tier {meta.tier} · {meta.category}
                  </span>
                  <span style={{ color: '#4ade80', fontWeight: 700 }}>TB {meta.avgPlace}</span>
                </div>
                <div style={{ color: '#cbd5e1' }}>
                  <strong style={{ color: '#7dd3fc' }}>Hợp với:</strong> {meta.bestFor}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {isEnemy ? (
        <div
          style={{
            padding: '6px 10px',
            borderRadius: 6,
            background: 'rgba(127, 29, 29, 0.45)',
            border: '1.5px solid #ef4444',
            color: '#fca5a5',
            fontSize: 11.5,
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          ⚔️ TƯỚNG ĐỐI PHƯƠNG{enemyLabel ? ` · ${enemyLabel}` : ''}
        </div>
      ) : unit.lockedUntilStage ? (
        <div
          style={{
            padding: '6px 10px',
            borderRadius: 6,
            background: 'rgba(120, 53, 15, 0.45)',
            border: '1.5px solid #facc15',
            color: '#fde047',
            fontSize: 11.5,
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          🔒 Đang khóa bởi Lee Sin — Tự mở ở vòng {unit.lockedUntilStage}-{unit.lockedUntilRound}
        </div>
      ) : (
        <button
          className="pixel-btn pixel-btn-red"
          disabled={!canSell}
          onClick={() => onSell(unit.uid)}
          style={{
            width: '100%',
            padding: '7px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            fontSize: 12,
          }}
        >
          <Trash2 size={14} /> Bán Tướng (E) · +{sellVal}🪙
        </button>
      )}
    </div>
  );
};

/* ================= GUIDE / ENCYCLOPEDIA MODAL ================= */
export const GuideModal: React.FC<{
  unlockedIds?: Set<string>;
  onClose: () => void;
}> = ({ unlockedIds = new Set(), onClose }) => {
  const [tab, setTab] = useState<'recipes' | 'champions' | 'unlocks' | 'traits'>('recipes');
  const [costFilter, setCostFilter] = useState<number>(0);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 90,
        padding: 20,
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
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '2px solid #2a3958',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className="pixel-font" style={{ fontSize: 13, color: '#facc15' }}>
            SỔ TAY PIXEL TFT
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {(
              [
                { id: 'recipes', label: '⚒️ Ghép Đồ' },
                { id: 'champions', label: `♟️ ${PLAYABLE_CHAMPIONS.length} Tướng` },
                { id: 'unlocks', label: `🔒 Mở Khóa (${unlockedIds.size}/${UNLOCKABLE_CHAMPIONS.length})` },
                { id: 'traits', label: `🎵 ${TRAIT_LIST.length} Tộc/Hệ` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                className="pixel-btn"
                onClick={() => setTab(t.id)}
                style={{
                  padding: '5px 12px',
                  fontSize: 12,
                  borderColor: tab === t.id ? '#facc15' : '#475569',
                  color: tab === t.id ? '#fef08a' : '#cbd5e1',
                }}
              >
                {t.label}
              </button>
            ))}
            <button className="pixel-btn" onClick={onClose} style={{ padding: '5px 8px' }}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {tab === 'recipes' && (
            <div>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#cbd5e1' }}>
                Ghép 2 mảnh trang bị trên cùng 1 tướng để tạo ngay trang bị hoàn chỉnh!
              </p>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 11,
                  textAlign: 'center',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ padding: 6, border: '1px solid #334155', background: '#0b1222' }}>
                      Mảnh
                    </th>
                    {COMPONENT_IDS.map((cid) => (
                      <th
                        key={cid}
                        style={{ padding: 6, border: '1px solid #334155', background: '#0b1222', color: ITEMS[cid].color }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                          <ItemPixelIcon itemId={cid} size={20} />
                          <span>{ITEMS[cid].shortName}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPONENT_IDS.map((rId) => (
                    <tr key={rId}>
                      <td
                        style={{
                          padding: 6,
                          border: '1px solid #334155',
                          background: '#0b1222',
                          fontWeight: 700,
                          color: ITEMS[rId].color,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                          <ItemPixelIcon itemId={rId} size={18} />
                          <span>{ITEMS[rId].shortName}</span>
                        </div>
                      </td>
                      {COMPONENT_IDS.map((cId) => {
                        const resId = combineComponents(rId, cId);
                        const res = resId ? ITEMS[resId] : null;
                        return (
                          <td
                            key={cId}
                            title={res ? `${res.name}: ${res.passive || ''}` : ''}
                            style={{
                              padding: 6,
                              border: '1px solid #1e293b',
                              background: '#0f172a',
                            }}
                          >
                            {res && (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                                <ItemPixelIcon itemId={res.id} size={22} />
                                <div style={{ fontWeight: 700, color: '#e2e8f0', fontSize: 10 }}>
                                  {res.shortName}
                                </div>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'champions' && (
            <div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                {[0, 1, 2, 3, 4, 5, 7].map((c) => (
                  <button
                    key={c}
                    className="pixel-btn"
                    onClick={() => setCostFilter(c)}
                    style={{
                      padding: '4px 10px',
                      fontSize: 11,
                      borderColor: costFilter === c ? '#facc15' : '#334155',
                      color: costFilter === c ? '#fef08a' : '#cbd5e1',
                    }}
                  >
                    {c === 0 ? 'Tất cả (94)' : `${c} Vàng`}
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {PLAYABLE_CHAMPIONS.filter((c) => costFilter === 0 || c.cost === costFilter).map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      gap: 9,
                      padding: 7,
                      background: '#0d1526',
                      border: `1.5px solid ${c.accentColor}66`,
                    }}
                  >
                    <img
                      src={getChampionPortraitSrc(c)}
                      alt={c.name}
                      className="pixel-img"
                      style={{
                        width: 48,
                        height: 48,
                        objectFit: 'cover',
                        objectPosition: '72% 24%',
                        background: '#070b14',
                        border: `2px solid ${c.accentColor}`,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 12.5 }}>
                        <span>
                          {c.name} {c.locked ? (unlockedIds.has(c.id) ? '🔓' : '🔒') : ''}
                        </span>
                        <span style={{ color: '#facc15' }}>{c.cost}🪙</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 2 }}>
                        {c.traits.map((t) => `${TRAITS[t]?.icon || ''} ${TRAITS[t]?.name || t}`).join(' · ')} ·{' '}
                        <span style={{ color: '#38bdf8' }}>{c.role}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                        <strong style={{ color: '#fde047' }}>{c.skillName}:</strong> {c.skillDesc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'unlocks' && (
            <div>
              <p style={{ margin: '0 0 10px', fontSize: 12.5, color: '#cbd5e1' }}>
                Hoàn thành điều kiện bên dưới để <strong>mở khóa</strong> tướng vào bể cửa hàng (đảm bảo ra ngay 1 bản sao ở cửa hàng kế tiếp!). Akali K/DA và Akali True Damage loại trừ lẫn nhau.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {UNLOCKABLE_CHAMPIONS.map((c) => {
                  const isOpen = unlockedIds.has(c.id);
                  return (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        gap: 9,
                        padding: 8,
                        background: isOpen ? 'rgba(20, 83, 45, 0.35)' : '#0d1526',
                        border: `1.5px solid ${isOpen ? '#4ade80' : '#334155'}`,
                        alignItems: 'center',
                      }}
                    >
                      <img
                        src={getChampionPortraitSrc(c)}
                        alt={c.name}
                        className="pixel-img"
                        style={{
                          width: 44,
                          height: 44,
                          objectFit: 'cover',
                        objectPosition: '72% 24%',
                          background: '#070b14',
                          border: `2px solid ${isOpen ? '#4ade80' : c.accentColor}`,
                          opacity: isOpen ? 1 : 0.72,
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 12 }}>
                          <span style={{ color: isOpen ? '#4ade80' : '#f8fafc', display: 'flex', alignItems: 'center', gap: 4 }}>
                            {isOpen ? <Unlock size={12} /> : <Lock size={12} />} {c.name} ({c.cost}🪙)
                          </span>
                          <span style={{ fontSize: 10, color: isOpen ? '#86efac' : '#f59e0b' }}>
                            {isOpen ? 'ĐÃ MỞ KHÓA' : c.unlockMinLevel ? `Cấp ${c.unlockMinLevel}+` : 'Đang khóa'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>
                          {c.unlockReqText}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'traits' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {TRAIT_LIST.map((t) => (
                <div
                  key={t.id}
                  style={{
                    padding: 10,
                    background: '#0d1526',
                    border: `1.5px solid ${t.color}66`,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14, color: t.color, marginBottom: 4 }}>
                    {t.icon} {t.name}
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 6 }}>{t.description}</div>
                  {t.breakpoints.map((bp) => (
                    <div key={bp.count} style={{ fontSize: 11, color: '#fde047' }}>
                      ({bp.count}) {bp.summary}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ================= GAME OVER / VICTORY MODAL ================= */
interface GameOverModalProps {
  placement: number;
  stageLabel: string;
  wins: number;
  losses: number;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  placement,
  stageLabel,
  wins,
  losses,
  onRestart,
}) => {
  const isVictory = placement === 1;
  const isTop4 = placement <= 4;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.88)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
      }}
    >
      <div
        className="pixel-panel-gold"
        style={{
          width: 440,
          padding: 32,
          textAlign: 'center',
        }}
      >
        <div style={{ marginBottom: 12 }}>
          <Trophy size={48} color={isVictory ? '#facc15' : isTop4 ? '#38bdf8' : '#ef4444'} />
        </div>
        <div
          className="pixel-font"
          style={{
            fontSize: 22,
            color: isVictory ? '#facc15' : isTop4 ? '#38bdf8' : '#f87171',
            marginBottom: 8,
          }}
        >
          {isVictory ? 'CHIẾN THẮNG #1!' : `HẠNG #${placement}`}
        </div>
        <div style={{ fontSize: 14, color: '#cbd5e1', marginBottom: 20 }}>
          {isVictory
            ? 'Bạn đã thống trị Đấu Trường Chân Lý Pixel!'
            : isTop4
            ? 'Xuất sắc lọt Top 4 Lobby!'
            : 'Hãy thử xoay đội hình & ghép đồ mạnh hơn ở ván sau nhé!'}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
            marginBottom: 24,
            background: '#090d16',
            padding: 12,
            border: '1px solid #334155',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>VÒNG ĐẠT ĐƯỢC</div>
            <div className="pixel-font" style={{ fontSize: 13, color: '#facc15', marginTop: 4 }}>
              {stageLabel}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>THẮNG</div>
            <div className="pixel-font" style={{ fontSize: 13, color: '#4ade80', marginTop: 4 }}>
              {wins}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>THUA</div>
            <div className="pixel-font" style={{ fontSize: 13, color: '#f87171', marginTop: 4 }}>
              {losses}
            </div>
          </div>
        </div>

        <button
          className="pixel-btn pixel-btn-gold pixel-font"
          onClick={onRestart}
          style={{ padding: '13px 26px', fontSize: 12 }}
        >
          ↻ CHƠI VÁN MỚI
        </button>
      </div>
    </div>
  );
};

/* ================= IN-GAME COSMETICS MODAL (SÀN ĐẤU / LINH THÚ / CHƯỞNG LỰC) ================= */
export const CosmeticsModal: React.FC<{
  selectedTactician: TacticianId;
  onSelectTactician: (id: TacticianId) => void;
  selectedArena: ArenaId;
  onSelectArena: (id: ArenaId) => void;
  selectedBoom: BoomId;
  onSelectBoom: (id: BoomId) => void;
  onTestBoom: (id: BoomId) => void;
  onClose: () => void;
}> = ({
  selectedTactician,
  onSelectTactician,
  selectedArena,
  onSelectArena,
  selectedBoom,
  onSelectBoom,
  onTestBoom,
  onClose,
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 92,
      }}
    >
      <div
        className="pixel-panel-gold"
        style={{
          width: 720,
          maxWidth: '94%',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '2px solid #334155',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 800, color: '#facc15' }}>
            🎨 NGOẠI TRANG TFT — SÀN ĐẤU · LINH THÚ · CHƯỞNG LỰC
          </span>
          <button className="pixel-btn" onClick={onClose} style={{ padding: '4px 8px' }}>
            <X size={15} />
          </button>
        </div>

        <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 1. Arena Skins */}
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#38bdf8', marginBottom: 8 }}>
              🏟️ CHỌN SÀN ĐẤU (Áp dụng ngay lập tức)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {ARENA_LIST.map((ar) => {
                const active = selectedArena === ar.id;
                return (
                  <button
                    key={ar.id}
                    onClick={() => onSelectArena(ar.id)}
                    style={{
                      padding: 5,
                      borderRadius: 8,
                      background: active ? 'rgba(250, 204, 21, 0.16)' : '#0b1222',
                      border: `2px solid ${active ? ar.accentColor : '#334155'}`,
                      color: '#f8fafc',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={ar.imageUrl}
                      alt={ar.name}
                      style={{
                        width: '100%',
                        height: 68,
                        objectFit: 'cover',
                        borderRadius: 5,
                        display: 'block',
                        marginBottom: 6,
                      }}
                    />
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: active ? '#fef08a' : '#f1f5f9' }}>
                      {ar.name}
                    </div>
                    <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>{ar.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Booms (Chưởng Lực) */}
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#f472b6', marginBottom: 8 }}>
              💥 CHỌN CHƯỞNG LỰC (Bắn vào Linh Thú địch khi thắng vòng)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
              {BOOM_LIST.map((b) => {
                const active = selectedBoom === b.id;
                return (
                  <div
                    key={b.id}
                    onClick={() => onSelectBoom(b.id)}
                    style={{
                      padding: '10px 7px',
                      borderRadius: 8,
                      background: active
                        ? `linear-gradient(180deg, ${b.color}33, #0b1222)`
                        : '#0b1222',
                      border: `2px solid ${active ? b.color : '#334155'}`,
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 6,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 26, marginBottom: 4 }}>{b.icon}</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: active ? '#fef08a' : '#f1f5f9' }}>
                        {b.name}
                      </div>
                      <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 3, lineHeight: 1.3 }}>
                        {b.description}
                      </div>
                    </div>
                    <button
                      className="pixel-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectBoom(b.id);
                        onTestBoom(b.id);
                        onClose();
                      }}
                      style={{
                        padding: '4px 6px',
                        fontSize: 10,
                        borderRadius: 4,
                        borderColor: b.color,
                        color: '#fef08a',
                      }}
                    >
                      ⚡ Bắn thử
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Tacticians (9 Chibi Little Legends!) */}
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#4ade80', marginBottom: 8 }}>
              🐾 CHỌN LINH THÚ CHIBI ({TACTICIAN_LIST.length})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {TACTICIAN_LIST.map((t) => {
                const active = selectedTactician === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onSelectTactician(t.id)}
                    style={{
                      padding: '8px 7px',
                      borderRadius: 8,
                      background: active ? 'rgba(250, 204, 21, 0.16)' : '#0b1222',
                      border: `2px solid ${active ? t.accentColor : '#334155'}`,
                      color: '#f8fafc',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={getTacticianPortraitSrc(t.id)}
                      alt={t.name}
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: '50%',
                        objectFit: 'contain',
                        background: 'radial-gradient(circle, rgba(30,41,59,0.9), rgba(7,11,22,0.95))',
                        border: `2px solid ${t.accentColor}`,
                        padding: 2,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: active ? '#fef08a' : '#e2e8f0' }}>
                        {t.name}
                      </div>
                      <div style={{ fontSize: 9.5, color: '#94a3b8' }}>{t.finisherName}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= SURRENDER / EXIT MATCH MODAL ================= */
export const SurrenderModal: React.FC<{
  stageLabel: string;
  isOnline: boolean;
  onSurrender: () => void;
  onExitToTitle: () => void;
  onClose: () => void;
}> = ({ stageLabel, isOnline, onSurrender, onExitToTitle, onClose }) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 96,
      }}
    >
      <div
        className="pixel-panel-gold"
        style={{
          width: 410,
          maxWidth: '92%',
          padding: '22px 24px',
          borderRadius: 10,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 6 }}>🏳️</div>
        <div style={{ fontSize: 17, fontWeight: 800, color: '#facc15', marginBottom: 8 }}>
          ĐẦU HÀNG HOẶC THOÁT TRẬN?
        </div>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: '#cbd5e1', lineHeight: 1.45 }}>
          Bạn đang ở vòng <strong>{stageLabel}</strong>
          {isOnline ? ' (Chế độ Online)' : ''}. Bạn muốn đầu hàng xem bảng tổng kết hay thoát thẳng về Sảnh Chính?
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            className="pixel-btn pixel-btn-red"
            onClick={onSurrender}
            style={{ padding: '10px 14px', fontSize: 13, borderRadius: 6 }}
          >
            🏳️ Đầu Hàng (Kết thúc trận & Xem Hạng)
          </button>
          <button
            className="pixel-btn pixel-btn-gold"
            onClick={onExitToTitle}
            style={{ padding: '10px 14px', fontSize: 13, borderRadius: 6 }}
          >
            🏠 Thoát về Sảnh Chính (Chọn lại Sàn / Chế độ)
          </button>
          <button
            className="pixel-btn"
            onClick={onClose}
            style={{ padding: '9px 14px', fontSize: 12.5, borderRadius: 6 }}
          >
            ↩ Tiếp tục chiến đấu
          </button>
        </div>
      </div>
    </div>
  );
};
