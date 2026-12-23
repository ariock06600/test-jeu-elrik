import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Disc3,
  ExternalLink,
  FolderPlus,
  ListMusic,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BUILT_IN_TRACKS,
  musicPlayer,
  type MusicPlayerSnapshot,
} from '../game/musicPlayer';

interface MusicPlayerModalProps {
  isOpen: boolean;
  snapshot: MusicPlayerSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MusicPlayerModal({
  isOpen,
  snapshot,
  muted,
  onToggleMute,
  onClose,
}: MusicPlayerModalProps) {
  const [tab, setTab] = useState<'suno' | 'local' | 'builtin'>('suno');
  const [dragging, setDragging] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Activate Suno embed automatically the first time user opens the Suno tab
  useEffect(() => {
    if (isOpen && tab === 'suno' && !snapshot.sunoActive && !snapshot.localIsPlaying) {
      musicPlayer.selectSunoTrack(snapshot.sunoIndex);
    }
  }, [isOpen, tab, snapshot.sunoActive, snapshot.localIsPlaying, snapshot.sunoIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    void musicPlayer.addFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setTab('local');
      void musicPlayer.addFiles(e.dataTransfer.files);
    }
  };

  const activeSuno = snapshot.sunoTracks[snapshot.sunoIndex] ?? snapshot.sunoTracks[0];
  const progressMax = snapshot.duration > 0 ? snapshot.duration : 100;
  const progressValue =
    snapshot.duration > 0 ? Math.min(snapshot.currentTime, snapshot.duration) : 0;

  // Keep mounted persistently when Suno is active so the iframe audio continues playing while gaming!
  const shouldRenderDom = isOpen || snapshot.sunoActive;
  if (!shouldRenderDom) return null;

  return (
    <div
      role="dialog"
      aria-modal={isOpen}
      aria-hidden={!isOpen}
      aria-label="Lecteur musical"
      onClick={isOpen ? onClose : undefined}
      onDragOver={(e) => {
        if (!isOpen) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`fixed inset-0 flex items-center justify-center p-4 transition-opacity duration-200 ${
        isOpen
          ? 'z-40 opacity-100 pointer-events-auto bg-slate-950/80 backdrop-blur-sm'
          : '-z-10 opacity-0 pointer-events-none bg-transparent'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[90vh] flex flex-col bg-slate-900 border rounded-xl comic-shadow overflow-hidden transition-transform duration-200 ${
          isOpen ? 'scale-100' : 'scale-95'
        } ${dragging ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-white/15'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-rose-600/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
              <Disc3
                className={`w-5 h-5 ${
                  snapshot.sunoActive || snapshot.localIsPlaying ? 'animate-spin' : ''
                }`}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-wide leading-none">
                Lecteur Musical
              </h2>
              <p className="text-xs text-slate-400 mt-1 truncate">
                Lance ta chanson puis clique sur « Jouer en musique » : le son continue en jeu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Jouer en musique</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs + Sound Effects Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3 border-b border-white/10 bg-slate-950/40">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-950 border border-white/10 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('suno')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'suno' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Suno ({snapshot.sunoTracks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('local')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'local' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              <span>Mes MP3 ({snapshot.localTracks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('builtin')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'builtin' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              <span>Jeu</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              muted
                ? 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                : 'bg-slate-800/80 border-white/15 text-slate-200 hover:bg-slate-800'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Effets jeu coupés' : 'Effets jeu actifs'}</span>
          </button>
        </div>

        {/* Hidden Multi-File Audio Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac,.opus"
          multiple
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />

        {/* Persistent Suno Embed Host (kept mounted across tab switches & modal close while Suno is active) */}
        <div
          className={
            tab === 'suno'
              ? 'px-5 sm:px-6 pt-4 pb-3 bg-slate-950/60 border-b border-white/10 space-y-3'
              : 'sr-only'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs text-amber-300 font-medium">
                Chanson {snapshot.sunoIndex + 1} / {snapshot.sunoTracks.length}
              </div>
              <div className="text-base font-bold text-white truncate">{activeSuno.title}</div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => musicPlayer.prevSunoTrack()}
                aria-label="Chanson précédente"
                title="Chanson précédente"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => musicPlayer.nextSunoTrack()}
                aria-label="Chanson suivante"
                title="Chanson suivante"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => musicPlayer.randomSunoTrack()}
                aria-label="Chanson aléatoire"
                title="Chanson aléatoire"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
              </button>
              {snapshot.sunoActive && (
                <button
                  type="button"
                  onClick={() => musicPlayer.stopSuno()}
                  aria-label="Arrêter le lecteur Suno"
                  title="Arrêter Suno et remettre la musique du jeu"
                  className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-slate-800 hover:bg-rose-600/30 border border-white/10 hover:border-rose-400/40 text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              )}
            </div>
          </div>

          {/* Official Suno Player Iframe */}
          {snapshot.sunoActive ? (
            <div className="rounded-xl overflow-hidden border border-white/15 bg-slate-950">
              <iframe
                key={activeSuno.sunoId}
                src={activeSuno.embedUrl}
                title={`Lecteur Suno — ${activeSuno.title}`}
                width="100%"
                height="185"
                allow="autoplay; encrypted-media; clipboard-write; picture-in-picture"
                className="block w-full border-0"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => musicPlayer.selectSunoTrack(snapshot.sunoIndex)}
              className="w-full py-7 px-4 rounded-xl border border-amber-400/30 bg-slate-900/90 hover:bg-slate-800/90 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
            >
              <Play className="w-8 h-8 text-amber-300 fill-current" />
              <span className="text-sm font-semibold text-white">
                Charger « {activeSuno.title} » dans le lecteur Suno
              </span>
            </button>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => musicPlayer.toggleSunoMuteGameBgm()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                snapshot.sunoMuteGameBgm
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                  : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {snapshot.sunoMuteGameBgm
                  ? 'Musique du jeu coupée automatiquement'
                  : 'Musique du jeu active en fond'}
              </span>
            </button>
            <a
              href={activeSuno.sunoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 transition-colors"
            >
              <span>Ouvrir sur Suno</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Tab Body */}
        {tab === 'suno' && (
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-3.5 space-y-1.5">
            {snapshot.sunoTracks.map((track, idx) => {
              const isSelected = idx === snapshot.sunoIndex && snapshot.sunoActive;
              const cover = !failedCovers[track.id] ? track.coverUrl : null;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-rose-600/15 border-rose-500/45 text-white'
                      : 'bg-slate-950/45 border-white/5 hover:border-white/15 text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => musicPlayer.selectSunoTrack(idx)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span className="w-5 text-center font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {isSelected ? (
                        <Play className="w-3.5 h-3.5 text-rose-400 fill-current mx-auto" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="w-9 h-9 rounded-md overflow-hidden bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
                      {cover ? (
                        <img
                          src={cover}
                          alt={track.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedCovers((prev) => ({ ...prev, [track.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Disc3 className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{track.title}</div>
                      <div className="text-[11px] text-slate-400">Chanson {idx + 1} · Suno</div>
                    </div>
                  </button>

                  <a
                    href={track.sunoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Ouvrir ${track.title} sur Suno`}
                    className="w-8 h-8 flex items-center justify-center rounded-md text-slate-400 hover:text-amber-300 hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'local' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="px-5 sm:px-6 py-4 bg-slate-950/60 border-b border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">
                    {snapshot.localIsPlaying
                      ? 'Lecture en cours · Musique du jeu en pause'
                      : snapshot.localTrack
                      ? 'En pause'
                      : 'Importe tes fichiers audio locaux'}
                  </div>
                  <div className="text-base font-semibold text-white truncate mt-0.5">
                    {snapshot.localTrack ? snapshot.localTrack.title : 'Aucun fichier importé'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Ajouter MP3/WAV</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-slate-400 tabular-nums w-10 text-right">
                  {formatDuration(snapshot.currentTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={progressMax}
                  step={0.5}
                  value={progressValue}
                  disabled={!snapshot.localTrack || snapshot.duration <= 0}
                  onChange={(e) => musicPlayer.seek(Number(e.target.value))}
                  aria-label="Position de lecture"
                  className="flex-1 accent-rose-500 h-1.5 bg-slate-700 rounded-lg cursor-pointer disabled:opacity-40"
                />
                <span className="font-mono text-xs text-slate-400 tabular-nums w-10">
                  {formatDuration(snapshot.duration)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => musicPlayer.toggleShuffle()}
                    aria-label="Lecture aléatoire"
                    className={`w-10 h-10 flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      snapshot.shuffle
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={snapshot.localTracks.length === 0}
                    onClick={() => musicPlayer.prevLocal()}
                    aria-label="Piste précédente"
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white transition-colors cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={snapshot.localTracks.length === 0}
                    onClick={() => musicPlayer.toggleLocalPlay()}
                    aria-label={snapshot.localIsPlaying ? 'Pause' : 'Lecture'}
                    className="w-12 h-11 flex items-center justify-center rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white transition-colors cursor-pointer"
                  >
                    {snapshot.localIsPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={snapshot.localTracks.length === 0}
                    onClick={() => musicPlayer.nextLocal()}
                    aria-label="Piste suivante"
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white transition-colors cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => musicPlayer.cycleRepeat()}
                    aria-label="Mode répétition"
                    className={`w-10 h-10 flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      snapshot.repeat !== 'off'
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {snapshot.repeat === 'one' ? (
                      <Repeat1 className="w-4 h-4" />
                    ) : (
                      <Repeat className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2.5 min-w-[155px]">
                  <button
                    type="button"
                    onClick={() => musicPlayer.setVolume(snapshot.volume > 0 ? 0 : 0.75)}
                    aria-label="Volume"
                    className="text-slate-300 hover:text-white cursor-pointer"
                  >
                    {snapshot.volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={snapshot.volume}
                    onChange={(e) => musicPlayer.setVolume(Number(e.target.value))}
                    aria-label="Volume des fichiers locaux"
                    className="w-24 accent-amber-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <span className="font-mono text-xs text-slate-400 tabular-nums w-9 text-right">
                    {Math.round(snapshot.volume * 100)}%
                  </span>
                </div>
              </div>

              {snapshot.error && <div className="text-xs text-rose-300">{snapshot.error}</div>}
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4">
              {snapshot.localTracks.length === 0 ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-10 px-6 border-2 border-dashed border-white/15 hover:border-amber-400/50 rounded-xl flex flex-col items-center justify-center text-center gap-3 bg-slate-950/35 hover:bg-slate-950/60 transition-colors cursor-pointer"
                >
                  <FolderPlus className="w-8 h-8 text-amber-300" />
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Glisse-dépose ou importe tes MP3 / WAV ici
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Astuce : si tu télécharges tes chansons Suno en MP3, elles s’enchaîneront automatiquement ici !
                    </div>
                  </div>
                </button>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-400 pb-1.5">
                    <span>Tes fichiers locaux</span>
                    <button
                      type="button"
                      onClick={() => musicPlayer.clearLocalTracks()}
                      className="text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      Tout vider
                    </button>
                  </div>
                  {snapshot.localTracks.map((track, idx) => {
                    const isCurrent = idx === snapshot.localIndex;
                    return (
                      <div
                        key={track.id}
                        className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border transition-colors ${
                          isCurrent
                            ? 'bg-rose-600/15 border-rose-500/40 text-white'
                            : 'bg-slate-950/40 border-white/5 hover:border-white/15 text-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            isCurrent
                              ? musicPlayer.toggleLocalPlay()
                              : musicPlayer.playLocalTrack(idx)
                          }
                          className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <span className="w-5 text-center font-mono text-xs text-slate-400 tabular-nums shrink-0">
                            {isCurrent && snapshot.localIsPlaying ? (
                              <Pause className="w-3.5 h-3.5 text-rose-400 mx-auto" />
                            ) : (
                              idx + 1
                            )}
                          </span>
                          <span className="text-sm font-medium truncate">{track.title}</span>
                        </button>
                        <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                          {track.duration > 0 ? formatDuration(track.duration) : '--:--'}
                        </span>
                        <button
                          type="button"
                          onClick={() => musicPlayer.removeLocalTrack(track.id)}
                          aria-label={`Supprimer ${track.title}`}
                          className="w-8 h-8 flex items-center justify-center rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'builtin' && (
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-2">
            <button
              type="button"
              onClick={() => musicPlayer.selectBuiltInTrack(null)}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                !snapshot.sunoActive && !snapshot.localIsPlaying && snapshot.builtInTrack === null
                  ? 'bg-amber-500/15 border-amber-400/50 text-white'
                  : 'bg-slate-950/45 border-white/10 hover:border-white/20 text-slate-200'
              }`}
            >
              <div>
                <div className="text-sm font-semibold">Automatique (selon le niveau)</div>
                <div className="text-xs text-slate-400">
                  Joue Sunflower dans les menus et change de musique à chaque monde
                </div>
              </div>
              {!snapshot.sunoActive && !snapshot.localIsPlaying && snapshot.builtInTrack === null && (
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
              )}
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {BUILT_IN_TRACKS.map((track) => {
                const active =
                  !snapshot.sunoActive &&
                  !snapshot.localIsPlaying &&
                  snapshot.builtInTrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => musicPlayer.selectBuiltInTrack(track.id)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-600/20 border-rose-400/50 text-white'
                        : 'bg-slate-950/40 border-white/10 hover:border-white/20 text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{track.name}</div>
                      <div className="text-xs text-slate-400 truncate">{track.subtitle}</div>
                    </div>
                    {active ? (
                      <Check className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
