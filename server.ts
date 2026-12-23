import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_PLAYERS = 5;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PLAYER_COLORS = ['#f43f5e', '#38bdf8', '#facc15', '#34d399', '#c084fc'];

interface ServerPlayer {
  id: string;
  ws: WebSocket;
  name: string;
  color: string;
  ready: boolean;
  suitId: string;
  mountId: string;
  backpackId: string;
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
  finished: boolean;
  alivePing: boolean;
}

interface ServerRoom {
  code: string;
  hostId: string;
  levelId: number;
  status: 'lobby' | 'playing';
  players: Map<string, ServerPlayer>;
  defeatedEnemies: Set<string>;
  collectedPickups: Set<string>;
  activatedCheckpoints: Set<string>;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossDefeated: boolean;
  createdAt: number;
}

const rooms = new Map<string, ServerRoom>();
const clientToRoom = new Map<WebSocket, { roomCode: string; playerId: string }>();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Spider-Héros';
  const cleaned = raw.replace(/[<>]/g, '').trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : 'Spider-Héros';
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function clampLevel(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(90, Math.floor(n)));
}

function sanitizeId(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  return cleaned.length > 0 ? cleaned : fallback;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function pickColor(room: ServerRoom): string {
  const used = new Set(Array.from(room.players.values()).map((p) => p.color));
  for (const c of PLAYER_COLORS) {
    if (!used.has(c)) return c;
  }
  return PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: ServerRoom) {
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
      ready: p.id === room.hostId ? true : p.ready,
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

function serializeWorldState(room: ServerRoom) {
  return {
    defeatedEnemies: Array.from(room.defeatedEnemies),
    collectedPickups: Array.from(room.collectedPickups),
    activatedCheckpoints: Array.from(room.activatedCheckpoints),
    bossHp: room.bossHp,
    bossMaxHp: room.bossMaxHp,
    bossDefeated: room.bossDefeated,
  };
}

function broadcastRoom(room: ServerRoom, payload: unknown, excludePlayerId?: string): void {
  const raw = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (excludePlayerId && p.id === excludePlayerId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(raw);
    }
  }
}

function removeClientFromCurrentRoom(ws: WebSocket): void {
  const binding = clientToRoom.get(ws);
  if (!binding) return;
  clientToRoom.delete(ws);

  const room = rooms.get(binding.roomCode);
  if (!room) return;

  room.players.delete(binding.playerId);

  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }

  // Automatic host migration if the host left
  if (room.hostId === binding.playerId) {
    const nextHost = room.players.values().next().value;
    if (nextHost) {
      room.hostId = nextHost.id;
      nextHost.ready = true;
    }
  }

  broadcastRoom(room, {
    type: 'room:update',
    room: serializeRoom(room),
  });
  broadcastRoom(room, {
    type: 'player:left',
    playerId: binding.playerId,
  });
}

