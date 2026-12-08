import React, { useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Crown,
  FastForward,
  Flag,
  Palette,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHAMPIONS } from '../data/champions';
import { getChampionPortraitSrc } from '../engine/portraitGenerator';
import { EncounterDef, RoundPhase, StageInfo } from '../types/game';

interface TopHudProps {
  stageInfo: StageInfo;
  phase: RoundPhase;
  timer: number;
  maxTimer: number;
  playerHp: number;
  opponentName: string;
  activeEncounter?: EncounterDef | null;
  plannedCount?: number;
  unlockedCount?: number;
  totalUnlockables?: number;
  gameSpeed: 1 | 2;
  muted: boolean;
  isOnline?: boolean;
  roomCode?: string;
  isReady?: boolean;
  prepPaused?: boolean;
  onTogglePause?: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onStartCombatNow: () => void;
  onOpenPlanner: () => void;
  onOpenHighTier: () => void;
  onOpenGuide: () => void;
  onOpenCosmetics?: () => void;
  onOpenSurrender?: () => void;
}

interface RoadmapNode {
  roundNum: number;
  icon: string;
  tooltip: string;
  accent: string;
}

function getStageRoadmap(stage: number, isScuttleParty: boolean): RoadmapNode[] {
  if (stage === 1) {
    return [
      { roundNum: 2, icon: isScuttleParty ? '🦀' : '👾', tooltip: '1-2: Quái Vòng 1', accent: '#38bdf8' },
      { roundNum: 3, icon: isScuttleParty ? '🦀' : '👾', tooltip: '1-3: Quái Vòng 1', accent: '#38bdf8' },
      { roundNum: 4, icon: isScuttleParty ? '🦀' : '👾', tooltip: '1-4: Quái Vòng 1', accent: '#38bdf8' },
    ];
  }
  const nodes: RoadmapNode[] = [];
  for (let r = 1; r <= 7; r++) {
    const isAug = (stage === 2 && r === 1) || (stage === 3 && r === 2) || (stage === 4 && r === 2);
    if (r === 4) {
      nodes.push({ roundNum: r, icon: '🎠', tooltip: `${stage}-4: Vòng Đi Chợ (Carousel)`, accent: '#facc15' });
    } else if (r === 7) {
      const bossName =
        stage === 2
          ? 'Người Đá Krug'
          : stage === 3
          ? 'Sói Hắc Ám'
          : stage === 4
          ? 'Chim Biến Dị'
          : 'Quái Sử Thi';
      nodes.push({
        roundNum: r,
        icon: isScuttleParty ? '🦀' : stage >= 5 ? '🐉' : '👾',
        tooltip: `${stage}-7: ${isScuttleParty ? 'Tiệc Cua Kỳ Cục' : bossName}`,
        accent: '#a855f7',
      });
    } else if (isAug) {
      nodes.push({
        roundNum: r,
        icon: '✨',
        tooltip: `${stage}-${r}: Chọn Lõi Năng Lượng + Đấu PvP`,
        accent: '#e879f9',
      });
    } else {
      nodes.push({ roundNum: r, icon: '⚔️', tooltip: `${stage}-${r}: Đấu Người Chơi (PvP)`, accent: '#94a3b8' });
    }
  }
  return nodes;
}

