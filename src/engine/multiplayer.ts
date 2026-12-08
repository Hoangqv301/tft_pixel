import Peer, { DataConnection } from 'peerjs';
import { calculatePlayerDamage, getStageInfo } from '../data/economy';
import { RoundPhase } from '../types/game';
import {
  BoardUnitSnapshot,
  ClientToHostMsg,
  HostToClientMsg,
  LobbyChatMessage,
  LobbyParticipant,
  MatchAssignment,
  MultiplayerRoomState,
} from '../types/multiplayer';
import { BOT_TEMPLATES, generateBotBoard, generatePvEWave, mirrorBoardToEnemy } from './lobbyBots';

const PEER_PREFIX = 'pixeltft-v1-';

const PLAYER_COLORS = [
  '#facc15',
  '#38bdf8',
  '#4ade80',
  '#f472b6',
  '#c084fc',
  '#fb923c',
  '#2dd4bf',
  '#f87171',
  '#a3e635',
  '#818cf8',
];

const PLAYER_AVATARS = ['🐧', '🦊', '🐉', '🦁', '🐼', '🐯', '🦄', '🐸', '🦉', '🐺'];

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export interface MultiplayerCallbacks {
  onRoomState: (state: MultiplayerRoomState) => void;
  onRoundStart: (
    roundIndex: number,
    phase: 'prep' | 'augment',
    prepDuration: number,
    preview: MatchAssignment,
    participants: LobbyParticipant[]
  ) => void;
  onCombatStart: (assignment: MatchAssignment, participants: LobbyParticipant[]) => void;
  onTimerSync: (timer: number, phase: RoundPhase, aliveMatchesRemaining: number) => void;
  onMatchOver: (participants: LobbyParticipant[]) => void;
}

export class MultiplayerController {
  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private guestConns = new Map<string, DataConnection>();
  private callbacks: MultiplayerCallbacks;

  public state: MultiplayerRoomState = {
    roomCode: '',
    myId: '',
    isHost: false,
    maxPlayers: 8,
    fillBots: true,
    started: false,
    connectionStatus: 'idle',
    participants: [],
    chat: [],
    waitingForOthers: false,
    aliveMatchesRemaining: 0,
  };

  // Host-only orchestration state
  private roundIndex = 0;
  private currentPhase: RoundPhase = 'prep';
  private phaseTimer = 25;
  private hostTickInterval: number | null = null;
  private roundAssignments = new Map<string, MatchAssignment>();
  private reportedResults = new Set<string>();
  private lastOpponents = new Map<string, string>();
  private pendingElimOrder: string[] = [];

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  private emitState() {
    this.callbacks.onRoomState({
      ...this.state,
      participants: this.state.participants.map((p) => ({ ...p, board: [...p.board], augments: [...p.augments] })),
      chat: [...this.state.chat],
    });
  }

