import React, { useState } from 'react';
import { Check, Copy, Eye, Link2, Send, Users, X } from 'lucide-react';
import { AUGMENT_MAP } from '../data/augments';
import { CHAMPIONS } from '../data/champions';
import { ITEMS } from '../data/items';
import { TRAITS } from '../data/traits';
import { getChampionPortraitSrc } from '../engine/portraitGenerator';
import { computeActiveTraits } from '../engine/traitsEngine';
import { LobbyParticipant, MultiplayerRoomState } from '../types/multiplayer';
import { ItemPixelIcon } from './ItemPixelIcon';

/* ================= MULTIPLAYER CREATE / JOIN / WAITING LOBBY ================= */
interface MultiplayerLobbyModalProps {
  initialMode: 'create' | 'join';
  initialRoomCode?: string;
  roomState: MultiplayerRoomState;
  onCreateRoom: (name: string, maxPlayers: number, fillBots: boolean) => void;
  onJoinRoom: (code: string, name: string) => void;
  onUpdateSettings: (maxPlayers: number, fillBots: boolean) => void;
  onStartMatch: () => void;
  onSendChat: (text: string) => void;
  onLeave: () => void;
}

export const MultiplayerLobbyModal: React.FC<MultiplayerLobbyModalProps> = ({
  initialMode,
  initialRoomCode = '',
  roomState,
  onCreateRoom,
  onJoinRoom,
  onUpdateSettings,
  onStartMatch,
  onSendChat,
  onLeave,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>(initialMode);
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('pixel_tft_name') || 'ChiếnThuậtGia';
    } catch {
      return 'ChiếnThuậtGia';
    }
  });
  const [codeInput, setCodeInput] = useState(initialRoomCode);
  const [selectedMax, setSelectedMax] = useState(8);
  const [fillBots, setFillBots] = useState(true);
  const [chatText, setChatText] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const isInRoom = roomState.connectionStatus === 'connected' && !!roomState.roomCode;

  const saveName = (val: string) => {
    setNickname(val);
    try {
      localStorage.setItem('pixel_tft_name', val);
    } catch {
      // ignore
    }
  };

  const copyToClipboard = (text: string, kind: 'code' | 'link') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(kind);
    window.setTimeout(() => setCopiedType(null), 1800);
  };

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`
      : '';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.88)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 110,
        padding: 16,
      }}
    >
      <div
        className="pixel-panel-gold"
        style={{
          width: isInRoom ? 'min(860px, 95vw)' : 'min(480px, 94vw)',
          maxHeight: '90vh',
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
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#facc15" />
            <span className="pixel-font" style={{ fontSize: 12, color: '#facc15' }}>
              {isInRoom ? `PHÒNG CHỜ ONLINE · ${roomState.roomCode}` : 'CHƠI ONLINE (2–10 NGƯỜI)'}
            </span>
          </div>
          <button className="pixel-btn" onClick={onLeave} style={{ padding: '4px 8px' }}>
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        {!isInRoom ? (
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Tabs Create vs Join */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className={`pixel-btn ${mode === 'create' ? 'pixel-btn-gold' : ''}`}
                onClick={() => setMode('create')}
                style={{ padding: '9px 12px', fontSize: 13 }}
              >
                👑 Tạo Phòng Mới
              </button>
              <button
                className={`pixel-btn ${mode === 'join' ? 'pixel-btn-blue' : ''}`}
                onClick={() => setMode('join')}
                style={{ padding: '9px 12px', fontSize: 13 }}
              >
                🔗 Vào Bằng Mã
              </button>
            </div>

            {/* Nickname */}
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 5 }}>
                Tên hiển thị của bạn:
              </label>
              <input
                type="text"
                maxLength={18}
                value={nickname}
                onChange={(e) => saveName(e.target.value)}
                placeholder="Nhập tên của bạn..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  background: '#090d16',
                  border: '2px solid #334155',
                  color: '#f8fafc',
                  fontSize: 14,
                  fontFamily: 'var(--font-ui)',
                  fontWeight: 700,
                  outline: 'none',
                }}
              />
            </div>

            {mode === 'create' ? (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>
                    Số người tối đa trong phòng:
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                    {[4, 6, 8, 10].map((num) => (
                      <button
                        key={num}
                        className="pixel-btn"
                        onClick={() => setSelectedMax(num)}
                        style={{
                          padding: '8px 6px',
                          borderColor: selectedMax === num ? '#facc15' : '#334155',
                          color: selectedMax === num ? '#fef08a' : '#cbd5e1',
                          fontSize: 13,
                        }}
                      >
                        {num} người
                      </button>
                    ))}
                  </div>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    color: '#cbd5e1',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={fillBots}
                    onChange={(e) => setFillBots(e.target.checked)}
                  />
                  Tự động bù Bot AI vào các slot trống khi bắt đầu
                </label>

                <button
                  className="pixel-btn pixel-btn-gold pixel-font"
                  disabled={roomState.connectionStatus === 'connecting' || !nickname.trim()}
                  onClick={() => onCreateRoom(nickname, selectedMax, fillBots)}
                  style={{ padding: '12px 16px', fontSize: 12 }}
                >
                  {roomState.connectionStatus === 'connecting'
                    ? 'ĐANG MỞ PHÒNG...'
                    : '▶ TẠO PHÒNG NGAY'}
                </button>
              </>
            ) : (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 5 }}>
                    Mã phòng (4 ký tự do Chủ Phòng gửi):
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="VD: A7K9"
                    className="pixel-font"
                    style={{
                      width: '100%',
                      padding: '11px 12px',
                      background: '#090d16',
                      border: '2px solid #38bdf8',
                      color: '#facc15',
                      fontSize: 16,
                      letterSpacing: 4,
                      textAlign: 'center',
                      outline: 'none',
                    }}
                  />
                </div>

                <button
                  className="pixel-btn pixel-btn-blue pixel-font"
                  disabled={
                    roomState.connectionStatus === 'connecting' ||
                    !codeInput.trim() ||
                    !nickname.trim()
                  }
                  onClick={() => onJoinRoom(codeInput, nickname)}
                  style={{ padding: '12px 16px', fontSize: 12 }}
                >
                  {roomState.connectionStatus === 'connecting'
                    ? 'ĐANG KẾT NỐI...'
                    : '▶ VÀO PHÒNG NGAY'}
                </button>
              </>
            )}

            {roomState.connectionStatus === 'error' && roomState.errorMessage && (
              <div
                style={{
                  padding: '8px 10px',
                  background: 'rgba(239, 68, 68, 0.16)',
                  border: '1.5px solid #ef4444',
                  color: '#fca5a5',
                  fontSize: 12,
                }}
              >
                ⚠️ {roomState.errorMessage}
              </div>
            )}

            <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>
              💡 Kết nối trực tiếp P2P qua WebRTC (không cần server riêng). Hỗ trợ tối đa <strong>10 người</strong> chơi cùng lúc qua link Netlify!
            </div>
          </div>
        ) : (
          /* WAITING ROOM */
          <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 14, overflowY: 'auto' }}>
            {/* Left: Invite Banner & 10-slot Roster */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  background: '#0b1222',
                  border: '2px solid #c89b3c',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>MÃ PHÒNG MỜI BẠN BÈ</div>
                  <div
                    className="pixel-font"
                    style={{ fontSize: 20, color: '#facc15', letterSpacing: 4, marginTop: 3 }}
                  >
                    {roomState.roomCode}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="pixel-btn"
                    onClick={() => copyToClipboard(roomState.roomCode, 'code')}
                    style={{ padding: '7px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    {copiedType === 'code' ? <Check size={14} color="#4ade80" /> : <Copy size={14} />}
                    {copiedType === 'code' ? 'Đã chép!' : 'Copy Mã'}
                  </button>
                  <button
                    className="pixel-btn pixel-btn-blue"
                    onClick={() => copyToClipboard(inviteUrl, 'link')}
                    style={{ padding: '7px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    {copiedType === 'link' ? <Check size={14} color="#4ade80" /> : <Link2 size={14} />}
                    {copiedType === 'link' ? 'Đã chép Link!' : 'Copy Link Mời'}
                  </button>
                </div>
              </div>

              {/* Host Settings */}
              {roomState.isHost && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    background: '#0d1526',
                    border: '1px solid #334155',
                    padding: '7px 10px',
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ color: '#94a3b8' }}>Cỡ phòng:</span>
                    {[4, 6, 8, 10].map((n) => (
                      <button
                        key={n}
                        className="pixel-btn"
                        onClick={() => onUpdateSettings(n, roomState.fillBots)}
                        style={{
                          padding: '3px 7px',
                          fontSize: 11,
                          borderColor: roomState.maxPlayers === n ? '#facc15' : '#334155',
                          color: roomState.maxPlayers === n ? '#fde047' : '#94a3b8',
                        }}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={roomState.fillBots}
                      onChange={(e) => onUpdateSettings(roomState.maxPlayers, e.target.checked)}
                    />
                    <span>Bù Bot AI</span>
                  </label>
                </div>
              )}

              {/* Player Slots Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 6,
                }}
              >
                {Array.from({ length: roomState.maxPlayers }).map((_, idx) => {
                  const p = roomState.participants[idx];
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '8px 10px',
                        background: p ? '#131f38' : '#090e1a',
                        border: `1.5px solid ${
                          p ? (p.id === roomState.myId ? '#facc15' : p.color) : '#1e293b'
                        }`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12,
                      }}
                    >
                      {p ? (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <span>{p.avatarEmoji}</span>
                            <span
                              style={{
                                fontWeight: 700,
                                color: '#f8fafc',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {p.name}
                            </span>
                          </div>
                          <span style={{ fontSize: 10, color: p.isHost ? '#facc15' : '#4ade80' }}>
                            {p.isHost ? '👑 Chủ' : '● Online'}
                          </span>
                        </>
                      ) : (
                        <span style={{ color: '#475569', fontSize: 11 }}>
                          Slot #{idx + 1} — {roomState.fillBots ? 'Sẽ bù Bot AI' : 'Đang chờ...'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Start Button */}
              {roomState.isHost ? (
                <button
                  className="pixel-btn pixel-btn-green pixel-font"
                  onClick={onStartMatch}
                  style={{ padding: '12px 16px', fontSize: 12, marginTop: 4 }}
                >
                  ▶ BẮT ĐẦU TRẬN ĐẤU ({roomState.participants.length}/{roomState.maxPlayers} NGƯỜI)
                </button>
              ) : (
                <div
                  style={{
                    padding: '11px',
                    textAlign: 'center',
                    background: '#0b1222',
                    border: '1.5px solid #38bdf8',
                    color: '#7dd3fc',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  ⏳ Đang chờ Chủ Phòng bấm Bắt Đầu...
                </div>
              )}
            </div>

            {/* Right: Live Lobby Chat */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                background: '#090d16',
                border: '1.5px solid #334155',
                height: 360,
              }}
            >
              <div
                style={{
                  padding: '7px 10px',
                  borderBottom: '1px solid #1e293b',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#38bdf8',
                }}
              >
                💬 TRÒ CHUYỆN PHÒNG CHỜ
              </div>
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: 12,
                }}
              >
                {roomState.chat.map((m) => (
                  <div key={m.id} style={{ lineHeight: 1.35 }}>
                    <strong style={{ color: m.color }}>{m.sender}:</strong>{' '}
                    <span style={{ color: '#e2e8f0' }}>{m.text}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatText.trim()) return;
                  onSendChat(chatText);
                  setChatText('');
                }}
                style={{ display: 'flex', borderTop: '1px solid #1e293b' }}
              >
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Nhắn tin..."
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    background: '#0f172a',
                    border: 'none',
                    color: '#f8fafc',
                    fontSize: 12,
                    outline: 'none',
                    fontFamily: 'var(--font-ui)',
                  }}
                />
                <button
                  type="submit"
                  className="pixel-btn pixel-btn-blue"
                  style={{ padding: '6px 10px', border: 'none' }}
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ================= PLAYER SCOUTING MODAL (SOI NHÀ BẠN BÈ) ================= */
export const ScoutModal: React.FC<{
  participant: LobbyParticipant;
  onClose: () => void;
}> = ({ participant, onClose }) => {
  const traits = computeActiveTraits(participant.board);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 8, 16, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 95,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="pixel-panel-gold"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(560px, 94vw)', padding: 16 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Eye size={18} color="#38bdf8" />
            <span style={{ fontSize: 16, fontWeight: 700, color: participant.color }}>
              {participant.avatarEmoji} {participant.name}
            </span>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>
              Lv.{participant.level} · ❤️ {participant.hp} HP
            </span>
          </div>
          <button className="pixel-btn" onClick={onClose} style={{ padding: '4px 7px' }}>
            <X size={14} />
          </button>
        </div>

        {/* Active Traits */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
          {traits.length === 0 ? (
            <span style={{ fontSize: 12, color: '#64748b' }}>Chưa kích hoạt Tộc/Hệ</span>
          ) : (
            traits.map((st) => (
              <span
                key={st.trait.id}
                style={{
                  fontSize: 11,
                  padding: '3px 7px',
                  background: st.activeBreakpoint ? '#1e293b' : '#0b1222',
                  border: `1px solid ${st.activeBreakpoint ? '#facc15' : '#334155'}`,
                  color: st.activeBreakpoint ? '#fef08a' : '#94a3b8',
                  fontWeight: 700,
                }}
              >
                {st.trait.icon} {st.trait.name} ({st.count})
              </span>
            ))
          )}
        </div>

        {/* Active Augments */}
        {participant.augments.length > 0 && (
          <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
            {participant.augments.map((aid) => {
              const a = AUGMENT_MAP[aid];
              if (!a) return null;
              return (
                <span
                  key={aid}
                  style={{
                    fontSize: 11,
                    padding: '3px 7px',
                    background: '#162036',
                    border: '1px solid #c084fc',
                    color: '#e9d5ff',
                  }}
                >
                  {a.icon} {a.name}
                </span>
              );
            })}
          </div>
        )}

        {/* Board Units */}
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>
          Đội hình trên bàn cờ ({participant.board.length} tướng):
        </div>
        {participant.board.length === 0 ? (
          <div style={{ padding: 16, textAlign: 'center', color: '#64748b', background: '#090d16' }}>
            Chưa có tướng trên bàn cờ
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {participant.board.map((u, idx) => {
              const def = CHAMPIONS[u.champId];
              if (!def) return null;
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    gap: 8,
                    padding: 6,
                    background: '#0d1526',
                    border: `1.5px solid ${def.accentColor}88`,
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={getChampionPortraitSrc(def)}
                    alt={def.name}
                    className="pixel-img"
                    style={{ width: 38, height: 38, objectFit: 'cover', objectPosition: '72% 24%', background: '#070b14', border: `1.5px solid ${def.accentColor}` }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#f8fafc' }}>
                      {def.name}{' '}
                      <span style={{ color: '#facc15', fontSize: 10 }}>{'★'.repeat(u.stars)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>
                      {def.traits.map((t) => TRAITS[t]?.icon).join(' ')}
                    </div>
                    {u.items.length > 0 && (
                      <div style={{ display: 'flex', gap: 2, marginTop: 2 }}>
                        {u.items.map((it, ii) => (
                          <ItemPixelIcon key={ii} itemId={it} size={14} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Opponent Bought Bench Champions */}
        {participant.bench && participant.bench.length > 0 && (
          <div style={{ marginTop: 12, borderTop: '1px solid #1e293b', paddingTop: 10 }}>
            <div style={{ fontSize: 12, color: '#7dd3fc', marginBottom: 6, fontWeight: 700 }}>
              🪑 Hàng Chờ / Tướng Đã Mua ({participant.bench.length}):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {participant.bench.map((bu, idx) => {
                const def = CHAMPIONS[bu.champId];
                if (!def) return null;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 8px',
                      background: '#0b1222',
                      border: `1.5px solid ${def.accentColor}88`,
                      borderRadius: 5,
                    }}
                  >
                    <img
                      src={getChampionPortraitSrc(def)}
                      alt={def.name}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        objectPosition: '72% 24%',
                        border: `1.5px solid ${def.accentColor}`,
                      }}
                    />
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#f1f5f9' }}>
                      {def.name}{' '}
                      <span style={{ color: '#facc15', fontSize: 10 }}>{'★'.repeat(bu.stars)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
