import React, { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { CHAMPIONS } from '../data/champions';
import { getChampionPortraitSrc } from '../engine/portraitGenerator';
import { BotPlayer, DamageRecord, RoundPhase } from '../types/game';
import { LobbyParticipant } from '../types/multiplayer';

interface RightSidebarProps {
  phase: RoundPhase;
  damageRecords: DamageRecord[];
  bots: BotPlayer[];
  playerHp: number;
  playerLevel: number;
  playerStreak: number;
  currentOpponentId: string | null;
  onlineParticipants?: LobbyParticipant[] | null;
  myParticipantId?: string;
  onScoutParticipant?: (p: LobbyParticipant) => void;
  onScoutBot?: (bot: BotPlayer) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  phase,
  damageRecords,
  bots,
  playerHp,
  playerLevel,
  playerStreak,
  currentOpponentId,
  onlineParticipants,
  myParticipantId,
  onScoutParticipant,
  onScoutBot,
}) => {
  const [mainTab, setMainTab] = useState<'damage' | 'lobby'>('lobby');
  const [dmgMode, setDmgMode] = useState<'dealt' | 'taken' | 'healed'>('dealt');

  // Authentic TFT behavior: auto-open Damage Tracker during combat, return to 8-player Scoreboard in prep!
  useEffect(() => {
    if (phase === 'combat') {
      setMainTab('damage');
    } else if (phase === 'prep') {
      setMainTab('lobby');
    }
  }, [phase]);

  const playerRecords = damageRecords.filter((r) => r.team === 'player');
  const sortedDmg = [...playerRecords].sort((a, b) => {
    const va =
      dmgMode === 'dealt'
        ? a.physical + a.magic + a.trueDmg
        : dmgMode === 'taken'
        ? a.taken
        : a.healed;
    const vb =
      dmgMode === 'dealt'
        ? b.physical + b.magic + b.trueDmg
        : dmgMode === 'taken'
        ? b.taken
        : b.healed;
    return vb - va;
  });

  const maxVal = Math.max(
    1,
    ...sortedDmg.map((r) =>
      dmgMode === 'dealt'
        ? r.physical + r.magic + r.trueDmg
        : dmgMode === 'taken'
        ? r.taken
        : r.healed
    )
  );

  // Build 8-10 player lobby standings (Online Multiplayer or Solo vs Bots) with Streaks & Scout!
  const standings =
    onlineParticipants && onlineParticipants.length > 0
      ? [...onlineParticipants]
          .map((p) => ({
            id: p.id,
            name: p.id === myParticipantId ? `${p.name} (Bạn)` : p.name,
            avatarEmoji: p.avatarEmoji,
            color: p.color,
            hp: p.hp,
            level: p.level,
            streak: p.id === myParticipantId ? playerStreak : 0,
            eliminated: p.eliminated,
            isPlayer: p.id === myParticipantId,
            rawParticipant: p as LobbyParticipant | null,
            rawBot: null as BotPlayer | null,
          }))
          .sort((a, b) => b.hp - a.hp)
      : [
          {
            id: 'player',
            name: 'Bạn',
            avatarEmoji: '🐧',
            color: '#facc15',
            hp: playerHp,
            level: playerLevel,
            streak: playerStreak,
            eliminated: playerHp <= 0,
            isPlayer: true,
            rawParticipant: null as LobbyParticipant | null,
            rawBot: null as BotPlayer | null,
          },
          ...bots.map((b) => ({
            id: b.id,
            name: b.name,
            avatarEmoji: b.avatarEmoji,
            color: b.color,
            hp: b.hp,
            level: b.level,
            streak: b.streak,
            eliminated: b.eliminated,
            isPlayer: false,
            rawParticipant: null as LobbyParticipant | null,
            rawBot: b as BotPlayer | null,
          })),
        ].sort((a, b) => b.hp - a.hp);

  return (
    <aside
      style={{
        width: 238,
        display: 'flex',
        flexDirection: 'column',
        padding: '8px 8px 8px 4px',
        gap: 6,
        zIndex: 15,
      }}
    >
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
        {/* Top Tab Switcher */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '2px solid #1e293b' }}>
          <button
            onClick={() => setMainTab('lobby')}
            style={{
              padding: '8px 5px',
              background: mainTab === 'lobby' ? '#1e293b' : 'transparent',
              border: 'none',
              borderBottom: mainTab === 'lobby' ? '2px solid #38bdf8' : 'none',
              color: mainTab === 'lobby' ? '#38bdf8' : '#94a3b8',
              fontFamily: 'var(--font-ui)',
              fontWeight: 700,
              fontSize: 10.5,
              cursor: 'pointer',
            }}
          >
            🏆 XẾP HẠNG ({standings.length})
          </button>
          <button
            onClick={() => setMainTab('damage')}
            style={{
              padding: '8px 5px',
              background: mainTab === 'damage' ? '#1e293b' : 'transparent',
              border: 'none',
              borderBottom: mainTab === 'damage' ? '2px solid #facc15' : 'none',
              color: mainTab === 'damage' ? '#facc15' : '#94a3b8',
              fontFamily: 'var(--font-ui)',
              fontWeight: 700,
              fontSize: 10.5,
              cursor: 'pointer',
            }}
          >
            📊 SÁT THƯƠNG
          </button>
        </div>

        {mainTab === 'damage' ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            {/* Sub-tabs: Dealt / Taken / Healed */}
            <div style={{ display: 'flex', gap: 4, padding: 6, borderBottom: '1px solid #1e293b' }}>
              {(
                [
                  { id: 'dealt', label: '⚔️ Gây ra' },
                  { id: 'taken', label: '🛡️ Chịu ST' },
                  { id: 'healed', label: '💚 Hồi/Khiên' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setDmgMode(m.id)}
                  style={{
                    flex: 1,
                    padding: '4px 3px',
                    fontSize: 9.5,
                    fontWeight: 700,
                    background: dmgMode === m.id ? '#0f172a' : 'transparent',
                    border: `1px solid ${dmgMode === m.id ? '#c89b3c' : '#334155'}`,
                    color: dmgMode === m.id ? '#fef08a' : '#94a3b8',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {dmgMode === 'dealt' && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-around',
                  fontSize: 10,
                  padding: '4px 6px',
                  color: '#94a3b8',
                  background: '#0b1120',
                }}
              >
                <span>
                  <span style={{ color: '#fb923c' }}>■</span> Vật lý
                </span>
                <span>
                  <span style={{ color: '#38bdf8' }}>■</span> Phép
                </span>
                <span>
                  <span style={{ color: '#f8fafc' }}>■</span> Chuẩn
                </span>
              </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', padding: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sortedDmg.length === 0 ? (
                <div style={{ color: '#64748b', fontSize: 12, textAlign: 'center', padding: 14 }}>
                  Bảng thống kê tự động cập nhật ngay khi giao tranh bắt đầu!
                </div>
              ) : (
                sortedDmg.map((rec) => {
                  const def = CHAMPIONS[rec.champId];
                  const total =
                    dmgMode === 'dealt'
                      ? rec.physical + rec.magic + rec.trueDmg
                      : dmgMode === 'taken'
                      ? rec.taken
                      : rec.healed;

                  return (
                    <div
                      key={rec.uid}
                      style={{
                        background: '#0d1526',
                        border: '1px solid #1e293b',
                        padding: 5,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {def ? (
                        <img
                          src={getChampionPortraitSrc(def)}
                          alt={rec.name}
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: '72% 24%',
                            background: '#070b14',
                            border: `1.5px solid ${
                              rec.stars === 3 ? '#facc15' : rec.stars === 2 ? '#cbd5e1' : '#92400e'
                            }`,
                          }}
                        />
                      ) : (
                        <div style={{ width: 28, height: 28, background: '#1e293b' }} />
                      )}

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 11,
                            fontWeight: 700,
                            marginBottom: 3,
                          }}
                        >
                          <span style={{ color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {rec.name}{' '}
                            <span style={{ color: '#facc15', fontSize: 10 }}>
                              {'★'.repeat(rec.stars)}
                            </span>
                          </span>
                          <span style={{ color: '#fef08a' }}>{total.toLocaleString()}</span>
                        </div>

                        <div
                          style={{
                            height: 7,
                            background: '#070b14',
                            display: 'flex',
                            overflow: 'hidden',
                          }}
                        >
                          {dmgMode === 'dealt' ? (
                            <>
                              <div style={{ width: `${(rec.physical / maxVal) * 100}%`, background: '#fb923c' }} />
                              <div style={{ width: `${(rec.magic / maxVal) * 100}%`, background: '#38bdf8' }} />
                              <div style={{ width: `${(rec.trueDmg / maxVal) * 100}%`, background: '#f8fafc' }} />
                            </>
                          ) : dmgMode === 'taken' ? (
                            <div style={{ width: `${(rec.taken / maxVal) * 100}%`, background: '#a78bfa' }} />
                          ) : (
                            <div style={{ width: `${(rec.healed / maxVal) * 100}%`, background: '#4ade80' }} />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* 8-Player Scoreboard with HP, Streak Icons & 1-Click Scout! */
          <div style={{ flex: 1, overflowY: 'auto', padding: 6, display: 'flex', flexDirection: 'column', gap: 5 }}>
            {standings.map((p, idx) => {
              const isOpponent = p.id === currentOpponentId;
              const canScout =
                !p.isPlayer &&
                !p.eliminated &&
                ((p.rawParticipant && onScoutParticipant) || (p.rawBot && onScoutBot));

              return (
                <div
                  key={p.id}
                  onClick={() => {
                    if (!canScout) return;
                    if (p.rawParticipant && onScoutParticipant) onScoutParticipant(p.rawParticipant);
                    else if (p.rawBot && onScoutBot) onScoutBot(p.rawBot);
                  }}
                  title={canScout ? `Bấm để do thám đội hình & tướng đã mua của ${p.name}` : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 7px',
                    background: p.isPlayer
                      ? 'rgba(250, 204, 21, 0.14)'
                      : isOpponent
                      ? 'rgba(239, 68, 68, 0.16)'
                      : '#0d1526',
                    border: `1.5px solid ${
                      p.isPlayer ? '#facc15' : isOpponent ? '#ef4444' : '#1e293b'
                    }`,
                    borderRadius: 5,
                    opacity: p.eliminated ? 0.45 : 1,
                    cursor: canScout ? 'pointer' : 'default',
                  }}
                >
                  <div
                    className="pixel-font"
                    style={{ fontSize: 9, color: idx < 4 ? '#facc15' : '#64748b', width: 15, flexShrink: 0 }}
                  >
                    #{idx + 1}
                  </div>
                  <div style={{ fontSize: 15, flexShrink: 0 }}>{p.avatarEmoji}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: p.isPlayer ? '#fef08a' : '#f1f5f9',
                      }}
                    >
                      <span
                        style={{
                          textDecoration: p.eliminated ? 'line-through' : 'none',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {p.name}
                      </span>
                      {!p.eliminated && p.streak >= 2 && (
                        <span
                          title={`Chuỗi thắng ${p.streak} trận`}
                          style={{ fontSize: 9.5, color: '#fb923c', flexShrink: 0 }}
                        >
                          🔥{p.streak}
                        </span>
                      )}
                      {!p.eliminated && p.streak <= -2 && (
                        <span
                          title={`Chuỗi thua ${Math.abs(p.streak)} trận`}
                          style={{ fontSize: 9.5, color: '#38bdf8', flexShrink: 0 }}
                        >
                          💧{Math.abs(p.streak)}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                      <div style={{ flex: 1, height: 5, background: '#070b14', overflow: 'hidden', borderRadius: 2 }}>
                        <div
                          style={{
                            width: `${Math.max(0, Math.min(100, p.hp))}%`,
                            height: '100%',
                            background: p.hp > 50 ? '#22c55e' : p.hp > 25 ? '#f59e0b' : '#ef4444',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 9.5, color: '#94a3b8' }}>Lv.{p.level}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    {canScout && (
                      <button
                        title={`Do thám nhà ${p.name}`}
                        onClick={() => {
                          if (p.rawParticipant && onScoutParticipant) onScoutParticipant(p.rawParticipant);
                          else if (p.rawBot && onScoutBot) onScoutBot(p.rawBot);
                        }}
                        style={{
                          background: '#162036',
                          border: '1px solid #38bdf8',
                          borderRadius: 4,
                          color: '#7dd3fc',
                          padding: '3px 4px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Eye size={11} />
                      </button>
                    )}
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: p.eliminated ? '#64748b' : p.hp <= 25 ? '#f87171' : '#f8fafc',
                        minWidth: 23,
                        textAlign: 'right',
                      }}
                    >
                      {p.hp}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