  public createRoom(playerName: string, maxPlayers = 8, fillBots = true) {
    this.destroy();
    const code = generateRoomCode();
    const peerId = `${PEER_PREFIX}${code}`;

    this.state = {
      roomCode: code,
      myId: 'host',
      isHost: true,
      maxPlayers,
      fillBots,
      started: false,
      connectionStatus: 'connecting',
      participants: [
        {
          id: 'host',
          name: playerName.trim() || 'Chủ Phòng',
          avatarEmoji: PLAYER_AVATARS[0],
          color: PLAYER_COLORS[0],
          isBot: false,
          isHost: true,
          connected: true,
          ready: false,
          hp: 100,
          maxHp: 100,
          level: 3,
          streak: 0,
          eliminated: false,
          board: [{ champId: 'sett', stars: 1, col: 3, row: 4, items: [] }],
          augments: [],
        },
      ],
      chat: [],
      waitingForOthers: false,
      aliveMatchesRemaining: 0,
    };
    this.emitState();

    const peer = new Peer(peerId, {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun.cloudflare.com:3478' },
        ],
      },
    });
    this.peer = peer;

    peer.on('open', () => {
      this.state.connectionStatus = 'connected';
      this.pushSystemChat(`Phòng ${code} đã mở! Gửi mã hoặc link mời cho tối đa ${maxPlayers} người.`);
      this.emitState();
    });

    peer.on('connection', (conn) => {
      this.handleIncomingGuest(conn);
    });

    peer.on('error', (err) => {
      this.state.connectionStatus = 'error';
      this.state.errorMessage = `Lỗi kết nối phòng: ${err.message || err.type}`;
      this.emitState();
    });
  }

  public joinRoom(rawCode: string, playerName: string) {
    this.destroy();
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return;

    this.state = {
      roomCode: code,
      myId: '',
      isHost: false,
      maxPlayers: 8,
      fillBots: true,
      started: false,
      connectionStatus: 'connecting',
      participants: [],
      chat: [],
      waitingForOthers: false,
      aliveMatchesRemaining: 0,
    };
    this.emitState();

    const peer = new Peer({
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun.cloudflare.com:3478' },
        ],
      },
    });
    this.peer = peer;

    peer.on('open', (myPeerId) => {
      this.state.myId = myPeerId;
      const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        this.state.connectionStatus = 'connected';
        const avatarIdx = Math.floor(Math.random() * (PLAYER_AVATARS.length - 1)) + 1;
        this.sendToHost({
          type: 'JOIN',
          name: playerName.trim() || `Player_${code.slice(0, 2)}`,
          avatarEmoji: PLAYER_AVATARS[avatarIdx],
          color: PLAYER_COLORS[avatarIdx % PLAYER_COLORS.length],
        });
        this.emitState();
      });

      conn.on('data', (data) => {
        this.handleHostMessage(data as HostToClientMsg);
      });

      conn.on('close', () => {
        this.state.connectionStatus = 'error';
        this.state.errorMessage = 'Đã mất kết nối với Chủ Phòng.';
        this.emitState();
      });

      conn.on('error', (err) => {
        this.state.connectionStatus = 'error';
        this.state.errorMessage = `Không thể kết nối phòng ${code}: ${err.message}`;
        this.emitState();
      });
    });

    peer.on('error', (err) => {
      this.state.connectionStatus = 'error';
      this.state.errorMessage =
        err.type === 'peer-unavailable'
          ? `Không tìm thấy phòng "${code}". Hãy kiểm tra lại mã phòng!`
          : `Lỗi mạng P2P: ${err.message || err.type}`;
      this.emitState();
    });
  }

  private handleIncomingGuest(conn: DataConnection) {
    conn.on('open', () => {
      const guestId = conn.peer;
      if (this.state.started) {
        conn.send({ type: 'ERROR', message: 'Phòng đã bắt đầu trận đấu!' } as HostToClientMsg);
        window.setTimeout(() => conn.close(), 300);
        return;
      }
      const humanCount = this.state.participants.filter((p) => !p.isBot).length;
      if (humanCount >= this.state.maxPlayers) {
        conn.send({ type: 'ERROR', message: `Phòng đã đủ ${this.state.maxPlayers} người!` } as HostToClientMsg);
        window.setTimeout(() => conn.close(), 300);
        return;
      }

      this.guestConns.set(guestId, conn);

      conn.on('data', (data) => {
        this.handleGuestMessage(guestId, data as ClientToHostMsg);
      });

      conn.on('close', () => {
        this.guestConns.delete(guestId);
        if (!this.state.started) {
          this.state.participants = this.state.participants.filter((p) => p.id !== guestId);
        } else {
          this.state.participants = this.state.participants.map((p) =>
            p.id === guestId ? { ...p, connected: false } : p
          );
          // Mark disconnected player as reported so match never stalls
          this.reportedResults.add(guestId);
        }
        this.broadcastLobbyState();
      });
    });
  }

  private handleGuestMessage(guestId: string, msg: ClientToHostMsg) {
    if (msg.type === 'JOIN') {
      const idx = this.state.participants.length;
      const newParticipant: LobbyParticipant = {
        id: guestId,
        name: msg.name.slice(0, 18),
        avatarEmoji: msg.avatarEmoji || PLAYER_AVATARS[idx % PLAYER_AVATARS.length],
        color: msg.color || PLAYER_COLORS[idx % PLAYER_COLORS.length],
        isBot: false,
        isHost: false,
        connected: true,
        ready: false,
        hp: 100,
        maxHp: 100,
        level: 3,
        streak: 0,
        eliminated: false,
        board: [{ champId: 'sett', stars: 1, col: 3, row: 4, items: [] }],
        augments: [],
      };
      this.state.participants = [...this.state.participants.filter((p) => p.id !== guestId), newParticipant];
      this.pushSystemChat(`${newParticipant.avatarEmoji} ${newParticipant.name} đã vào phòng!`);
      this.broadcastLobbyState();
    } else if (msg.type === 'BOARD_SYNC') {
      this.state.participants = this.state.participants.map((p) =>
        p.id === guestId
          ? {
              ...p,
              board: msg.board,
              level: msg.level,
              augments: msg.augments,
              ready: msg.ready,
            }
          : p
      );
      this.broadcastLobbyState();
      this.checkAllHumansReady();
    } else if (msg.type === 'COMBAT_RESULT') {
      this.processCombatResultFromPlayer(guestId, msg.roundIndex, msg.won, msg.hpLoss, msg.survivingCount);
    } else if (msg.type === 'CHAT') {
      const sender = this.state.participants.find((p) => p.id === guestId);
      if (sender && msg.text.trim()) {
        this.broadcastChat({
          id: `c_${Date.now()}_${Math.random()}`,
          sender: sender.name,
          color: sender.color,
          text: msg.text.trim().slice(0, 120),
          ts: Date.now(),
        });
      }
    }
  }

  private handleHostMessage(msg: HostToClientMsg) {
    if (msg.type === 'ERROR') {
      this.state.connectionStatus = 'error';
      this.state.errorMessage = msg.message;
      this.emitState();
    } else if (msg.type === 'LOBBY_STATE') {
      this.state.roomCode = msg.roomCode;
      this.state.maxPlayers = msg.maxPlayers;
      this.state.fillBots = msg.fillBots;
      this.state.started = msg.started;
      this.state.participants = msg.participants;
      this.emitState();
    } else if (msg.type === 'ROUND_START') {
      this.state.started = true;
      this.state.participants = msg.participants;
      this.state.waitingForOthers = false;
      this.emitState();
      this.callbacks.onRoundStart(
        msg.roundIndex,
        msg.phase,
        msg.prepDuration,
        msg.previewAssignment,
        msg.participants
      );
    } else if (msg.type === 'COMBAT_START') {
      this.state.participants = msg.participants;
      this.state.waitingForOthers = false;
      this.emitState();
      this.callbacks.onCombatStart(msg.assignment, msg.participants);
    } else if (msg.type === 'TIMER_SYNC') {
      this.state.aliveMatchesRemaining = msg.aliveMatchesRemaining;
      this.callbacks.onTimerSync(msg.timer, msg.phase, msg.aliveMatchesRemaining);
    } else if (msg.type === 'MATCH_OVER') {
      this.state.participants = msg.participants;
      this.state.waitingForOthers = false;
      this.emitState();
      this.callbacks.onMatchOver(msg.participants);
    } else if (msg.type === 'CHAT_BROADCAST') {
      this.state.chat = [...this.state.chat.slice(-29), msg.message];
      this.emitState();
    }
  }

  private sendToHost(msg: ClientToHostMsg) {
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(msg);
    }
  }

  private broadcast(msg: HostToClientMsg) {
    for (const conn of this.guestConns.values()) {
      if (conn.open) conn.send(msg);
    }
  }

  private sendToGuest(guestId: string, msg: HostToClientMsg) {
    const conn = this.guestConns.get(guestId);
    if (conn && conn.open) conn.send(msg);
  }

  private broadcastLobbyState() {
    this.broadcast({
      type: 'LOBBY_STATE',
      roomCode: this.state.roomCode,
      maxPlayers: this.state.maxPlayers,
      fillBots: this.state.fillBots,
      started: this.state.started,
      participants: this.state.participants,
    });
    this.emitState();
  }

  private broadcastChat(message: LobbyChatMessage) {
    this.state.chat = [...this.state.chat.slice(-29), message];
    this.broadcast({ type: 'CHAT_BROADCAST', message });
    this.emitState();
  }

  private pushSystemChat(text: string) {
    this.broadcastChat({
      id: `sys_${Date.now()}_${Math.random()}`,
      sender: 'Hệ Thống',
      color: '#38bdf8',
      text,
      ts: Date.now(),
    });
  }

  // === PUBLIC ACTIONS ===

  public updateSettings(maxPlayers: number, fillBots: boolean) {
    if (!this.state.isHost || this.state.started) return;
    this.state.maxPlayers = Math.max(2, Math.min(10, maxPlayers));
    this.state.fillBots = fillBots;
    this.broadcastLobbyState();
  }

  public sendChat(text: string) {
    if (!text.trim()) return;
    if (this.state.isHost) {
      const host = this.state.participants.find((p) => p.id === 'host');
      this.broadcastChat({
        id: `c_${Date.now()}_${Math.random()}`,
        sender: host?.name || 'Chủ Phòng',
        color: host?.color || '#facc15',
        text: text.trim().slice(0, 120),
        ts: Date.now(),
      });
    } else {
      this.sendToHost({ type: 'CHAT', text: text.trim().slice(0, 120) });
    }
  }

  public syncMyBoard(board: BoardUnitSnapshot[], level: number, augments: string[], ready: boolean) {
    if (this.state.isHost) {
      this.state.participants = this.state.participants.map((p) =>
        p.id === 'host' ? { ...p, board, level, augments, ready } : p
      );
      this.broadcastLobbyState();
      this.checkAllHumansReady();
    } else {
      this.sendToHost({ type: 'BOARD_SYNC', board, level, augments, ready });
    }
  }

  public reportCombatResult(roundIndex: number, won: boolean, hpLoss: number, survivingCount: number) {
    this.state.waitingForOthers = true;
    this.emitState();
    if (this.state.isHost) {
      this.processCombatResultFromPlayer('host', roundIndex, won, hpLoss, survivingCount);
    } else {
      this.sendToHost({ type: 'COMBAT_RESULT', roundIndex, won, hpLoss, survivingCount });
    }
  }

  // === HOST MATCH ORCHESTRATION ===

  public startMatch() {
    if (!this.state.isHost || this.state.started) return;

    const humans = this.state.participants.filter((p) => !p.isBot);
    const list: LobbyParticipant[] = [...humans];

    // Optionally fill remaining slots with AI Bots up to maxPlayers (2..10)
    if (this.state.fillBots) {
      const neededBots = Math.max(0, this.state.maxPlayers - list.length);
      for (let i = 0; i < neededBots && i < BOT_TEMPLATES.length; i++) {
        const tpl = BOT_TEMPLATES[i];
        list.push({
          id: tpl.id,
          name: `${tpl.name} (Bot)`,
          avatarEmoji: tpl.avatarEmoji,
          color: tpl.color,
          isBot: true,
          isHost: false,
          connected: true,
          ready: true,
          hp: 100,
          maxHp: 100,
          level: 3,
          streak: 0,
          eliminated: false,
          board: [],
          augments: [],
          preferredTraits: tpl.preferredTraits,
        });
      }
    }

    if (list.length < 2) {
      this.pushSystemChat('Cần ít nhất 2 người chơi (hoặc bật Tự bù Bot AI) để bắt đầu!');
      return;
    }

    this.state.participants = list;
    this.state.started = true;
    this.roundIndex = 0;
    this.pendingElimOrder = [];
    this.lastOpponents.clear();

    this.beginHostRound(0);

    // Master Host clock (ticks every 500ms)
    if (this.hostTickInterval) window.clearInterval(this.hostTickInterval);
    this.hostTickInterval = window.setInterval(() => this.hostTick(), 500);
  }

  private beginHostRound(rIdx: number) {
    this.roundIndex = rIdx;
    this.reportedResults.clear();
    const info = getStageInfo(rIdx);

    // Refresh Bot boards for scouting & combat
    this.state.participants = this.state.participants.map((p) => {
      if (p.isBot && !p.eliminated) {
        const botLevel = Math.min(9, Math.max(p.level, info.stage + 1 + (info.round >= 4 ? 1 : 0)));
        const botSpawns = generateBotBoard(
          {
            id: p.id,
            name: p.name,
            avatarEmoji: p.avatarEmoji,
            color: p.color,
            hp: p.hp,
            maxHp: p.maxHp,
            level: botLevel,
            streak: p.streak,
            eliminated: p.eliminated,
            preferredTraits: p.preferredTraits || ['pentakill', 'bodyguard'],
            boardPower: 10,
            rosterPreview: [],
          },
          info
        );
        // Store bot board in owner's perspective (rows 4..7) so mirroring works uniformly!
        const ownerBoard: BoardUnitSnapshot[] = botSpawns.map((s) => ({
          champId: s.champId,
          stars: s.stars,
          col: 6 - s.col,
          row: 7 - s.row,
          items: s.items,
        }));
        return { ...p, level: botLevel, board: ownerBoard, ready: true };
      }
      return { ...p, ready: p.eliminated || !p.connected };
    });

    // Compute pairings / preview assignments for this round
    this.buildRoundAssignments(rIdx);

    const prepDuration = info.isAugmentRound ? 50 : info.stage === 1 ? 35 : 45;
    const roundPhase: 'prep' | 'augment' = info.isAugmentRound ? 'augment' : 'prep';
    this.currentPhase = 'prep';
    this.phaseTimer = prepDuration;

    // Send ROUND_START to every guest + trigger locally for host
    for (const p of this.state.participants) {
      if (p.isBot) continue;
      const preview = this.roundAssignments.get(p.id) || this.makePvEAssignment(rIdx);
      if (p.id === 'host') {
        this.callbacks.onRoundStart(rIdx, roundPhase, prepDuration, preview, this.state.participants);
      } else {
        this.sendToGuest(p.id, {
          type: 'ROUND_START',
          roundIndex: rIdx,
          phase: roundPhase,
          prepDuration,
          participants: this.state.participants,
          previewAssignment: preview,
        });
      }
    }
    this.emitState();
  }

  private makePvEAssignment(rIdx: number): MatchAssignment {
    const info = getStageInfo(rIdx);
    const wave = generatePvEWave(info);
    return {
      roundIndex: rIdx,
      isPvE: true,
      opponentId: null,
      opponentName: info.pveName || 'Quái PvE',
      opponentIsBot: true,
      opponentIsGhost: false,
      enemyUnits: wave,
      enemyAugments: [],
      combatSeed: 10000 + rIdx * 7919,
    };
  }

  private buildRoundAssignments(rIdx: number) {
    this.roundAssignments.clear();
    const info = getStageInfo(rIdx);

    if (info.isPvE) {
      for (const p of this.state.participants) {
        if (!p.eliminated) {
          this.roundAssignments.set(p.id, this.makePvEAssignment(rIdx));
        }
      }
      return;
    }

    // Shuffle all living players for PvP pairing
    const alive = this.state.participants.filter((p) => !p.eliminated);
    const shuffled = [...alive].sort(() => Math.random() - 0.5);

    // Simple swap pass to avoid repeating immediate last opponent when possible
    if (shuffled.length >= 4) {
      for (let i = 0; i < shuffled.length - 1; i += 2) {
        const a = shuffled[i];
        const b = shuffled[i + 1];
        if (this.lastOpponents.get(a.id) === b.id && i + 2 < shuffled.length) {
          const tmp = shuffled[i + 1];
          shuffled[i + 1] = shuffled[i + 2];
          shuffled[i + 2] = tmp;
        }
      }
    }

    const baseSeed = Math.floor(Math.random() * 1_000_000_000);

    for (let i = 0; i < shuffled.length; i += 2) {
      const a = shuffled[i];
      const b = shuffled[i + 1];

      if (b) {
        const matchSeed = baseSeed + i * 997;
        this.lastOpponents.set(a.id, b.id);
        this.lastOpponents.set(b.id, a.id);

        this.roundAssignments.set(a.id, {
          roundIndex: rIdx,
          isPvE: false,
          opponentId: b.id,
          opponentName: b.name,
          opponentIsBot: b.isBot,
          opponentIsGhost: false,
          enemyUnits: mirrorBoardToEnemy(b.board),
          enemyAugments: [...b.augments],
          combatSeed: matchSeed,
        });
        this.roundAssignments.set(b.id, {
          roundIndex: rIdx,
          isPvE: false,
          opponentId: a.id,
          opponentName: a.name,
          opponentIsBot: a.isBot,
          opponentIsGhost: false,
          enemyUnits: mirrorBoardToEnemy(a.board),
          enemyAugments: [...a.augments],
          combatSeed: matchSeed,
        });
      } else {
        // Odd player count: fight a Ghost army of a random other living player!
        const others = alive.filter((o) => o.id !== a.id);
        const ghostSource = others[Math.floor(Math.random() * others.length)] || a;
        this.roundAssignments.set(a.id, {
          roundIndex: rIdx,
          isPvE: false,
          opponentId: ghostSource.id,
          opponentName: `${ghostSource.name} (Bóng Ma)`,
          opponentIsBot: ghostSource.isBot,
          opponentIsGhost: true,
          enemyUnits: mirrorBoardToEnemy(ghostSource.board),
          enemyAugments: [...ghostSource.augments],
          combatSeed: baseSeed + 7777,
        });
      }
    }
  }

  private checkAllHumansReady() {
    if (!this.state.isHost || !this.state.started || this.currentPhase !== 'prep') return;
    const aliveHumans = this.state.participants.filter(
      (p) => !p.isBot && !p.eliminated && p.connected
    );
    if (aliveHumans.length > 0 && aliveHumans.every((p) => p.ready)) {
      this.launchHostCombat();
    }
  }

  private launchHostCombat() {
    if (this.currentPhase === 'combat') return;
    this.currentPhase = 'combat';
    this.phaseTimer = 46;
    this.reportedResults.clear();

    // Refresh mirrored enemy boards right before combat starts so last-second positioning changes are included!
    const info = getStageInfo(this.roundIndex);
    if (!info.isPvE) {
      for (const [pid, assign] of this.roundAssignments.entries()) {
        if (assign.opponentId) {
          const opp = this.state.participants.find((p) => p.id === assign.opponentId);
          if (opp) {
            assign.enemyUnits = mirrorBoardToEnemy(opp.board);
            assign.enemyAugments = [...opp.augments];
            this.roundAssignments.set(pid, assign);
          }
        }
      }
    }

    // Bots don't report via network; simulate bot-vs-bot results at end of round
    for (const p of this.state.participants) {
      if (p.isBot || p.eliminated || !p.connected) {
        this.reportedResults.add(p.id);
        continue;
      }
      const assign = this.roundAssignments.get(p.id) || this.makePvEAssignment(this.roundIndex);
      if (p.id === 'host') {
        this.callbacks.onCombatStart(assign, this.state.participants);
      } else {
        this.sendToGuest(p.id, {
          type: 'COMBAT_START',
          assignment: assign,
          participants: this.state.participants,
        });
      }
    }
    this.emitState();
  }

  private processCombatResultFromPlayer(
    playerId: string,
    rIdx: number,
    won: boolean,
    hpLoss: number,
    survivingCount = 1
  ) {
    if (!this.state.isHost || rIdx !== this.roundIndex) return;
    if (this.reportedResults.has(playerId)) return;
    this.reportedResults.add(playerId);

    const info = getStageInfo(rIdx);
    const assign = this.roundAssignments.get(playerId);

    // Apply HP loss & streak to this human player (PvE rounds preserve PvP streak!)
    this.state.participants = this.state.participants.map((p) => {
      if (p.id === playerId) {
        const nextHp = won ? p.hp : Math.max(0, p.hp - hpLoss);
        const nextStreak = info.isPvE
          ? p.streak
          : won
          ? p.streak >= 0
            ? p.streak + 1
            : 1
          : p.streak <= 0
          ? p.streak - 1
          : -1;
        const eliminated = nextHp <= 0;
        if (eliminated && !p.eliminated) this.pendingElimOrder.push(p.id);
        return { ...p, hp: nextHp, streak: nextStreak, eliminated };
      }
      // If human won against a Bot (non-ghost), apply exact TFT damage to that Bot!
      if (!info.isPvE && assign && assign.opponentId === p.id && p.isBot && !assign.opponentIsGhost && won) {
        const botDmg = calculatePlayerDamage(info.stage, Math.max(1, survivingCount), false);
        const nextHp = Math.max(0, p.hp - botDmg);
        const eliminated = nextHp <= 0;
        if (eliminated && !p.eliminated) this.pendingElimOrder.push(p.id);
        return { ...p, hp: nextHp, eliminated };
      }
      return p;
    });

    this.broadcastLobbyState();
    this.checkAllCombatsFinished();
  }

  private checkAllCombatsFinished() {
    if (this.currentPhase !== 'combat') return;
    const pendingHumans = this.state.participants.filter(
      (p) => !p.isBot && !p.eliminated && p.connected && !this.reportedResults.has(p.id)
    );
    this.state.aliveMatchesRemaining = pendingHumans.length;

    if (pendingHumans.length === 0) {
      this.concludeHostRound();
    } else {
      this.emitState();
    }
  }

  private concludeHostRound() {
    this.currentPhase = 'round_end';
    const info = getStageInfo(this.roundIndex);

    // Simulate Bot-vs-Bot battles if any bots didn't fight humans
    if (!info.isPvE) {
      const handledBots = new Set<string>();
      for (const p of this.state.participants) {
        if (!p.isBot || p.eliminated || handledBots.has(p.id)) continue;
        const assign = this.roundAssignments.get(p.id);
        if (assign && assign.opponentId) {
          const opp = this.state.participants.find((o) => o.id === assign.opponentId);
          if (opp && opp.isBot && !opp.eliminated && !assign.opponentIsGhost) {
            handledBots.add(p.id);
            handledBots.add(opp.id);
            const loserId = Math.random() < 0.5 ? p.id : opp.id;
            const simSurvivors = 1 + Math.floor(Math.random() * 4);
            const dmg = calculatePlayerDamage(info.stage, simSurvivors, false);
            this.state.participants = this.state.participants.map((x) => {
              if (x.id !== loserId) return x;
              const nextHp = Math.max(0, x.hp - dmg);
              const elim = nextHp <= 0;
              if (elim && !x.eliminated) this.pendingElimOrder.push(x.id);
              return { ...x, hp: nextHp, eliminated: elim };
            });
          }
        }
      }
    }

    // Assign placements for newly eliminated participants
    const aliveNow = this.state.participants.filter((p) => !p.eliminated);
    if (this.pendingElimOrder.length > 0) {
      let rank = aliveNow.length + this.pendingElimOrder.length;
      for (const elimId of this.pendingElimOrder) {
        this.state.participants = this.state.participants.map((p) =>
          p.id === elimId && !p.placement ? { ...p, placement: rank } : p
        );
        rank--;
      }
      this.pendingElimOrder = [];
    }

    // Check if match is over (<= 1 player alive)
    if (aliveNow.length <= 1) {
      if (aliveNow.length === 1) {
        this.state.participants = this.state.participants.map((p) =>
          p.id === aliveNow[0].id ? { ...p, placement: 1 } : p
        );
      }
      this.broadcast({ type: 'MATCH_OVER', participants: this.state.participants });
      this.callbacks.onMatchOver(this.state.participants);
      this.emitState();
      if (this.hostTickInterval) {
        window.clearInterval(this.hostTickInterval);
        this.hostTickInterval = null;
      }
      return;
    }

    this.broadcastLobbyState();
    window.setTimeout(() => {
      if (this.state.started) {
        this.beginHostRound(this.roundIndex + 1);
      }
    }, 1800);
  }

  private hostTick() {
    if (!this.state.isHost || !this.state.started) return;
    if (this.currentPhase === 'prep') {
      this.phaseTimer = Math.max(0, this.phaseTimer - 0.5);
      this.broadcast({
        type: 'TIMER_SYNC',
        timer: this.phaseTimer,
        phase: 'prep',
        aliveMatchesRemaining: 0,
      });
      this.callbacks.onTimerSync(this.phaseTimer, 'prep', 0);

      if (this.phaseTimer <= 0) {
        this.launchHostCombat();
      }
    } else if (this.currentPhase === 'combat') {
      this.phaseTimer = Math.max(0, this.phaseTimer - 0.5);
      const pendingCount = this.state.participants.filter(
        (p) => !p.isBot && !p.eliminated && p.connected && !this.reportedResults.has(p.id)
      ).length;
      this.broadcast({
        type: 'TIMER_SYNC',
        timer: this.phaseTimer,
        phase: 'combat',
        aliveMatchesRemaining: pendingCount,
      });
      this.callbacks.onTimerSync(this.phaseTimer, 'combat', pendingCount);

      if (this.phaseTimer <= 0) {
        this.concludeHostRound();
      }
    }
  }

  public destroy() {
    if (this.hostTickInterval) {
      window.clearInterval(this.hostTickInterval);
      this.hostTickInterval = null;
    }
    for (const conn of this.guestConns.values()) {
      conn.close();
    }
    this.guestConns.clear();
    if (this.hostConn) {
      this.hostConn.close();
      this.hostConn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    this.state.connectionStatus = 'idle';
    this.state.started = false;
  }
}
