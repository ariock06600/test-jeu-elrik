import Peer, { type DataConnection } from 'peerjs';
import type {
  BackpackId,
  MountId,
  MultiplayerChatMessage,
  MultiplayerPlayerInfo,
  MultiplayerRoomSnapshot,
  RemotePlayerState,
  SuitId,
} from './types';

const NAME_STORAGE_KEY = 'spiderman_mp_name_v1';
const MAX_PLAYERS = 5;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const P2P_PREFIX = 'spiderman-elrik-v1-';
const PLAYER_COLORS = ['#ef4444', '#38bdf8', '#f59e0b', '#10b981', '#a855f7'];

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface MultiplayerSnapshot {
  connectionStatus: ConnectionStatus;
  playerId: string | null;
  playerName: string;
  room: MultiplayerRoomSnapshot | null;
  chat: MultiplayerChatMessage[];
  error: string | null;
  isHost: boolean;
}

export interface WorldInitPayload {
  defeatedEnemies: string[];
  collectedPickups: string[];
  activatedCheckpoints: string[];
  bossHp: number | null;
  bossMaxHp: number | null;
  bossDefeated: boolean;
}

export type MultiplayerWorldEvent =
  | { type: 'world:init'; world: WorldInitPayload }
  | { type: 'world:enemyHit'; enemyId: string; damage: number; killed: boolean }
  | { type: 'world:bossSync'; bossHp: number; bossMaxHp: number; bossDefeated: boolean }
  | { type: 'world:pickup'; pickupId: string }
  | { type: 'world:checkpoint'; checkpointId: string }
  | { type: 'world:webshot'; x: number; y: number; vx: number; vy: number; suitId: SuitId }
  | { type: 'world:playerFinished'; playerId: string; name: string; score: number };

export type MultiplayerSessionEvent =
  | { type: 'room:start'; levelId: number; room: MultiplayerRoomSnapshot }
  | { type: 'room:lobby'; room: MultiplayerRoomSnapshot };

type SnapshotListener = (snap: MultiplayerSnapshot) => void;
type WorldEventListener = (ev: MultiplayerWorldEvent) => void;
type SessionEventListener = (ev: MultiplayerSessionEvent) => void;

interface P2PHostPlayer extends MultiplayerPlayerInfo {
  conn: DataConnection | null; // null for the local host player
}

interface P2PHostWorld {
  defeatedEnemies: Set<string>;
  collectedPickups: Set<string>;
  activatedCheckpoints: Set<string>;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossDefeated: boolean;
}

interface P2PHostRoom {
  code: string;
  hostId: string;
  levelId: number;
  status: 'lobby' | 'playing';
  players: Map<string, P2PHostPlayer>;
  world: P2PHostWorld;
}

