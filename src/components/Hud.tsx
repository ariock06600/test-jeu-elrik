import {
  Box,
  Crosshair,
  Disc3,
  Gamepad2,
  Heart,
  Layers,
  ListMusic,
  Pause,
  Play,
  SkipForward,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getButtonLabels } from '../game/gamepad';
import type { MusicPlayerSnapshot } from '../game/musicPlayer';
import type { HudSnapshot, MultiplayerRoomSnapshot, RenderMode } from '../game/types';
import type { TouchInputState } from '../game/engine';

interface HudProps {
  hud: HudSnapshot;
  muted: boolean;
  music: MusicPlayerSnapshot;
  renderMode: RenderMode;
  onSetRenderMode: (mode: RenderMode) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenMusicPlayer: () => void;
  onToggleMusicPlay: () => void;
  onNextMusic: () => void;
  onTouchChange: (patch: Partial<TouchInputState>) => void;
  mpRoom?: MultiplayerRoomSnapshot | null;
  mpPlayerId?: string | null;
  onOpenMultiplayer?: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function Hud({
  hud,
  muted,
  music,
  renderMode,
  onSetRenderMode,
  onToggleMute,
  onPause,
  onOpenMusicPlayer,
  onToggleMusicPlay,
  onNextMusic,
  onTouchChange,
  mpRoom,
  mpPlayerId,
  onOpenMultiplayer,
}: HudProps) {
  const labels = getButtonLabels(hud.controllerFamily);
  const webPct = Math.max(0, Math.min(100, (hud.webEnergy / hud.maxWebEnergy) * 100));
  const bossPct =
    hud.bossHp !== undefined && hud.bossMaxHp
      ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))
      : 0;
  const isWebGL = renderMode === '3d' || renderMode === 'fps';
  const panelSurface = isWebGL ? 'bg-slate-950/88' : 'bg-slate-950/75 backdrop-blur-sm';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* First-Person FPS Crosshair Reticle */}
      {renderMode === 'fps' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center"
        >
          <div className="relative flex items-center justify-center">
            <div
              className={`w-8 h-8 rounded-full border transition-all duration-100 ${
                hud.spiderSense
                  ? 'border-rose-400 scale-125'
                  : hud.canSwing
                  ? 'border-amber-300/90 scale-110'
                  : 'border-white/55 scale-100'
              }`}
            />
            <span className="absolute w-3 h-[1.5px] -left-2.5 bg-white/80" />
            <span className="absolute w-3 h-[1.5px] -right-2.5 bg-white/80" />
            <span className="absolute h-3 w-[1.5px] -top-2.5 bg-white/80" />
            <span className="absolute h-3 w-[1.5px] -bottom-2.5 bg-white/80" />
            <span
              className={`absolute w-1.5 h-1.5 rounded-full ${
                hud.spiderSense
                  ? 'bg-rose-400'
                  : hud.canSwing
                  ? 'bg-amber-300'
                  : 'bg-sky-300'
              }`}
            />
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex items-start justify-between gap-4">
        {/* Left: Health & Web Energy */}
        <div className={`flex flex-col gap-2 ${panelSurface} border border-white/10 rounded-lg px-3.5 py-2.5 comic-shadow`}>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: hud.maxHp }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 transition-transform duration-150 ${
                  i < hud.hp ? 'fill-rose-500 text-rose-400 scale-100' : 'text-slate-600 scale-90'
                }`}
              />
            ))}
            <span className="ml-2 font-mono text-xs text-slate-300 tabular-nums">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-sky-300 tracking-wide">Toile</span>
            <div className="w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-white transition-all duration-75"
                style={{ width: `${webPct}%` }}
              />
            </div>
          </div>
          {hud.canSwing && (
            <div className="text-[11px] text-amber-300 font-medium">
              Balance : {hud.gamepadConnected ? labels.swing : 'Maj / Clic droit'}
            </div>
          )}
          {mpRoom && (
            <div className="mt-1 pt-2 border-t border-white/10 space-y-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMultiplayer?.();
                }}
                title="Ouvrir le salon multijoueur"
                className="w-full flex items-center justify-between gap-2 text-[11px] font-bold text-sky-300 hover:text-white transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Co-op · {mpRoom.code}</span>
                </span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {mpRoom.players.length}/{mpRoom.maxPlayers}
                </span>
              </button>
              <div className="space-y-1">
                {mpRoom.players.map((p) => {
                  const isMe = p.id === mpPlayerId;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-[11px] leading-none"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: p.color }}
                        />
                        <span
                          className={`truncate max-w-[100px] ${
                            isMe ? 'font-bold text-white' : 'text-slate-300'
                          }`}
                        >
                          {p.name}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                        {p.finished ? 'OK' : p.score.toLocaleString('fr-FR')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Center: Level & Biome info */}
        <div
          className={`hidden md:flex flex-col items-center text-center ${
            isWebGL ? 'bg-slate-950/85' : 'bg-slate-950/65 backdrop-blur-sm'
          } border border-white/10 rounded-lg px-4 py-2`}
        >
          <div className="font-display text-xl font-bold tracking-wide text-white leading-none">
            Niveau {hud.levelId} · {hud.levelName}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
            <span>
              {hud.world === 1
                ? 'Monde 1 : La Ville'
                : hud.world === 2
                ? 'Monde 2 : Jungle de Nuit'
                : hud.world === 3
                ? 'Monde 3 : La Neige'
                : hud.world === 4
                ? 'Monde 4 : Le Désert'
                : hud.world === 5
                ? 'Monde 5 : Le Jurassique'
                : hud.world === 6
                ? 'Monde 6 : Aquatique'
                : hud.world === 7
                ? 'Monde 7 : Le Volcan'
                : hud.world === 8
                ? 'Monde 8 : Les Nuages'
                : 'Monde 9 : Forêt Enchantée'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">
              {hud.suitName}
              {hud.mountName ? ` · ${hud.mountName}` : ''}
              {hud.backpackName ? ` · ${hud.backpackName}` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatTime(hud.elapsed)}</span>
          </div>
        </div>

        {/* Right: Score, Tokens, 2D/3D & Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className={`${panelSurface} border border-white/10 rounded-lg px-3.5 py-2 text-right`}>
            <div className="font-mono text-sm font-bold text-amber-300 tabular-nums leading-tight">
              {hud.score.toLocaleString('fr-FR')} pts
            </div>
            <div className="flex items-center justify-end gap-2 text-[11px] text-slate-300 tabular-nums">
              <span>
                Jetons {hud.tokensCollected}/{hud.totalTokens}
              </span>
              {hud.combo >= 2 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-400 font-bold">×{hud.combo}</span>
                </>
              )}
            </div>
          </div>

          <div
            role="group"
            aria-label="Mode d'affichage 2D, 3D ou FPS"
            className="inline-flex items-center bg-slate-950/88 border border-white/15 rounded-lg p-0.5 h-10 shrink-0"
          >
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSetRenderMode('2d');
              }}
              aria-pressed={renderMode === '2d'}
              className={`inline-flex items-center gap-1 h-full px-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                renderMode === '2d'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>2D</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSetRenderMode('3d');
              }}
              aria-pressed={renderMode === '3d'}
              className={`inline-flex items-center gap-1 h-full px-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                renderMode === '3d'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSetRenderMode('fps');
              }}
              aria-pressed={renderMode === 'fps'}
              className={`inline-flex items-center gap-1 h-full px-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                renderMode === 'fps'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>FPS</span>
            </button>
          </div>

          {hud.gamepadConnected && (
            <div
              className="hidden sm:flex items-center gap-1.5 bg-slate-950/85 border border-emerald-400/30 rounded-lg px-2.5 py-2 text-xs text-emerald-300"
              title="Manette connectée"
            >
              <Gamepad2 className="w-4 h-4" />
            </div>
          )}

          {music.sunoActive || music.localTrack ? (
            <div className="hidden sm:flex items-center gap-1 bg-slate-950/80 border border-amber-400/30 rounded-lg px-2 py-1 h-10">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMusicPlayer();
                }}
                title="Ouvrir le lecteur musical"
                className="inline-flex items-center gap-1.5 px-1.5 py-1 text-xs text-amber-200 hover:text-white transition-colors cursor-pointer max-w-[140px]"
              >
                <Disc3
                  className={`w-3.5 h-3.5 shrink-0 text-amber-300 ${
                    music.sunoActive || music.localIsPlaying ? 'animate-spin' : ''
                  }`}
                />
                <span className="truncate font-medium">
                  {music.sunoActive
                    ? music.sunoTracks[music.sunoIndex]?.title
                    : music.localTrack?.title}
                </span>
              </button>
              {!music.sunoActive && music.localTrack && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleMusicPlay();
                    }}
                    aria-label={
                      music.localIsPlaying ? 'Mettre la musique en pause' : 'Lire la musique'
                    }
                    className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                  >
                    {music.localIsPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {music.localTracks.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onNextMusic();
                      }}
                      aria-label="Musique suivante"
                      className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMusicPlayer();
            }}
            aria-label="Ouvrir le lecteur musical"
            title="Lecteur musical"
            className={`${
              music.sunoActive || music.localTrack ? 'flex sm:hidden' : 'flex'
            } w-10 h-10 items-center justify-center bg-slate-950/75 hover:bg-slate-800 border border-white/10 rounded-lg text-amber-300 transition-colors cursor-pointer`}
          >
            <ListMusic className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
            className="w-10 h-10 flex items-center justify-center bg-slate-950/75 hover:bg-slate-800 border border-white/10 rounded-lg text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause"
            className="w-10 h-10 flex items-center justify-center bg-slate-950/75 hover:bg-slate-800 border border-white/10 rounded-lg text-slate-200 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Area: Boss Bar or compact key hints */}
      <div className="flex flex-col items-center gap-3">
        {hud.isBoss && hud.bossMaxHp !== undefined && hud.bossHp !== undefined && (
          <div
            className={`w-full max-w-xl ${
              isWebGL ? 'bg-slate-950/90' : 'bg-slate-950/85 backdrop-blur-sm'
            } border border-white/15 rounded-lg px-4 py-3 comic-shadow`}
          >
            <div className="flex items-baseline justify-between gap-3 mb-1.5">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-bold tracking-wide text-white">
                  {hud.bossName}
                </span>
                <span className="text-xs text-slate-400">Phase {hud.bossPhase ?? 1}</span>
              </div>
              <span className="font-mono text-xs text-rose-300 tabular-nums">
                {hud.bossHp.toLocaleString('fr-FR')} / {hud.bossMaxHp.toLocaleString('fr-FR')}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.biome === 'city'
                    ? 'bg-gradient-to-r from-orange-500 via-rose-500 to-purple-500'
                    : hud.biome === 'snow'
                    ? 'bg-gradient-to-r from-sky-300 via-cyan-400 to-blue-600'
                    : hud.biome === 'desert'
                    ? 'bg-gradient-to-r from-amber-300 via-orange-500 to-red-600'
                    : hud.biome === 'jurassic'
                    ? 'bg-gradient-to-r from-lime-400 via-orange-500 to-red-600'
                    : hud.biome === 'aquatic'
                    ? 'bg-gradient-to-r from-cyan-300 via-sky-500 to-purple-600'
                    : hud.biome === 'volcano'
                    ? 'bg-gradient-to-r from-amber-300 via-orange-600 to-red-700'
                    : hud.biome === 'cloud'
                    ? 'bg-gradient-to-r from-sky-300 via-amber-300 to-cyan-400'
                    : hud.biome === 'forest'
                    ? 'bg-gradient-to-r from-emerald-300 via-pink-400 to-amber-300'
                    : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-purple-500'
                }`}
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Touch controls (visible only on narrow/touch viewports) */}
        <div className="pointer-events-auto flex md:hidden w-full items-end justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={() => onTouchChange({ left: true })}
              onTouchEnd={() => onTouchChange({ left: false })}
              onMouseDown={() => onTouchChange({ left: true })}
              onMouseUp={() => onTouchChange({ left: false })}
              onMouseLeave={() => onTouchChange({ left: false })}
              className="w-12 h-12 rounded-lg bg-slate-950/70 border border-white/15 text-white font-bold text-lg active:bg-rose-600"
            >
              ‹
            </button>
            <button
              type="button"
              onTouchStart={() => onTouchChange({ crouch: true })}
              onTouchEnd={() => onTouchChange({ crouch: false })}
              onMouseDown={() => onTouchChange({ crouch: true })}
              onMouseUp={() => onTouchChange({ crouch: false })}
              onMouseLeave={() => onTouchChange({ crouch: false })}
              className="w-12 h-12 rounded-lg bg-slate-950/70 border border-white/15 text-white text-xs font-semibold active:bg-rose-600"
            >
              Bas
            </button>
            <button
              type="button"
              onTouchStart={() => onTouchChange({ right: true })}
              onTouchEnd={() => onTouchChange({ right: false })}
              onMouseDown={() => onTouchChange({ right: true })}
              onMouseUp={() => onTouchChange({ right: false })}
              onMouseLeave={() => onTouchChange({ right: false })}
              className="w-12 h-12 rounded-lg bg-slate-950/70 border border-white/15 text-white font-bold text-lg active:bg-rose-600"
            >
              ›
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={() => onTouchChange({ shootUp: true })}
              onTouchEnd={() => onTouchChange({ shootUp: false })}
              className="w-11 h-11 rounded-lg bg-sky-800/80 border border-sky-300/40 text-sky-100 text-xs font-semibold"
            >
              ↑ Toile
            </button>
            <button
              type="button"
              onTouchStart={() => onTouchChange({ shoot: true })}
              onTouchEnd={() => onTouchChange({ shoot: false })}
              className="w-11 h-11 rounded-lg bg-sky-900/75 border border-sky-400/30 text-sky-100 text-xs font-semibold"
            >
              Toile
            </button>
            <button
              type="button"
              onTouchStart={() => onTouchChange({ melee: true })}
              onTouchEnd={() => onTouchChange({ melee: false })}
              className="w-11 h-11 rounded-lg bg-amber-900/75 border border-amber-400/30 text-amber-100 text-xs font-semibold"
            >
              Coup
            </button>
            <button
              type="button"
              onTouchStart={() => onTouchChange({ swing: true })}
              onTouchEnd={() => onTouchChange({ swing: false })}
              className="w-11 h-11 rounded-lg bg-purple-900/75 border border-purple-400/30 text-purple-100 text-xs font-semibold"
            >
              Liane
            </button>
            <button
              type="button"
              onTouchStart={() => onTouchChange({ jump: true })}
              onTouchEnd={() => onTouchChange({ jump: false })}
              className="w-12 h-12 rounded-lg bg-rose-600/90 border border-rose-300/40 text-white text-xs font-bold"
            >
              Saut
            </button>
          </div>
        </div>

        {/* Quiet desktop controls reminder */}
        {!hud.isBoss && (
          <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-300/90 bg-slate-950/75 px-3 py-1.5 rounded-md border border-white/5">
            {hud.gamepadConnected ? (
              <>
                <span>Stick / Croix : {renderMode === 'fps' ? 'Avancer / Tourner' : 'Bouger'}</span>
                <span aria-hidden="true">·</span>
                <span>{labels.jump} : Sauter</span>
                <span aria-hidden="true">·</span>
                <span>{labels.swing} : Balancer</span>
                <span aria-hidden="true">·</span>
                <span>{labels.shoot} : Toile</span>
                <span aria-hidden="true">·</span>
                <span>{labels.melee} : Coup</span>
                <span aria-hidden="true">·</span>
                <span>{labels.dash} : Esquive</span>
              </>
            ) : renderMode === 'fps' ? (
              <>
                <span>Z/W/↑ : Avancer</span>
                <span aria-hidden="true">·</span>
                <span>S/↓ : Reculer</span>
                <span aria-hidden="true">·</span>
                <span>Q/D ou ←/→ : Tourner</span>
                <span aria-hidden="true">·</span>
                <span>Souris : Viser</span>
                <span aria-hidden="true">·</span>
                <span>Clic G / F : Toile</span>
                <span aria-hidden="true">·</span>
                <span>Clic D / Maj : Balancer</span>
                <span aria-hidden="true">·</span>
                <span>Espace : Sauter</span>
                <span aria-hidden="true">·</span>
                <span>K : Coup</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl : Accroupir</span>
              </>
            ) : (
              <>
                <span>A/D ou ←/→ : Bouger</span>
                <span aria-hidden="true">·</span>
                <span>S/↓ : Accroupir</span>
                <span aria-hidden="true">·</span>
                <span>Espace : Sauter</span>
                <span aria-hidden="true">·</span>
                <span>Maj : Balancer</span>
                <span aria-hidden="true">·</span>
                <span>F/Clic : Toile</span>
                <span aria-hidden="true">·</span>
                <span>R : Tir en l’air</span>
                <span aria-hidden="true">·</span>
                <span>K/X : Coup</span>
                <span aria-hidden="true">·</span>
                <span>C : Esquive</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