export const TopHud: React.FC<TopHudProps> = ({
  stageInfo,
  phase,
  timer,
  maxTimer,
  playerHp,
  opponentName,
  activeEncounter,
  plannedCount = 0,
  unlockedCount = 0,
  totalUnlockables = 36,
  gameSpeed,
  muted,
  isOnline,
  roomCode,
  isReady,
  prepPaused,
  onTogglePause,
  onToggleSpeed,
  onToggleMute,
  onStartCombatNow,
  onOpenPlanner,
  onOpenHighTier,
  onOpenGuide,
  onOpenCosmetics,
  onOpenSurrender,
}) => {
  const [hoverEncounter, setHoverEncounter] = useState(false);
  const pct = Math.max(0, Math.min(100, (timer / Math.max(1, maxTimer)) * 100));
  const phaseLabel =
    phase === 'prep'
      ? 'CHUẨN BỊ'
      : phase === 'combat'
      ? 'GIAO TRANH'
      : phase === 'carousel'
      ? '🎠 ĐI CHỢ'
      : phase === 'augment'
      ? 'LÕI NĂNG LƯỢNG'
      : phase === 'anvil'
      ? 'ĐE TRANG BỊ'
      : 'TỔNG KẾT';

  const phaseColor =
    phase === 'prep' ? '#38bdf8' : phase === 'combat' ? '#f97316' : '#facc15';

  const roadmap = getStageRoadmap(stageInfo.stage, activeEncounter?.id === 'scuttle_party');

  return (
    <header
      className="pixel-panel"
      style={{
        height: 54,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 12px',
        gap: 10,
        zIndex: 82,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      {/* ZONE 2 LEFT: Encounter Icon (hover for match rule) + Room + Player HP */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div
          className="pixel-font"
          style={{
            fontSize: 11,
            color: '#facc15',
            textShadow: '2px 2px 0 #78350f',
            whiteSpace: 'nowrap',
          }}
        >
          PIXEL TFT
        </div>

        {activeEncounter && (
          <div
            onMouseEnter={() => setHoverEncounter(true)}
            onMouseLeave={() => setHoverEncounter(false)}
            style={{
              position: 'relative',
              padding: '4px 9px',
              background: 'rgba(15, 23, 42, 0.94)',
              border: `1.5px solid ${activeEncounter.accentColor}`,
              borderRadius: 6,
              color: '#f8fafc',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'help',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <span>{activeEncounter.icon}</span>
            <span>{activeEncounter.name}</span>

            {hoverEncounter && (
              <div
                className="pixel-panel-gold"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 10px)',
                  left: 0,
                  width: 315,
                  padding: 12,
                  zIndex: 100,
                  pointerEvents: 'none',
                  whiteSpace: 'normal',
                  background: 'rgba(9, 14, 28, 0.98)',
                  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.92)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  {activeEncounter.champId && CHAMPIONS[activeEncounter.champId] ? (
                    <img
                      src={getChampionPortraitSrc(CHAMPIONS[activeEncounter.champId])}
                      alt={activeEncounter.championName}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        objectPosition: '70% 24%',
                        border: `2px solid ${activeEncounter.accentColor}`,
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: 'rgba(30, 41, 59, 0.9)',
                        border: `2px solid ${activeEncounter.accentColor}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 22,
                        flexShrink: 0,
                      }}
                    >
                      {activeEncounter.icon}
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, letterSpacing: 0.6 }}>
                      KỲ NGỘ KHAI CUỘC MÙA 19
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: activeEncounter.accentColor }}>
                      {activeEncounter.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 600 }}>
                      Nghệ sĩ: {activeEncounter.championName}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: '#f8fafc', lineHeight: 1.45 }}>
                  {activeEncounter.description}
                </div>
              </div>
            )}
          </div>
        )}

        {isOnline && roomCode && (
          <div
            style={{
              padding: '3px 7px',
              background: 'rgba(56, 189, 248, 0.16)',
              border: '1.5px solid #38bdf8',
              color: '#7dd3fc',
              fontSize: 10.5,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            🌐 {roomCode}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '3px 8px',
            background: '#0b1222',
            border: `1.5px solid ${playerHp <= 25 ? '#ef4444' : '#22c55e'}`,
            borderRadius: 5,
            fontSize: 12,
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          <span>❤️</span>
          <span style={{ color: playerHp <= 25 ? '#f87171' : '#4ade80' }}>{playerHp}</span>
        </div>
      </div>

      {/* ZONE 2 CENTER: Authentic TFT Stage/Round Roadmap + Countdown Clock */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flex: 1,
          maxWidth: 620,
          justifyContent: 'center',
        }}
      >
        {/* Stage-Round Badge */}
        <div
          style={{
            padding: '4px 10px',
            background: 'linear-gradient(180deg, #1e293b, #0f172a)',
            border: '2px solid #c89b3c',
            borderRadius: 6,
            textAlign: 'center',
            minWidth: 56,
          }}
        >
          <div className="pixel-font" style={{ fontSize: 11, color: '#facc15' }}>
            {stageInfo.stage}-{stageInfo.round}
          </div>
        </div>

        {/* Stage Round Icons Timeline + Countdown Bar */}
        <div style={{ flex: 1, minWidth: 220 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 6,
              marginBottom: 4,
            }}
          >
            {/* Round Roadmap Icons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              {roadmap.map((node) => {
                const isCurrent = node.roundNum === stageInfo.round;
                const isPast = node.roundNum < stageInfo.round;
                return (
                  <div
                    key={node.roundNum}
                    title={node.tooltip}
                    style={{
                      width: isCurrent ? 22 : 18,
                      height: 18,
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: isCurrent ? 11.5 : 10,
                      background: isCurrent
                        ? 'rgba(250, 204, 21, 0.25)'
                        : isPast
                        ? 'rgba(15, 23, 42, 0.45)'
                        : 'rgba(15, 23, 42, 0.9)',
                      border: `1.5px solid ${
                        isCurrent ? '#facc15' : isPast ? '#1e293b' : `${node.accent}66`
                      }`,
                      opacity: isPast ? 0.42 : 1,
                      boxShadow: isCurrent ? '0 0 8px rgba(250, 204, 21, 0.55)' : 'none',
                      cursor: 'help',
                    }}
                  >
                    {node.icon}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: phaseColor,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {phaseLabel} ·{' '}
              {stageInfo.isPvE
                ? activeEncounter?.id === 'scuttle_party'
                  ? '🦀 Tiệc Cua'
                  : stageInfo.pveName
                : opponentName}
            </div>

            <span className="pixel-font" style={{ fontSize: 10, color: '#f8fafc', flexShrink: 0 }}>
              {Math.ceil(timer)}s
            </span>
          </div>

          <div
            style={{
              height: 7,
              background: '#090d16',
              border: '1px solid #334155',
              borderRadius: 3,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: phaseColor,
                transition: 'width 0.15s linear',
              }}
            />
          </div>
        </div>

        {phase === 'prep' && !isOnline && onTogglePause && (
          <button
            className="pixel-btn"
            onClick={onTogglePause}
            title={prepPaused ? 'Tiếp tục đếm ngược' : 'Tạm dừng đồng hồ chuẩn bị'}
            style={{
              padding: '5px 8px',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 11,
              whiteSpace: 'nowrap',
              borderColor: prepPaused ? '#facc15' : '#475569',
              color: prepPaused ? '#fde047' : '#e2e8f0',
            }}
          >
            {prepPaused ? <Play size={12} /> : <Pause size={12} />}
            {prepPaused ? 'Tiếp' : 'Dừng'}
          </button>
        )}

        {phase === 'prep' && (
          <button
            className={`pixel-btn ${isOnline && isReady ? 'pixel-btn-gold' : 'pixel-btn-green'}`}
            onClick={onStartCombatNow}
            style={{
              padding: '5px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11.5,
              whiteSpace: 'nowrap',
            }}
          >
            <Play size={13} /> {isOnline ? (isReady ? '✓ SẴN SÀNG' : 'SẴN SÀNG') : 'ĐẤU NGAY'}
          </button>
        )}
      </div>

      {/* ZONE 6 RIGHT: Team Planner, High-Tier Quick View, Speed, Cosmetics, Guide, Audio, Surrender */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <button
          className="pixel-btn"
          onClick={onOpenPlanner}
          title="Bộ Lập Kế Hoạch Đội Hình — Tự động đánh dấu tướng trong Shop!"
          style={{
            padding: '5px 8px',
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            borderColor: plannedCount > 0 ? '#2dd4bf' : '#475569',
            color: plannedCount > 0 ? '#5eead4' : '#e2e8f0',
            whiteSpace: 'nowrap',
          }}
        >
          <ClipboardList size={13} />
          <span>Kế Hoạch{plannedCount > 0 ? ` (${plannedCount})` : ''}</span>
        </button>

        <button
          className="pixel-btn"
          onClick={onOpenHighTier}
          title="Xem nhanh Tướng 5-7 Vàng Độc Nhất & Tiến độ Mở Khóa"
          style={{
            padding: '5px 8px',
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            borderColor: '#facc15',
            color: '#fde047',
            whiteSpace: 'nowrap',
          }}
        >
          <Crown size={13} />
          <span>{unlockedCount}/{totalUnlockables}</span>
        </button>

        <button
          className="pixel-btn"
          onClick={onToggleSpeed}
          title="Chuyển tốc độ giao tranh 1x / 2x"
          style={{
            padding: '5px 7px',
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            borderColor: gameSpeed === 2 ? '#facc15' : '#475569',
            color: gameSpeed === 2 ? '#fde047' : '#e2e8f0',
          }}
        >
          <FastForward size={13} /> {gameSpeed}x
        </button>

        {onOpenCosmetics && (
          <button
            className="pixel-btn"
            onClick={onOpenCosmetics}
            title="Chọn Sàn Đấu, Linh Thú & Chưởng Lực"
            style={{
              padding: '5px 7px',
              display: 'flex',
              alignItems: 'center',
              borderColor: '#e879f9',
              color: '#f5d0fe',
            }}
          >
            <Palette size={14} />
          </button>
        )}

        <button
          className="pixel-btn"
          onClick={onOpenGuide}
          title="Sổ Tay Công Thức Ghép Đồ & Tộc Hệ"
          style={{
            padding: '5px 7px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <BookOpen size={14} />
        </button>

        <button
          className="pixel-btn"
          onClick={onToggleMute}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          style={{ padding: '5px 7px', display: 'flex', alignItems: 'center' }}
        >
          {muted ? <VolumeX size={14} color="#f87171" /> : <Volume2 size={14} color="#4ade80" />}
        </button>

        {onOpenSurrender && (
          <button
            className="pixel-btn pixel-btn-red"
            onClick={onOpenSurrender}
            title="Đầu hàng hoặc thoát về Sảnh chính"
            style={{
              padding: '5px 7px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Flag size={13} />
          </button>
        )}
      </div>
    </header>
  );
};