function loadStoredName(): string {
  try {
    const raw = window.localStorage.getItem(NAME_STORAGE_KEY);
    if (raw && raw.trim().length > 0) return raw.trim().slice(0, 20);
  } catch {
    // Ignore storage issues
  }
  return `Spider-${Math.floor(100 + Math.random() * 900)}`;
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function isStaticHosting(): boolean {
  try {
    const h = window.location.hostname.toLowerCase();
    return (
      h.endsWith('.github.io') ||
      h.endsWith('.pages.dev') ||
      h.endsWith('.netlify.app') ||
      h.endsWith('.vercel.app') ||
      window.location.protocol === 'file:'
    );
  } catch {
    return false;
  }
}

class MultiplayerClient {
  // Transport selection: 'ws' for Node/Express server, 'p2p' for GitHub Pages / static hosts
  private transport: 'ws' | 'p2p' = isStaticHosting() ? 'p2p' : 'ws';

  // WebSocket transport state
  private ws: WebSocket | null = null;
  private pendingQueue: Record<string, unknown>[] = [];
  private wsFallbackUsed = false;

  // PeerJS WebRTC P2P transport state
  private peer: Peer | null = null;
  private p2pHostRoom: P2PHostRoom | null = null;
  private p2pHostConn: DataConnection | null = null;
  private p2pConnectTimer: number | null = null;

  // Shared reactive state
  private connectionStatus: ConnectionStatus = 'disconnected';
  private playerId: string | null = null;
  private playerName: string = loadStoredName();
  private room: MultiplayerRoomSnapshot | null = null;
  private chat: MultiplayerChatMessage[] = [];
  private error: string | null = null;
  private latestWorldInit: WorldInitPayload | null = null;

  /** High-frequency remote player map read directly by GameEngine (no React churn) */
  private remotePlayers = new Map<string, RemotePlayerState>();

  private listeners = new Set<SnapshotListener>();
  private worldListeners = new Set<WorldEventListener>();
  private sessionListeners = new Set<SessionEventListener>();
  private manualDisconnect = false;

  public getSnapshot(): MultiplayerSnapshot {
    return {
      connectionStatus: this.connectionStatus,
      playerId: this.playerId,
      playerName: this.playerName,
      room: this.room,
      chat: this.chat,
      error: this.error,
      isHost: Boolean(this.room && this.playerId && this.room.hostId === this.playerId),
    };
  }

  public isInRoom(): boolean {
    return this.room !== null;
  }

  public getRemotePlayers(): RemotePlayerState[] {
    return Array.from(this.remotePlayers.values());
  }

  public consumeLatestWorldInit(): WorldInitPayload | null {
    const w = this.latestWorldInit;
    this.latestWorldInit = null;
    return w;
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onWorldEvent(listener: WorldEventListener): () => void {
    this.worldListeners.add(listener);
    return () => {
      this.worldListeners.delete(listener);
    };
  }

  public onSessionEvent(listener: SessionEventListener): () => void {
    this.sessionListeners.add(listener);
    return () => {
      this.sessionListeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const l of this.listeners) l(snap);
  }

  private emitWorld(ev: MultiplayerWorldEvent): void {
    for (const l of this.worldListeners) l(ev);
  }

  private emitSession(ev: MultiplayerSessionEvent): void {
    for (const l of this.sessionListeners) l(ev);
  }

  public setPlayerName(name: string): void {
    const cleaned = name.replace(/[<>]/g, '').trim().slice(0, 20);
    this.playerName = cleaned || 'Spider-Héros';
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, this.playerName);
    } catch {
      // Ignore
    }
    if (this.room) {
      this.sendIfConnected({ type: 'room:profile', name: this.playerName });
    }
    this.emit();
  }

  public clearError(): void {
    if (this.error !== null) {
      this.error = null;
      this.emit();
    }
  }

  public getInviteUrl(code?: string): string {
    const roomCode = code ?? this.room?.code ?? '';
    const url = new URL(window.location.href);
    if (roomCode) {
      url.searchParams.set('join', roomCode);
    } else {
      url.searchParams.delete('join');
    }
    return url.toString();
  }

  // ==================== PEERJS WEBRTC P2P TRANSPORT ====================

  private cleanupP2P(): void {
    if (this.p2pConnectTimer !== null) {
      window.clearTimeout(this.p2pConnectTimer);
      this.p2pConnectTimer = null;
    }
    if (this.p2pHostRoom) {
      for (const p of this.p2pHostRoom.players.values()) {
        if (p.conn) {
          try {
            p.conn.close();
          } catch {
            // Ignore
          }
        }
      }
      this.p2pHostRoom = null;
    }
    if (this.p2pHostConn) {
      try {
        this.p2pHostConn.close();
      } catch {
        // Ignore
      }
      this.p2pHostConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
  }

  private createFreshP2PWorld(): P2PHostWorld {
    return {
      defeatedEnemies: new Set(),
      collectedPickups: new Set(),
      activatedCheckpoints: new Set(),
      bossHp: null,
      bossMaxHp: null,
      bossDefeated: false,
    };
  }

  private serializeP2PWorld(w: P2PHostWorld): WorldInitPayload {
    return {
      defeatedEnemies: Array.from(w.defeatedEnemies),
      collectedPickups: Array.from(w.collectedPickups),
      activatedCheckpoints: Array.from(w.activatedCheckpoints),
      bossHp: w.bossHp,
      bossMaxHp: w.bossMaxHp,
      bossDefeated: w.bossDefeated,
    };
  }

  private serializeP2PRoom(room: P2PHostRoom): MultiplayerRoomSnapshot {
    return {
      code: room.code,
      hostId: room.hostId,
      levelId: room.levelId,
      status: room.status,
      maxPlayers: MAX_PLAYERS,
      players: Array.from(room.players.values()).map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        isHost: p.id === room.hostId,
        ready: p.ready,
        suitId: p.suitId,
        mountId: p.mountId,
        backpackId: p.backpackId,
        hp: p.hp,
        maxHp: p.maxHp,
        score: p.score,
        tokens: p.tokens,
        finished: p.finished,
      })),
    };
  }

  private pickP2PColor(room: P2PHostRoom): string {
    const used = new Set(Array.from(room.players.values()).map((p) => p.color));
    for (const c of PLAYER_COLORS) {
      if (!used.has(c)) return c;
    }
    return PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];
  }

  private p2pHostBroadcast(payload: Record<string, unknown>, excludePlayerId?: string): void {
    const room = this.p2pHostRoom;
    if (!room) return;
    for (const p of room.players.values()) {
      if (excludePlayerId && p.id === excludePlayerId) continue;
      if (p.conn) {
        if (p.conn.open) {
          try {
            p.conn.send(payload);
          } catch {
            // Ignore transient send errors
          }
        }
      } else {
        // Local host player
        this.handleMessage(payload);
      }
    }
  }

  private handleP2PHostMessage(senderId: string, msg: Record<string, unknown>): void {
    const room = this.p2pHostRoom;
    if (!room) return;
    const sender = room.players.get(senderId);
    const type = String(msg.type ?? '');

    if (!sender) return;

    if (type === 'room:leave') {
      if (senderId === room.hostId) {
        this.leaveRoom();
      } else {
        room.players.delete(senderId);
        if (sender.conn) {
          try {
            sender.conn.close();
          } catch {
            // Ignore
          }
        }
        this.p2pHostBroadcast({ type: 'player:left', playerId: senderId });
        this.p2pHostBroadcast({ type: 'room:update', room: this.serializeP2PRoom(room) });
      }
      return;
    }

    if (type === 'room:profile') {
      if (typeof msg.name === 'string') {
        const cleaned = msg.name.replace(/[<>]/g, '').trim().slice(0, 20);
        if (cleaned) sender.name = cleaned;
      }
      if (typeof msg.suitId === 'string') sender.suitId = msg.suitId as SuitId;
      if (typeof msg.mountId === 'string') sender.mountId = msg.mountId as MountId;
      if (typeof msg.backpackId === 'string') sender.backpackId = msg.backpackId as BackpackId;
      if (typeof msg.ready === 'boolean') sender.ready = msg.ready;
      this.p2pHostBroadcast({ type: 'room:update', room: this.serializeP2PRoom(room) });
      return;
    }

    if (type === 'room:level') {
      if (senderId !== room.hostId) return;
      const lvl = Math.max(1, Math.min(90, Number(msg.levelId) || 1));
      room.levelId = lvl;
      this.p2pHostBroadcast({ type: 'room:update', room: this.serializeP2PRoom(room) });
      return;
    }

    if (type === 'room:start') {
      if (senderId !== room.hostId) return;
      if (msg.levelId !== undefined) {
        room.levelId = Math.max(1, Math.min(90, Number(msg.levelId) || room.levelId));
      }
      room.status = 'playing';
      room.world = this.createFreshP2PWorld();
      for (const p of room.players.values()) {
        p.finished = false;
        p.score = 0;
        p.tokens = 0;
      }
      this.p2pHostBroadcast({
        type: 'room:start',
        levelId: room.levelId,
        room: this.serializeP2PRoom(room),
        world: this.serializeP2PWorld(room.world),
      });
      return;
    }

    if (type === 'room:lobby') {
      if (senderId !== room.hostId) return;
      room.status = 'lobby';
      room.world = this.createFreshP2PWorld();
      for (const p of room.players.values()) {
        p.finished = false;
        p.ready = p.id === room.hostId;
      }
      this.p2pHostBroadcast({
        type: 'room:lobby',
        room: this.serializeP2PRoom(room),
      });
      return;
    }

    if (type === 'chat:send') {
      const text = String(msg.text ?? '').replace(/[<>]/g, '').trim().slice(0, 120);
      if (!text) return;
      const chatMsg: MultiplayerChatMessage = {
        id: generateId('msg'),
        playerId: sender.id,
        name: sender.name,
        color: sender.color,
        text,
        ts: Date.now(),
      };
      this.p2pHostBroadcast({ type: 'chat:message', message: chatMsg });
      return;
    }

    if (type === 'player:state') {
      sender.hp = Math.max(0, Number(msg.hp) || 0);
      sender.maxHp = Math.max(1, Number(msg.maxHp) || 5);
      sender.score = Math.max(0, Number(msg.score) || 0);
      sender.tokens = Math.max(0, Number(msg.tokens) || 0);
      if (typeof msg.suitId === 'string') sender.suitId = msg.suitId as SuitId;
      if (typeof msg.mountId === 'string') sender.mountId = msg.mountId as MountId;
      if (typeof msg.backpackId === 'string') sender.backpackId = msg.backpackId as BackpackId;

      this.p2pHostBroadcast(
        {
          type: 'player:state',
          player: {
            id: sender.id,
            name: sender.name,
            color: sender.color,
            isHost: sender.id === room.hostId,
            suitId: sender.suitId,
            mountId: sender.mountId,
            backpackId: sender.backpackId,
            x: Number(msg.x) || 0,
            y: Number(msg.y) || 0,
            vx: Number(msg.vx) || 0,
            vy: Number(msg.vy) || 0,
            facing: msg.facing === -1 ? -1 : 1,
            crouching: Boolean(msg.crouching),
            hp: sender.hp,
            maxHp: sender.maxHp,
            score: sender.score,
            tokens: sender.tokens,
            swingX: typeof msg.swingX === 'number' ? msg.swingX : null,
            swingY: typeof msg.swingY === 'number' ? msg.swingY : null,
            attackTimer: Number(msg.attackTimer) || 0,
            shootCooldown: Number(msg.shootCooldown) || 0,
            dead: Boolean(msg.dead),
            finished: sender.finished,
          },
        },
        sender.id
      );
      return;
    }

    if (type === 'world:enemyHit') {
      const enemyId = String(msg.enemyId ?? '');
      if (!enemyId) return;
      const killed = Boolean(msg.killed);
      if (killed) room.world.defeatedEnemies.add(enemyId);
      this.p2pHostBroadcast(
        {
          type: 'world:enemyHit',
          enemyId,
          damage: Number(msg.damage) || 0,
          killed,
          by: sender.id,
        },
        sender.id
      );
      return;
    }

    if (type === 'world:bossHit') {
      const damage = Math.max(0, Number(msg.damage) || 0);
      const maxHp = Math.max(1, Number(msg.bossMaxHp) || room.world.bossMaxHp || 100);
      if (room.world.bossMaxHp === null) {
        room.world.bossMaxHp = maxHp;
        room.world.bossHp = maxHp;
      }
      if (!room.world.bossDefeated && room.world.bossHp !== null) {
        room.world.bossHp = Math.max(0, room.world.bossHp - damage);
        if (room.world.bossHp <= 0) {
          room.world.bossDefeated = true;
        }
        this.p2pHostBroadcast({
          type: 'world:bossSync',
          bossHp: room.world.bossHp,
          bossMaxHp: room.world.bossMaxHp,
          bossDefeated: room.world.bossDefeated,
          by: sender.id,
        });
      }
      return;
    }

    if (type === 'world:pickup') {
      const pickupId = String(msg.pickupId ?? '');
      if (!pickupId || room.world.collectedPickups.has(pickupId)) return;
      room.world.collectedPickups.add(pickupId);
      this.p2pHostBroadcast({ type: 'world:pickup', pickupId, by: sender.id }, sender.id);
      return;
    }

    if (type === 'world:checkpoint') {
      const checkpointId = String(msg.checkpointId ?? '');
      if (!checkpointId || room.world.activatedCheckpoints.has(checkpointId)) return;
      room.world.activatedCheckpoints.add(checkpointId);
      this.p2pHostBroadcast({ type: 'world:checkpoint', checkpointId, by: sender.id }, sender.id);
      return;
    }

    if (type === 'world:webshot') {
      this.p2pHostBroadcast(
        {
          type: 'world:webshot',
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          vx: Number(msg.vx) || 0,
          vy: Number(msg.vy) || 0,
          suitId: sender.suitId,
          by: sender.id,
        },
        sender.id
      );
      return;
    }

    if (type === 'world:levelComplete') {
      sender.finished = true;
      sender.score = Math.max(sender.score, Number(msg.score) || 0);
      sender.tokens = Math.max(sender.tokens, Number(msg.tokens) || 0);
      this.p2pHostBroadcast({
        type: 'world:playerFinished',
        playerId: sender.id,
        name: sender.name,
        score: sender.score,
        time: Number(msg.time) || 0,
      });
      this.p2pHostBroadcast({ type: 'room:update', room: this.serializeP2PRoom(room) });
    }
  }

  private startP2PHostRoom(
    suitId: SuitId,
    mountId: MountId,
    backpackId: BackpackId,
    levelId: number,
    attempt = 0
  ): void {
    this.cleanupP2P();
    this.manualDisconnect = false;
    this.connectionStatus = 'connecting';
    this.error = null;
    this.emit();

    const code = generateRoomCode();
    const peerId = `${P2P_PREFIX}${code}`;

    let peer: Peer;
    try {
      peer = new Peer(peerId, { debug: 0 });
    } catch {
      this.connectionStatus = 'disconnected';
      this.error = 'Impossible d’initialiser la connexion multijoueur P2P.';
      this.emit();
      return;
    }
    this.peer = peer;

    this.p2pConnectTimer = window.setTimeout(() => {
      if (this.peer === peer && this.connectionStatus === 'connecting') {
        this.cleanupP2P();
        this.connectionStatus = 'disconnected';
        this.error = 'Délai dépassé lors de la création du salon. Réessaie dans un instant.';
        this.emit();
      }
    }, 10000);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      if (this.p2pConnectTimer !== null) {
        window.clearTimeout(this.p2pConnectTimer);
        this.p2pConnectTimer = null;
      }

      const hostId = generateId('p');
      const hostPlayer: P2PHostPlayer = {
        id: hostId,
        name: this.playerName,
        color: PLAYER_COLORS[0],
        isHost: true,
        ready: true,
        suitId,
        mountId,
        backpackId,
        hp: 5,
        maxHp: 5,
        score: 0,
        tokens: 0,
        finished: false,
        conn: null,
      };

      const room: P2PHostRoom = {
        code,
        hostId,
        levelId: Math.max(1, Math.min(90, Number(levelId) || 1)),
        status: 'lobby',
        players: new Map([[hostId, hostPlayer]]),
        world: this.createFreshP2PWorld(),
      };
      this.p2pHostRoom = room;
      this.connectionStatus = 'connected';

      this.handleMessage({
        type: 'room:joined',
        playerId: hostId,
        room: this.serializeP2PRoom(room),
        world: this.serializeP2PWorld(room.world),
      });
    });

    peer.on('connection', (conn) => {
      if (this.peer !== peer || !this.p2pHostRoom) {
        try {
          conn.close();
        } catch {
          // Ignore
        }
        return;
      }

      let guestId: string | null = null;

      conn.on('data', (raw) => {
        const msg = raw as Record<string, unknown>;
        if (!msg || typeof msg.type !== 'string' || !this.p2pHostRoom) return;

        if (msg.type === 'room:join') {
          const room = this.p2pHostRoom;
          if (room.players.size >= MAX_PLAYERS) {
            try {
              conn.send({
                type: 'room:error',
                message: `Cette session est complète (${MAX_PLAYERS}/${MAX_PLAYERS} joueurs).`,
              });
            } catch {
              // Ignore
            }
            window.setTimeout(() => {
              try {
                conn.close();
              } catch {
                // Ignore
              }
            }, 150);
            return;
          }

          guestId = generateId('p');
          const cleanedName =
            String(msg.name ?? '')
              .replace(/[<>]/g, '')
              .trim()
              .slice(0, 20) || 'Spider-Allié';
          const guest: P2PHostPlayer = {
            id: guestId,
            name: cleanedName,
            color: this.pickP2PColor(room),
            isHost: false,
            ready: false,
            suitId: (msg.suitId as SuitId) || 'classic',
            mountId: (msg.mountId as MountId) || 'none',
            backpackId: (msg.backpackId as BackpackId) || 'none',
            hp: 5,
            maxHp: 5,
            score: 0,
            tokens: 0,
            finished: false,
            conn,
          };
          room.players.set(guestId, guest);

          try {
            conn.send({
              type: 'room:joined',
              playerId: guestId,
              room: this.serializeP2PRoom(room),
              world: this.serializeP2PWorld(room.world),
            });
          } catch {
            // Ignore
          }
          this.p2pHostBroadcast({ type: 'room:update', room: this.serializeP2PRoom(room) });
          return;
        }

        if (guestId) {
          this.handleP2PHostMessage(guestId, msg);
        }
      });

      const handleGuestGone = () => {
        if (!guestId || !this.p2pHostRoom) return;
        const room = this.p2pHostRoom;
        if (!room.players.has(guestId)) return;
        room.players.delete(guestId);
        this.p2pHostBroadcast({ type: 'player:left', playerId: guestId });
        this.p2pHostBroadcast({ type: 'room:update', room: this.serializeP2PRoom(room) });
      };

      conn.on('close', handleGuestGone);
      conn.on('error', handleGuestGone);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      const errType = (err as { type?: string })?.type ?? '';
      if (errType === 'unavailable-id' && attempt < 4) {
        this.startP2PHostRoom(suitId, mountId, backpackId, levelId, attempt + 1);
        return;
      }
      if (this.p2pConnectTimer !== null) {
        window.clearTimeout(this.p2pConnectTimer);
        this.p2pConnectTimer = null;
      }
      this.cleanupP2P();
      this.connectionStatus = 'disconnected';
      this.room = null;
      this.playerId = null;
      this.remotePlayers.clear();
      this.error = 'Impossible de créer le salon multijoueur. Vérifie ta connexion internet et réessaie.';
      this.emit();
    });
  }

  private joinP2PRoom(
    code: string,
    suitId: SuitId,
    mountId: MountId,
    backpackId: BackpackId
  ): void {
    this.cleanupP2P();
    this.manualDisconnect = false;
    this.connectionStatus = 'connecting';
    this.error = null;
    this.emit();

    let peer: Peer;
    try {
      peer = new Peer({ debug: 0 });
    } catch {
      this.connectionStatus = 'disconnected';
      this.error = 'Impossible d’initialiser la connexion multijoueur P2P.';
      this.emit();
      return;
    }
    this.peer = peer;

    this.p2pConnectTimer = window.setTimeout(() => {
      if (this.peer === peer && !this.room) {
        this.cleanupP2P();
        this.connectionStatus = 'disconnected';
        this.error = `Session « ${code} » introuvable ou expirée. Vérifie le code avec l’hôte.`;
        this.emit();
      }
    }, 10000);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(`${P2P_PREFIX}${code}`, { reliable: true });
      this.p2pHostConn = conn;

      conn.on('open', () => {
        if (this.peer !== peer) return;
        this.connectionStatus = 'connected';
        conn.send({
          type: 'room:join',
          code,
          name: this.playerName,
          suitId,
          mountId,
          backpackId,
        });
      });

      conn.on('data', (raw) => {
        if (this.peer !== peer) return;
        const msg = raw as Record<string, unknown>;
        if (!msg || typeof msg.type !== 'string') return;
        if (msg.type === 'room:joined' && this.p2pConnectTimer !== null) {
          window.clearTimeout(this.p2pConnectTimer);
          this.p2pConnectTimer = null;
        }
        this.handleMessage(msg);
      });

      conn.on('close', () => {
        if (this.peer !== peer) return;
        const wasInRoom = this.room !== null;
        this.cleanupP2P();
        this.connectionStatus = 'disconnected';
        this.room = null;
        this.playerId = null;
        this.remotePlayers.clear();
        if (wasInRoom && !this.manualDisconnect) {
          this.error = 'L’hôte a quitté la session multijoueur.';
        }
        this.emit();
      });

      conn.on('error', () => {
        if (this.peer !== peer) return;
        this.cleanupP2P();
        this.connectionStatus = 'disconnected';
        this.room = null;
        this.playerId = null;
        this.remotePlayers.clear();
        this.error = `Impossible de rejoindre la session « ${code} ».`;
        this.emit();
      });
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      const errType = (err as { type?: string })?.type ?? '';
      if (this.p2pConnectTimer !== null) {
        window.clearTimeout(this.p2pConnectTimer);
        this.p2pConnectTimer = null;
      }
      this.cleanupP2P();
      this.connectionStatus = 'disconnected';
      this.room = null;
      this.playerId = null;
      this.remotePlayers.clear();
      this.error =
        errType === 'peer-unavailable'
          ? `Aucune session trouvée avec le code « ${code} ».`
          : 'Impossible de se connecter au salon multijoueur.';
      this.emit();
    });
  }

  // ==================== WEBSOCKET TRANSPORT (NODE/EXPRESS) ====================

  private ensureSocket(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.manualDisconnect = false;
    this.connectionStatus = 'connecting';
    this.emit();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this.fallbackToP2P();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      this.connectionStatus = 'connected';
      this.error = null;
      const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
      for (const payload of queued) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(payload));
        }
      }
      this.emit();
    };

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;
      this.handleMessage(msg);
    };

    ws.onerror = () => {
      if (this.connectionStatus === 'connecting' && !this.wsFallbackUsed) {
        this.fallbackToP2P();
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      if (this.transport === 'p2p') return;
      const wasInRoom = this.room !== null;
      this.connectionStatus = 'disconnected';
      this.room = null;
      this.playerId = null;
      this.remotePlayers.clear();
      if (wasInRoom && !this.manualDisconnect) {
        this.error = 'Connexion au salon multijoueur perdue.';
      }
      this.emit();
    };
  }

  private fallbackToP2P(): void {
    this.wsFallbackUsed = true;
    this.transport = 'p2p';
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
    const first = queued[0];
    if (!first) {
      this.connectionStatus = 'disconnected';
      this.emit();
      return;
    }
    if (first.type === 'room:create') {
      this.startP2PHostRoom(
        (first.suitId as SuitId) || 'classic',
        (first.mountId as MountId) || 'none',
        (first.backpackId as BackpackId) || 'none',
        Number(first.levelId) || 1
      );
    } else if (first.type === 'room:join') {
      this.joinP2PRoom(
        String(first.code ?? ''),
        (first.suitId as SuitId) || 'classic',
        (first.mountId as MountId) || 'none',
        (first.backpackId as BackpackId) || 'none'
      );
    }
  }

  private sendWs(payload: Record<string, unknown>): void {
    this.ensureSocket();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    } else {
      this.pendingQueue.push(payload);
    }
  }

  private sendIfConnected(payload: Record<string, unknown>): void {
    if (!this.room) return;
    if (this.transport === 'p2p') {
      if (this.p2pHostRoom && this.playerId) {
        this.handleP2PHostMessage(this.playerId, payload);
      } else if (this.p2pHostConn && this.p2pHostConn.open) {
        try {
          this.p2pHostConn.send(payload);
        } catch {
          // Ignore transient send error
        }
      }
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  // ==================== SHARED MESSAGE HANDLER ====================

  private handleMessage(msg: Record<string, unknown>): void {
    const type = msg.type as string;

    if (type === 'room:error') {
      this.error = typeof msg.message === 'string' ? msg.message : 'Erreur multijoueur.';
      this.emit();
      return;
    }

    if (type === 'room:joined') {
      this.playerId = String(msg.playerId ?? '');
      this.room = msg.room as MultiplayerRoomSnapshot;
      this.chat = [];
      this.error = null;
      this.remotePlayers.clear();
      if (msg.world) {
        this.latestWorldInit = msg.world as WorldInitPayload;
        this.emitWorld({ type: 'world:init', world: this.latestWorldInit });
      }
      this.syncRemoteRosterFromRoom();
      this.emit();

      // If joining a room that is already playing, jump right into the match!
      if (this.room.status === 'playing') {
        this.emitSession({ type: 'room:start', levelId: this.room.levelId, room: this.room });
      }
      return;
    }

    if (type === 'room:update') {
      this.room = msg.room as MultiplayerRoomSnapshot;
      this.syncRemoteRosterFromRoom();
      this.emit();
      return;
    }

    if (type === 'room:left') {
      this.room = null;
      this.playerId = null;
      this.chat = [];
      this.remotePlayers.clear();
      this.emit();
      return;
    }

    if (type === 'room:start') {
      this.room = msg.room as MultiplayerRoomSnapshot;
      this.remotePlayers.clear();
      if (msg.world) {
        this.latestWorldInit = msg.world as WorldInitPayload;
      }
      this.syncRemoteRosterFromRoom();
      this.emit();
      this.emitSession({
        type: 'room:start',
        levelId: Number(msg.levelId) || this.room.levelId,
        room: this.room,
      });
      return;
    }

    if (type === 'room:lobby') {
      this.room = msg.room as MultiplayerRoomSnapshot;
      this.remotePlayers.clear();
      this.syncRemoteRosterFromRoom();
      this.emit();
      this.emitSession({ type: 'room:lobby', room: this.room });
      return;
    }

    if (type === 'chat:message') {
      const m = msg.message as MultiplayerChatMessage;
      if (m) {
        this.chat = [...this.chat.slice(-39), m];
        this.emit();
      }
      return;
    }

    if (type === 'player:left') {
      const pid = String(msg.playerId ?? '');
      this.remotePlayers.delete(pid);
      return;
    }

    if (type === 'player:state') {
      const p = msg.player as Partial<RemotePlayerState> & { id: string };
      if (!p || !p.id || p.id === this.playerId) return;
      const existing = this.remotePlayers.get(p.id);
      if (existing) {
        existing.name = p.name ?? existing.name;
        existing.color = p.color ?? existing.color;
        existing.isHost = Boolean(p.isHost);
        existing.suitId = (p.suitId as SuitId) ?? existing.suitId;
        existing.mountId = (p.mountId as MountId) ?? existing.mountId;
        existing.backpackId = (p.backpackId as BackpackId) ?? existing.backpackId;
        existing.targetX = p.x ?? existing.targetX;
        existing.targetY = p.y ?? existing.targetY;
        if (Math.hypot(existing.targetX - existing.x, existing.targetY - existing.y) > 360) {
          existing.x = existing.targetX;
          existing.y = existing.targetY;
        }
        existing.vx = p.vx ?? 0;
        existing.vy = p.vy ?? 0;
        existing.facing = p.facing === -1 ? -1 : 1;
        existing.crouching = Boolean(p.crouching);
        existing.hp = p.hp ?? existing.hp;
        existing.maxHp = p.maxHp ?? existing.maxHp;
        existing.score = p.score ?? existing.score;
        existing.tokens = p.tokens ?? existing.tokens;
        existing.swingX = p.swingX ?? null;
        existing.swingY = p.swingY ?? null;
        existing.attackTimer = p.attackTimer ?? 0;
        existing.shootCooldown = p.shootCooldown ?? 0;
        existing.dead = Boolean(p.dead);
        existing.finished = Boolean(p.finished);
      } else {
        this.remotePlayers.set(p.id, {
          id: p.id,
          name: p.name ?? 'Spider-Allié',
          color: p.color ?? '#38bdf8',
          isHost: Boolean(p.isHost),
          suitId: (p.suitId as SuitId) ?? 'classic',
          mountId: (p.mountId as MountId) ?? 'none',
          backpackId: (p.backpackId as BackpackId) ?? 'none',
          x: p.x ?? 120,
          y: p.y ?? 300,
          targetX: p.x ?? 120,
          targetY: p.y ?? 300,
          vx: p.vx ?? 0,
          vy: p.vy ?? 0,
          facing: p.facing === -1 ? -1 : 1,
          crouching: Boolean(p.crouching),
          hp: p.hp ?? 5,
          maxHp: p.maxHp ?? 5,
          score: p.score ?? 0,
          tokens: p.tokens ?? 0,
          swingX: p.swingX ?? null,
          swingY: p.swingY ?? null,
          attackTimer: p.attackTimer ?? 0,
          shootCooldown: p.shootCooldown ?? 0,
          dead: Boolean(p.dead),
          finished: Boolean(p.finished),
          animTime: 0,
        });
      }
      return;
    }

    if (type === 'world:enemyHit') {
      this.emitWorld({
        type: 'world:enemyHit',
        enemyId: String(msg.enemyId ?? ''),
        damage: Number(msg.damage) || 0,
        killed: Boolean(msg.killed),
      });
      return;
    }

    if (type === 'world:bossSync') {
      this.emitWorld({
        type: 'world:bossSync',
        bossHp: Number(msg.bossHp) || 0,
        bossMaxHp: Number(msg.bossMaxHp) || 100,
        bossDefeated: Boolean(msg.bossDefeated),
      });
      return;
    }

    if (type === 'world:pickup') {
      this.emitWorld({
        type: 'world:pickup',
        pickupId: String(msg.pickupId ?? ''),
      });
      return;
    }

    if (type === 'world:checkpoint') {
      this.emitWorld({
        type: 'world:checkpoint',
        checkpointId: String(msg.checkpointId ?? ''),
      });
      return;
    }

    if (type === 'world:webshot') {
      this.emitWorld({
        type: 'world:webshot',
        x: Number(msg.x) || 0,
        y: Number(msg.y) || 0,
        vx: Number(msg.vx) || 0,
        vy: Number(msg.vy) || 0,
        suitId: (msg.suitId as SuitId) || 'classic',
      });
      return;
    }

    if (type === 'world:playerFinished') {
      this.emitWorld({
        type: 'world:playerFinished',
        playerId: String(msg.playerId ?? ''),
        name: String(msg.name ?? 'Allié'),
        score: Number(msg.score) || 0,
      });
    }
  }

  private syncRemoteRosterFromRoom(): void {
    if (!this.room) {
      this.remotePlayers.clear();
      return;
    }
    const validIds = new Set<string>();
    for (const p of this.room.players) {
      if (p.id === this.playerId) continue;
      validIds.add(p.id);
      const existing = this.remotePlayers.get(p.id);
      if (existing) {
        existing.name = p.name;
        existing.color = p.color;
        existing.isHost = p.isHost;
        existing.suitId = p.suitId;
        existing.mountId = p.mountId;
        existing.backpackId = p.backpackId;
        existing.finished = p.finished;
      }
    }
    for (const id of Array.from(this.remotePlayers.keys())) {
      if (!validIds.has(id)) {
        this.remotePlayers.delete(id);
      }
    }
  }

  // ==================== PUBLIC ROOM ACTIONS ====================

  public createRoom(
    name: string,
    suitId: SuitId,
    mountId: MountId,
    backpackId: BackpackId,
    levelId: number
  ): void {
    this.setPlayerName(name);
    this.error = null;
    this.emit();

    if (this.transport === 'p2p') {
      this.startP2PHostRoom(suitId, mountId, backpackId, levelId);
      return;
    }

    this.sendWs({
      type: 'room:create',
      name: this.playerName,
      suitId,
      mountId,
      backpackId,
      levelId,
    });
  }

  public joinRoom(
    code: string,
    name: string,
    suitId: SuitId,
    mountId: MountId,
    backpackId: BackpackId
  ): void {
    const cleaned = code.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
    if (cleaned.length < 4) {
      this.error = 'Entre un code de session valide (6 caractères).';
      this.emit();
      return;
    }
    this.setPlayerName(name);
    this.error = null;
    this.emit();

    if (this.transport === 'p2p') {
      this.joinP2PRoom(cleaned, suitId, mountId, backpackId);
      return;
    }

    this.sendWs({
      type: 'room:join',
      code: cleaned,
      name: this.playerName,
      suitId,
      mountId,
      backpackId,
    });
  }

  public leaveRoom(): void {
    this.manualDisconnect = true;
    if (this.transport === 'p2p') {
      if (this.p2pHostConn && this.p2pHostConn.open) {
        try {
          this.p2pHostConn.send({ type: 'room:leave' });
        } catch {
          // Ignore
        }
      }
      this.cleanupP2P();
      this.connectionStatus = 'disconnected';
    } else if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
    this.room = null;
    this.playerId = null;
    this.chat = [];
    this.remotePlayers.clear();
    this.error = null;
    this.emit();
  }

  public setRoomLevel(levelId: number): void {
    this.sendIfConnected({ type: 'room:level', levelId });
  }

  public setReady(ready: boolean): void {
    this.sendIfConnected({ type: 'room:profile', ready });
  }

  public syncEquipment(suitId: SuitId, mountId: MountId, backpackId: BackpackId): void {
    this.sendIfConnected({ type: 'room:profile', suitId, mountId, backpackId });
  }

  public startMatch(levelId?: number): void {
    this.sendIfConnected({ type: 'room:start', levelId });
  }

  public returnToLobby(): void {
    this.sendIfConnected({ type: 'room:lobby' });
  }

  public sendChat(text: string): void {
    const cleaned = text.trim().slice(0, 120);
    if (!cleaned) return;
    this.sendIfConnected({ type: 'chat:send', text: cleaned });
  }

  // High-frequency gameplay telemetry
  public sendPlayerState(state: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    crouching: boolean;
    hp: number;
    maxHp: number;
    score: number;
    tokens: number;
    swingX: number | null;
    swingY: number | null;
    attackTimer: number;
    shootCooldown: number;
    dead: boolean;
    suitId: SuitId;
    mountId: MountId;
    backpackId: BackpackId;
  }): void {
    this.sendIfConnected({ type: 'player:state', ...state });
  }

  public sendEnemyHit(enemyId: string, damage: number, killed: boolean): void {
    this.sendIfConnected({ type: 'world:enemyHit', enemyId, damage, killed });
  }

  public sendBossHit(damage: number, bossMaxHp: number): void {
    this.sendIfConnected({ type: 'world:bossHit', damage, bossMaxHp });
  }

  public sendPickup(pickupId: string): void {
    this.sendIfConnected({ type: 'world:pickup', pickupId });
  }

  public sendCheckpoint(checkpointId: string): void {
    this.sendIfConnected({ type: 'world:checkpoint', checkpointId });
  }

  public sendWebshot(x: number, y: number, vx: number, vy: number): void {
    this.sendIfConnected({ type: 'world:webshot', x, y, vx, vy });
  }

  public sendLevelComplete(score: number, tokens: number, time: number): void {
    this.sendIfConnected({ type: 'world:levelComplete', score, tokens, time });
  }
}

export const multiplayerClient = new MultiplayerClient();
