import { ItemId, RoundPhase, TraitId } from './game';

export interface BoardUnitSnapshot {
  champId: string;
  stars: 1 | 2 | 3;
  col: number; // 0..6
  row: number; // 4..7 on owner's board, or 0..3 when mirrored as enemy
  items: ItemId[];
}

export interface LobbyParticipant {
  id: string; // 'host', peerId, or 'bot_1'..
  name: string;
  avatarEmoji: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
  hp: number;
  maxHp: number;
  level: number;
  streak: number;
  eliminated: boolean;
  placement?: number;
  board: BoardUnitSnapshot[];
  bench?: { champId: string; stars: 1 | 2 | 3 }[];
  augments: string[];
  preferredTraits?: TraitId[];
}

export interface MatchAssignment {
  roundIndex: number;
  isPvE: boolean;
  opponentId: string | null;
  opponentName: string;
  opponentIsBot: boolean;
  opponentIsGhost: boolean;
  enemyUnits: BoardUnitSnapshot[]; // positioned in rows 0..3
  enemyAugments: string[];
  combatSeed: number;
}

export interface LobbyChatMessage {
  id: string;
  sender: string;
  color: string;
  text: string;
  ts: number;
}

export interface MultiplayerRoomState {
  roomCode: string;
  myId: string;
  isHost: boolean;
  maxPlayers: number; // 4, 6, 8, or 10
  fillBots: boolean;
  started: boolean;
  connectionStatus: 'idle' | 'connecting' | 'connected' | 'error';
  errorMessage?: string;
  participants: LobbyParticipant[];
  chat: LobbyChatMessage[];
  waitingForOthers: boolean;
  aliveMatchesRemaining: number;
}

export type ClientToHostMsg =
  | { type: 'JOIN'; name: string; avatarEmoji: string; color: string }
  | {
      type: 'BOARD_SYNC';
      board: BoardUnitSnapshot[];
      level: number;
      augments: string[];
      ready: boolean;
    }
  | {
      type: 'COMBAT_RESULT';
      roundIndex: number;
      won: boolean;
      hpLoss: number;
      survivingCount: number;
    }
  | { type: 'CHAT'; text: string };

export type HostToClientMsg =
  | {
      type: 'LOBBY_STATE';
      roomCode: string;
      maxPlayers: number;
      fillBots: boolean;
      started: boolean;
      participants: LobbyParticipant[];
    }
  | {
      type: 'ROUND_START';
      roundIndex: number;
      phase: 'prep' | 'augment';
      prepDuration: number;
      participants: LobbyParticipant[];
      previewAssignment: MatchAssignment;
    }
  | {
      type: 'COMBAT_START';
      assignment: MatchAssignment;
      participants: LobbyParticipant[];
    }
  | {
      type: 'TIMER_SYNC';
      timer: number;
      phase: RoundPhase;
      aliveMatchesRemaining: number;
    }
  | {
      type: 'MATCH_OVER';
      participants: LobbyParticipant[];
    }
  | {
      type: 'CHAT_BROADCAST';
      message: LobbyChatMessage;
    }
  | {
      type: 'ERROR';
      message: string;
    };