function resetRunState(room: ServerRoom): void {
  room.defeatedEnemies.clear();
  room.collectedPickups.clear();
  room.activatedCheckpoints.clear();
  room.bossHp = null;
  room.bossMaxHp = null;
  room.bossDefeated = false;
  for (const p of room.players.values()) {
    p.x = 120;
    p.y = 300;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    p.crouching = false;
    p.score = 0;
    p.tokens = 0;
    p.swingX = null;
    p.swingY = null;
    p.attackTimer = 0;
    p.shootCooldown = 0;
    p.dead = false;
    p.finished = false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = sanitizeCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ exists: false });
      return;
    }
    res.json({
      exists: true,
      code: room.code,
      playerCount: room.players.size,
      maxPlayers: MAX_PLAYERS,
      status: room.status,
      levelId: room.levelId,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    ws.on('pong', () => {
      const binding = clientToRoom.get(ws);
      if (!binding) return;
      const room = rooms.get(binding.roomCode);
      const player = room?.players.get(binding.playerId);
      if (player) player.alivePing = true;
    });

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawBuf));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      const type = msg.type;

      if (type === 'room:create') {
        removeClientFromCurrentRoom(ws);
        const code = generateRoomCode();
        const playerId = crypto.randomUUID().slice(0, 12);
        const levelId = clampLevel(msg.levelId ?? 1);
        const room: ServerRoom = {
          code,
          hostId: playerId,
          levelId,
          status: 'lobby',
          players: new Map(),
          defeatedEnemies: new Set(),
          collectedPickups: new Set(),
          activatedCheckpoints: new Set(),
          bossHp: null,
          bossMaxHp: null,
          bossDefeated: false,
          createdAt: Date.now(),
        };

        const player: ServerPlayer = {
          id: playerId,
          ws,
          name: sanitizeName(msg.name),
          color: PLAYER_COLORS[0],
          ready: true,
          suitId: sanitizeId(msg.suitId, 'classic'),
          mountId: sanitizeId(msg.mountId, 'none'),
          backpackId: sanitizeId(msg.backpackId, 'none'),
          x: 120,
          y: 300,
          vx: 0,
          vy: 0,
          facing: 1,
          crouching: false,
          hp: 5,
          maxHp: 5,
          score: 0,
          tokens: 0,
          swingX: null,
          swingY: null,
          attackTimer: 0,
          shootCooldown: 0,
          dead: false,
          finished: false,
          alivePing: true,
        };

        room.players.set(playerId, player);
        rooms.set(code, room);
        clientToRoom.set(ws, { roomCode: code, playerId });

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          room: serializeRoom(room),
          world: serializeWorldState(room),
        });
        return;
      }

      if (type === 'room:join') {
        const code = sanitizeCode(msg.code);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, {
            type: 'room:error',
            message: `Session « ${code || '?'} » introuvable. Vérifie le code partagé par l’hôte.`,
          });
          return;
        }
        if (room.players.size >= MAX_PLAYERS) {
          sendJson(ws, {
            type: 'room:error',
            message: `Cette session est complète (${MAX_PLAYERS}/${MAX_PLAYERS} joueurs).`,
          });
          return;
        }

        removeClientFromCurrentRoom(ws);
        const playerId = crypto.randomUUID().slice(0, 12);
        const player: ServerPlayer = {
          id: playerId,
          ws,
          name: sanitizeName(msg.name),
          color: pickColor(room),
          ready: false,
          suitId: sanitizeId(msg.suitId, 'classic'),
          mountId: sanitizeId(msg.mountId, 'none'),
          backpackId: sanitizeId(msg.backpackId, 'none'),
          x: 120,
          y: 300,
          vx: 0,
          vy: 0,
          facing: 1,
          crouching: false,
          hp: 5,
          maxHp: 5,
          score: 0,
          tokens: 0,
          swingX: null,
          swingY: null,
          attackTimer: 0,
          shootCooldown: 0,
          dead: false,
          finished: false,
          alivePing: true,
        };

        room.players.set(playerId, player);
        clientToRoom.set(ws, { roomCode: code, playerId });

        const snap = serializeRoom(room);
        sendJson(ws, {
          type: 'room:joined',
          playerId,
          room: snap,
          world: serializeWorldState(room),
        });
        broadcastRoom(room, { type: 'room:update', room: snap }, playerId);
        return;
      }

      if (type === 'room:leave') {
        removeClientFromCurrentRoom(ws);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      // All remaining events require active room membership
      const binding = clientToRoom.get(ws);
      if (!binding) return;
      const room = rooms.get(binding.roomCode);
      if (!room) return;
      const player = room.players.get(binding.playerId);
      if (!player) return;

      if (type === 'room:profile') {
        if (typeof msg.name === 'string') player.name = sanitizeName(msg.name);
        if (typeof msg.suitId === 'string') player.suitId = sanitizeId(msg.suitId, player.suitId);
        if (typeof msg.mountId === 'string') player.mountId = sanitizeId(msg.mountId, player.mountId);
        if (typeof msg.backpackId === 'string')
          player.backpackId = sanitizeId(msg.backpackId, player.backpackId);
        if (typeof msg.ready === 'boolean') player.ready = msg.ready;
        broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:level') {
        if (room.hostId !== player.id) return;
        room.levelId = clampLevel(msg.levelId);
        broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:start') {
        if (room.hostId !== player.id) return;
        if (msg.levelId !== undefined) {
          room.levelId = clampLevel(msg.levelId);
        }
        room.status = 'playing';
        resetRunState(room);
        broadcastRoom(room, {
          type: 'room:start',
          levelId: room.levelId,
          room: serializeRoom(room),
          world: serializeWorldState(room),
        });
        return;
      }

      if (type === 'room:lobby') {
        if (room.hostId !== player.id) return;
        room.status = 'lobby';
        for (const p of room.players.values()) {
          p.finished = false;
          if (p.id !== room.hostId) p.ready = false;
        }
        broadcastRoom(room, {
          type: 'room:lobby',
          room: serializeRoom(room),
        });
        return;
      }

      if (type === 'chat:send') {
        if (typeof msg.text !== 'string') return;
        const text = msg.text.replace(/[<>]/g, '').trim().slice(0, 120);
        if (!text) return;
        broadcastRoom(room, {
          type: 'chat:message',
          message: {
            id: crypto.randomUUID().slice(0, 10),
            playerId: player.id,
            name: player.name,
            color: player.color,
            text,
            ts: Date.now(),
          },
        });
        return;
      }

      if (type === 'player:state') {
        const x = Number(msg.x);
        const y = Number(msg.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        player.x = x;
        player.y = y;
        player.vx = Number.isFinite(Number(msg.vx)) ? Number(msg.vx) : 0;
        player.vy = Number.isFinite(Number(msg.vy)) ? Number(msg.vy) : 0;
        player.facing = msg.facing === -1 ? -1 : 1;
        player.crouching = Boolean(msg.crouching);
        player.hp = Number.isFinite(Number(msg.hp)) ? Math.max(0, Number(msg.hp)) : player.hp;
        player.maxHp = Number.isFinite(Number(msg.maxHp))
          ? Math.max(1, Number(msg.maxHp))
          : player.maxHp;
        player.score = Number.isFinite(Number(msg.score)) ? Math.max(0, Number(msg.score)) : player.score;
        player.tokens = Number.isFinite(Number(msg.tokens))
          ? Math.max(0, Number(msg.tokens))
          : player.tokens;
        player.swingX = Number.isFinite(Number(msg.swingX)) ? Number(msg.swingX) : null;
        player.swingY = Number.isFinite(Number(msg.swingY)) ? Number(msg.swingY) : null;
        player.attackTimer = Number.isFinite(Number(msg.attackTimer)) ? Number(msg.attackTimer) : 0;
        player.shootCooldown = Number.isFinite(Number(msg.shootCooldown))
          ? Number(msg.shootCooldown)
          : 0;
        player.dead = Boolean(msg.dead);
        if (typeof msg.suitId === 'string') player.suitId = sanitizeId(msg.suitId, player.suitId);
        if (typeof msg.mountId === 'string') player.mountId = sanitizeId(msg.mountId, player.mountId);
        if (typeof msg.backpackId === 'string')
          player.backpackId = sanitizeId(msg.backpackId, player.backpackId);

        broadcastRoom(
          room,
          {
            type: 'player:state',
            player: {
              id: player.id,
              name: player.name,
              color: player.color,
              isHost: player.id === room.hostId,
              suitId: player.suitId,
              mountId: player.mountId,
              backpackId: player.backpackId,
              x: player.x,
              y: player.y,
              vx: player.vx,
              vy: player.vy,
              facing: player.facing,
              crouching: player.crouching,
              hp: player.hp,
              maxHp: player.maxHp,
              score: player.score,
              tokens: player.tokens,
              swingX: player.swingX,
              swingY: player.swingY,
              attackTimer: player.attackTimer,
              shootCooldown: player.shootCooldown,
              dead: player.dead,
              finished: player.finished,
            },
          },
          player.id
        );
        return;
      }

      if (type === 'world:enemyHit') {
        const enemyId = typeof msg.enemyId === 'string' ? msg.enemyId.slice(0, 48) : '';
        if (!enemyId) return;
        const damage = Math.max(0, Math.min(200, Number(msg.damage) || 0));
        const killed = Boolean(msg.killed);
        if (killed) room.defeatedEnemies.add(enemyId);
        broadcastRoom(
          room,
          { type: 'world:enemyHit', enemyId, damage, killed, fromPlayerId: player.id },
          player.id
        );
        return;
      }

      if (type === 'world:bossHit') {
        const damage = Math.max(0, Math.min(200, Number(msg.damage) || 0));
        const maxHp = Math.max(50, Math.min(5000, Number(msg.bossMaxHp) || 100));
        if (room.bossHp === null) {
          room.bossMaxHp = maxHp;
          room.bossHp = maxHp;
        }
        room.bossHp = Math.max(0, room.bossHp - damage);
        if (room.bossHp <= 0) {
          room.bossDefeated = true;
        }
        broadcastRoom(room, {
          type: 'world:bossSync',
          bossHp: room.bossHp,
          bossMaxHp: room.bossMaxHp,
          bossDefeated: room.bossDefeated,
          fromPlayerId: player.id,
        });
        return;
      }

      if (type === 'world:pickup') {
        const pickupId = typeof msg.pickupId === 'string' ? msg.pickupId.slice(0, 48) : '';
        if (!pickupId || room.collectedPickups.has(pickupId)) return;
        room.collectedPickups.add(pickupId);
        broadcastRoom(
          room,
          { type: 'world:pickup', pickupId, fromPlayerId: player.id },
          player.id
        );
        return;
      }

      if (type === 'world:checkpoint') {
        const checkpointId = typeof msg.checkpointId === 'string' ? msg.checkpointId.slice(0, 48) : '';
        if (!checkpointId || room.activatedCheckpoints.has(checkpointId)) return;
        room.activatedCheckpoints.add(checkpointId);
        broadcastRoom(
          room,
          { type: 'world:checkpoint', checkpointId, fromPlayerId: player.id },
          player.id
        );
        return;
      }

      if (type === 'world:webshot') {
        const x = Number(msg.x);
        const y = Number(msg.y);
        const vx = Number(msg.vx);
        const vy = Number(msg.vy);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(vx) || !Number.isFinite(vy)) {
          return;
        }
        broadcastRoom(
          room,
          {
            type: 'world:webshot',
            x,
            y,
            vx,
            vy,
            suitId: player.suitId,
            fromPlayerId: player.id,
          },
          player.id
        );
        return;
      }

      if (type === 'world:levelComplete') {
        player.finished = true;
        if (Number.isFinite(Number(msg.score))) player.score = Number(msg.score);
        if (Number.isFinite(Number(msg.tokens))) player.tokens = Number(msg.tokens);
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoom(room),
        });
        broadcastRoom(
          room,
          {
            type: 'world:playerFinished',
            playerId: player.id,
            name: player.name,
            score: player.score,
          },
          player.id
        );
      }
    });

    ws.on('close', () => {
      removeClientFromCurrentRoom(ws);
    });

    ws.on('error', () => {
      removeClientFromCurrentRoom(ws);
    });
  });

  // Periodic heartbeat to clear dropped sockets
  const heartbeat = setInterval(() => {
    for (const room of rooms.values()) {
      for (const player of room.players.values()) {
        if (!player.alivePing) {
          player.ws.terminate();
          removeClientFromCurrentRoom(player.ws);
          continue;
        }
        player.alivePing = false;
        if (player.ws.readyState === WebSocket.OPEN) {
          player.ws.ping();
        }
      }
    }
  }, 25000);

  wss.on('close', () => clearInterval(heartbeat));

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Spider-Man Multiplayer server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
