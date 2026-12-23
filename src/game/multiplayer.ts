import type {
  BackpackId,
  MountId,
  MultiplayerChatMessage,
  MultiplayerRoomSnapshot,
  RemotePlayerState,
  SuitId,
} from './types';

const NAME_STORAGE_KEY = 'spiderman_mp_name_v1';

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

function loadStoredName(): string {
  try {
    const raw = window.localStorage.getItem(NAME_STORAGE_KEY);
    if (raw && raw.trim().length > 0) return raw.trim().slice(0, 20);
  } catch {
    // Ignore storage issues
  }
  return `Spider-${Math.floor(100 + Math.random() * 900)}`;
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private connectionStatus: ConnectionStatus = 'disconnected';
  private playerId: string | null = null;
  private playerName: string = loadStoredName();
  private room: MultiplayerRoomSnapshot | null = null;
  private chat: MultiplayerChatMessage[] = [];
  private error: string | null = null;
  private pendingQueue: unknown[] = [];
  private latestWorldInit: WorldInitPayload | null = null;

  /** High-frequency remote player map read directly by GameEngine (no React churn) */
  private remotePlayers = new Map<string, RemotePlayerState>();

  private listeners = new Set<SnapshotListener>();
  private worldListeners = new Set<WorldEventListener>();
  private sessionListeners = new Set<SessionEventListener>();
  private reconnectTimer: number | null = null;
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
      this.send({ type: 'room:profile', name: this.playerName });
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

  private ensureSocket(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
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
      this.connectionStatus = 'disconnected';
      this.error = 'Serveur multijoueur indisponible sur cet hébergement statique.';
      this.emit();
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
      if (this.connectionStatus === 'connecting') {
        this.error = 'Impossible de se connecter au serveur multijoueur.';
        this.emit();
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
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

  private send(payload: unknown): void {
    this.ensureSocket();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    } else {
      this.pendingQueue.push(payload);
    }
  }

  private sendIfConnected(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.room) {
      this.ws.send(JSON.stringify(payload));
    }
  }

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
        // Snap if teleported far (respawn / level start)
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

  // Public room actions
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
    this.send({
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
    this.send({
      type: 'room:join',
      code: cleaned,
      name: this.playerName,
      suitId,
      mountId,
      backpackId,
    });
  }

  public leaveRoom(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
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
