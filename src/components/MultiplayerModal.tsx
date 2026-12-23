import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  Send,
  ShoppingBag,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getBackpack } from '../game/backpacks';
import { LEVEL_METADATA } from '../game/levels';
import { getMount } from '../game/mounts';
import { multiplayerClient, type MultiplayerSnapshot } from '../game/multiplayer';
import { getSuit } from '../game/suits';
import type { SaveData } from '../game/types';

interface MultiplayerModalProps {
  snapshot: MultiplayerSnapshot;
  save: SaveData;
  initialJoinCode?: string;
  isPlayingInMatch?: boolean;
  onClose: () => void;
  onOpenMerchant: () => void;
}

const WORLD_NAMES: Record<number, string> = {
  1: 'Monde 1 · La Ville',
  2: 'Monde 2 · Jungle de Nuit',
  3: 'Monde 3 · La Neige',
  4: 'Monde 4 · Le Désert',
  5: 'Monde 5 · Le Jurassique',
  6: 'Monde 6 · Cité Aquatique',
  7: 'Monde 7 · Le Volcan',
  8: 'Monde 8 · Les Nuages',
  9: 'Monde 9 · Forêt Enchantée',
};

function getWorldForLevel(levelId: number): number {
  return Math.max(1, Math.min(9, Math.ceil(levelId / 10)));
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function MultiplayerModal({
  snapshot,
  save,
  initialJoinCode = '',
  isPlayingInMatch = false,
  onClose,
  onOpenMerchant,
}: MultiplayerModalProps) {
  const [nameInput, setNameInput] = useState(snapshot.playerName);
  const [joinCode, setJoinCode] = useState(initialJoinCode.toUpperCase());
  const [hostLevelId, setHostLevelId] = useState(() =>
    Math.max(1, Math.min(90, save.unlockedLevel || 1))
  );
  const [chatInput, setChatInput] = useState('');
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode.toUpperCase());
    }
  }, [initialJoinCode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [snapshot.chat.length]);

  const room = snapshot.room;
  const activeLevelId = room ? room.levelId : hostLevelId;
  const activeWorld = getWorldForLevel(activeLevelId);

  const activeLevelMeta = useMemo(
    () => LEVEL_METADATA.find((l) => l.id === activeLevelId) ?? LEVEL_METADATA[0],
    [activeLevelId]
  );

  const worldLevels = useMemo(() => {
    const start = (activeWorld - 1) * 10 + 1;
    return LEVEL_METADATA.filter((l) => l.id >= start && l.id < start + 10);
  }, [activeWorld]);

  const myPlayer = useMemo(
    () => room?.players.find((p) => p.id === snapshot.playerId) ?? null,
    [room, snapshot.playerId]
  );

  const equippedSuit = getSuit(save.equippedSuit);
  const equippedMount = getMount(save.equippedMount);
  const equippedBackpack = getBackpack(save.equippedBackpack);

  const handleCopyCode = async () => {
    if (!room) return;
    const ok = await copyTextToClipboard(room.code);
    if (ok) {
      setCopiedMode('code');
      window.setTimeout(() => setCopiedMode((prev) => (prev === 'code' ? null : prev)), 2200);
    }
  };

  const handleCopyLink = async () => {
    if (!room) return;
    const ok = await copyTextToClipboard(multiplayerClient.getInviteUrl(room.code));
    if (ok) {
      setCopiedMode('link');
      window.setTimeout(() => setCopiedMode((prev) => (prev === 'link' ? null : prev)), 2200);
    }
  };

  const handleCreate = () => {
    multiplayerClient.createRoom(
      nameInput,
      save.equippedSuit,
      save.equippedMount,
      save.equippedBackpack,
      hostLevelId
    );
  };

  const handleJoin = () => {
    multiplayerClient.joinRoom(
      joinCode,
      nameInput,
      save.equippedSuit,
      save.equippedMount,
      save.equippedBackpack
    );
  };

  const handleSelectWorld = (worldNum: number) => {
    const firstLevelOfWorld = (worldNum - 1) * 10 + 1;
    if (room && snapshot.isHost) {
      multiplayerClient.setRoomLevel(firstLevelOfWorld);
    } else if (!room) {
      setHostLevelId(firstLevelOfWorld);
    }
  };

  const handleSelectLevel = (levelId: number) => {
    if (room && snapshot.isHost) {
      multiplayerClient.setRoomLevel(levelId);
    } else if (!room) {
      setHostLevelId(levelId);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    multiplayerClient.sendChat(chatInput);
    setChatInput('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/92 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Multijoueur Co-op jusqu'à 5 joueurs"
    >
      <div className="w-full max-w-4xl bg-slate-900 border border-white/15 rounded-2xl comic-shadow overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-slate-950/80 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white leading-none truncate">
                Multijoueur Co-op (5 joueurs max)
              </h2>
              <p className="text-xs text-slate-400 mt-1 truncate">
                {room
                  ? `Session active · ${room.players.length}/${room.maxPlayers} joueurs connectés`
                  : 'Crée une session pour obtenir un code à partager ou rejoins un ami'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le multijoueur"
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Error Banner */}
          {snapshot.error && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-sm">
              <span>{snapshot.error}</span>
              <button
                type="button"
                onClick={() => multiplayerClient.clearError()}
                className="text-xs font-semibold underline hover:text-white cursor-pointer shrink-0"
              >
                Fermer
              </button>
            </div>
          )}

          {!room ? (
            /* ==================== ENTRY VIEW: CREATE OR JOIN ==================== */
            <div className="space-y-5">
              {/* Player Identity & Equipment Strip */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 p-4 rounded-xl bg-slate-950/75 border border-white/10">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="mp-player-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5"
                  >
                    Ton pseudo en jeu
                  </label>
                  <input
                    id="mp-player-name"
                    type="text"
                    maxLength={20}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onBlur={() => multiplayerClient.setPlayerName(nameInput)}
                    placeholder="Spider-Héros"
                    className="w-full h-11 px-3.5 rounded-lg bg-slate-900 border border-white/15 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="text-xs text-slate-300 leading-snug">
                    <div className="text-amber-300 font-semibold">{equippedSuit.name}</div>
                    <div className="text-slate-400">
                      {equippedMount ? equippedMount.name : 'Sans monture'}
                      {equippedBackpack ? ` · ${equippedBackpack.name}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMerchant}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Équipement</span>
                  </button>
                </div>
              </div>

              {/* Create vs Join Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* HOST / CREATE CARD */}
                <div className="flex flex-col justify-between gap-4 p-5 rounded-xl bg-slate-950/80 border border-rose-500/30">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-rose-400">
                      <Crown className="w-5 h-5" />
                      <h3 className="font-display text-2xl font-bold tracking-wide text-white">
                        Créer une session (Hôte)
                      </h3>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Génère automatiquement un code à 6 caractères et un lien d’invitation pour
                      jouer jusqu’à 5 dans les mêmes niveaux (en 2D, 3D ou 3D FPS).
                    </p>

                    {/* Initial Level Selection */}
                    <div className="space-y-2 pt-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Niveau de départ
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          aria-label="Choisir le monde"
                          value={activeWorld}
                          onChange={(e) => handleSelectWorld(Number(e.target.value))}
                          className="h-10 px-3 rounded-lg bg-slate-900 border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-rose-400 cursor-pointer"
                        >
                          {Object.entries(WORLD_NAMES).map(([w, label]) => (
                            <option key={w} value={w}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Choisir le niveau"
                          value={hostLevelId}
                          onChange={(e) => handleSelectLevel(Number(e.target.value))}
                          className="h-10 px-3 rounded-lg bg-slate-900 border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-rose-400 cursor-pointer"
                        >
                          {worldLevels.map((lvl) => (
                            <option key={lvl.id} value={lvl.id}>
                              Niv. {lvl.id} — {lvl.name}
                              {lvl.isBoss ? ' (BOSS)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreate}
                    disabled={snapshot.connectionStatus === 'connecting'}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-rose-900/70 disabled:text-rose-200 text-white text-sm font-bold transition-colors comic-shadow whitespace-nowrap cursor-pointer disabled:cursor-wait"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {snapshot.connectionStatus === 'connecting'
                        ? 'Création du salon...'
                        : 'Créer un salon et générer le code'}
                    </span>
                  </button>
                </div>

                {/* JOIN CARD */}
                <div className="flex flex-col justify-between gap-4 p-5 rounded-xl bg-slate-950/80 border border-sky-500/30">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sky-400">
                      <UserPlus className="w-5 h-5" />
                      <h3 className="font-display text-2xl font-bold tracking-wide text-white">
                        Rejoindre avec un code
                      </h3>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Entre le code de session fourni par l’hôte pour apparaître dans sa partie et
                      affronter les ennemis et boss en équipe.
                    </p>

                    <div className="space-y-2 pt-1">
                      <label
                        htmlFor="mp-join-code"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                      >
                        Code de session (6 caractères)
                      </label>
                      <input
                        id="mp-join-code"
                        type="text"
                        maxLength={8}
                        value={joinCode}
                        onChange={(e) =>
                          setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleJoin();
                        }}
                        placeholder="EX : A7K9M2"
                        className="w-full h-12 px-4 rounded-lg bg-slate-900 border border-sky-400/35 text-center font-mono text-xl font-bold tracking-[0.28em] text-amber-300 placeholder:text-slate-600 focus:outline-none focus:border-sky-400 uppercase"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleJoin}
                    disabled={
                      joinCode.trim().length < 4 || snapshot.connectionStatus === 'connecting'
                    }
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Users className="w-4 h-4" />
                    <span>
                      {snapshot.connectionStatus === 'connecting'
                        ? 'Connexion au salon...'
                        : 'Rejoindre la session'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ==================== ACTIVE LOBBY VIEW ==================== */
            <div className="space-y-5">
              {/* Shareable Room Code Banner */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-5 rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-amber-400/35">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Code de session à partager aux amis
                  </div>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.25em] text-white select-all">
                      {room.code}
                    </span>
                    <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-sky-500/20 border border-sky-400/35 text-sky-200 tabular-nums whitespace-nowrap">
                      {room.players.length} / {room.maxPlayers} joueurs
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedMode === 'code' ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Code copié !</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copier le code</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedMode === 'link' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">Lien copié !</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4 h-4 text-sky-300" />
                        <span>Copier le lien d’invitation</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Roster + Level + Chat */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* Left Column: 5 Player Slots & Level Selector */}
                <div className="lg:col-span-3 space-y-4">
                  {/* 5 Slots */}
                  <div className="p-4 rounded-xl bg-slate-950/75 border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <span>Escouade Spider-Man</span>
                      <span>Max {room.maxPlayers} joueurs</span>
                    </div>

                    <div className="space-y-2">
                      {Array.from({ length: room.maxPlayers }).map((_, idx) => {
                        const player = room.players[idx];
                        if (!player) {
                          return (
                            <div
                              key={`empty-${idx}`}
                              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-dashed border-white/10 bg-slate-900/40 text-xs text-slate-500"
                            >
                              <span>Place {idx + 1} libre</span>
                              <span>Partage le code {room.code} pour inviter</span>
                            </div>
                          );
                        }

                        const isMe = player.id === snapshot.playerId;
                        const suit = getSuit(player.suitId);
                        const mount = getMount(player.mountId);
                        const bp = getBackpack(player.backpackId);

                        return (
                          <div
                            key={player.id}
                            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border ${
                              isMe
                                ? 'bg-slate-900 border-sky-400/40'
                                : 'bg-slate-900/75 border-white/10'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-white/25"
                                style={{ backgroundColor: player.color }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-sm font-bold text-white">
                                  <span className="truncate">{player.name}</span>
                                  {isMe && (
                                    <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 shrink-0">
                                      Toi
                                    </span>
                                  )}
                                  {player.isHost && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                                      <Crown className="w-3 h-3" />
                                      Hôte
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {suit.name}
                                  {mount ? ` · ${mount.name}` : ''}
                                  {bp ? ` · ${bp.name}` : ''}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0">
                              {player.isHost ? (
                                <span className="text-[11px] font-semibold text-amber-300">
                                  Chef d’équipe
                                </span>
                              ) : player.ready ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
                                  <Check className="w-3 h-3" />
                                  Prêt
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">En attente</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Level Selector */}
                  <div className="p-4 rounded-xl bg-slate-950/75 border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Mission sélectionnée
                      </span>
                      <span className="text-xs font-semibold text-amber-300">
                        {WORLD_NAMES[activeWorld]}
                      </span>
                    </div>

                    {snapshot.isHost ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <select
                          aria-label="Monde de la session"
                          value={activeWorld}
                          onChange={(e) => handleSelectWorld(Number(e.target.value))}
                          className="h-10 px-3 rounded-lg bg-slate-900 border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                        >
                          {Object.entries(WORLD_NAMES).map(([w, label]) => (
                            <option key={w} value={w}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Niveau de la session"
                          value={room.levelId}
                          onChange={(e) => handleSelectLevel(Number(e.target.value))}
                          className="h-10 px-3 rounded-lg bg-slate-900 border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                        >
                          {worldLevels.map((lvl) => (
                            <option key={lvl.id} value={lvl.id}>
                              Niveau {lvl.id} · {lvl.name}
                              {lvl.isBoss ? ' (BOSS)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-900 border border-white/10">
                        <div>
                          <div className="text-sm font-bold text-white">
                            Niveau {activeLevelMeta.id} · {activeLevelMeta.name}
                          </div>
                          <div className="text-xs text-slate-400">{activeLevelMeta.subtitle}</div>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          Choisi par l’hôte
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Live Lobby Chat */}
                <div className="lg:col-span-2 flex flex-col p-4 rounded-xl bg-slate-950/75 border border-white/10 min-h-[260px] max-h-[380px]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Chat du salon
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
                    {snapshot.chat.length === 0 ? (
                      <div className="text-slate-500 italic py-4 text-center">
                        Dis bonjour à ton équipe avant de lancer la mission !
                      </div>
                    ) : (
                      snapshot.chat.map((msg) => (
                        <div key={msg.id} className="leading-snug break-words">
                          <span className="font-bold mr-1.5" style={{ color: msg.color }}>
                            {msg.name} :
                          </span>
                          <span className="text-slate-200">{msg.text}</span>
                        </div>
                      ))
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={handleSendChat} className="mt-3 flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Écrire un message..."
                      className="flex-1 h-10 px-3 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      aria-label="Envoyer le message"
                      className="w-10 h-10 flex items-center justify-center rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions when in a Room */}
        {room && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-slate-950/85 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenMerchant}
                className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Marché / Tenues</span>
              </button>
              <button
                type="button"
                onClick={() => multiplayerClient.leaveRoom()}
                className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-slate-800 hover:bg-rose-950/80 border border-white/10 hover:border-rose-500/40 text-slate-200 hover:text-rose-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Quitter le salon</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {snapshot.isHost ? (
                <>
                  {isPlayingInMatch && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Reprendre</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => multiplayerClient.startMatch(room.levelId)}
                    className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors comic-shadow whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {isPlayingInMatch
                        ? `Relancer Niv. ${room.levelId} pour tous`
                        : `Lancer la partie (Niv. ${room.levelId})`}
                    </span>
                  </button>
                </>
              ) : isPlayingInMatch ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Retourner dans la partie</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => multiplayerClient.setReady(!myPlayer?.ready)}
                  className={`inline-flex items-center gap-2 h-11 px-6 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    myPlayer?.ready
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{myPlayer?.ready ? 'Prêt ! (Attente de l’hôte)' : 'Je suis prêt'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
