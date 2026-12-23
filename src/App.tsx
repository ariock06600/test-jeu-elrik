import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  ChevronRight,
  Coins,
  Crosshair,
  Disc3,
  Gamepad2,
  Layers,
  ListMusic,
  Map,
  Music,
  Play,
  RotateCcw,
  ShoppingBag,
  Star,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ControlsModal } from './components/ControlsModal';
import { ELRIK_ART_URL, ElrikIntro } from './components/ElrikIntro';
import { Hud } from './components/Hud';
import { LevelSelect } from './components/LevelSelect';
import { MerchantModal } from './components/MerchantModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { MusicPlayerModal } from './components/MusicPlayerModal';
import { StoryOverlay } from './components/StoryOverlay';
import { audioEngine } from './game/audio';
import { GameEngine, type TouchInputState } from './game/engine';
import { gamepadManager } from './game/gamepad';
import { multiplayerClient, type MultiplayerSnapshot } from './game/multiplayer';
import { musicPlayer, type MusicPlayerSnapshot } from './game/musicPlayer';
import { TITLE_ART_URL } from './game/renderer';
import {
  equipBackpack,
  equipMount,
  equipSuit,
  loadSave,
  persistSave,
  purchaseBackpack,
  purchaseMount,
  purchaseSuit,
  recordLevelCompletion,
} from './game/storage';
import { getBackpack } from './game/backpacks';
import { getMount } from './game/mounts';
import { getSuit } from './game/suits';
import type {
  BackpackId,
  GamePhase,
  GamepadStatus,
  HudSnapshot,
  LevelSummary,
  MountId,
  RenderMode,
  SaveData,
  SuitId,
} from './game/types';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function readInitialJoinCode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('join') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
    return raw.length >= 4 && raw.length <= 8 ? raw : '';
  } catch {
    return '';
  }
}

export default function App() {
  const [initialJoinCode] = useState<string>(() => readInitialJoinCode());
  const [phase, setPhase] = useState<GamePhase>(() => (initialJoinCode ? 'TITLE' : 'SPLASH'));
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSave();
    audioEngine.setMuted(loaded.muted);
    return loaded;
  });
  const [sunflowerEnabled, setSunflowerEnabled] = useState(true);
  const [currentLevelId, setCurrentLevelId] = useState(1);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [summary, setSummary] = useState<LevelSummary | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [showMerchant, setShowMerchant] = useState(false);
  const [showMusicPlayer, setShowMusicPlayer] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState<boolean>(() => Boolean(initialJoinCode));
  const [music, setMusic] = useState<MusicPlayerSnapshot>(() => musicPlayer.getSnapshot());
  const [mp, setMp] = useState<MultiplayerSnapshot>(() => multiplayerClient.getSnapshot());

  // Gamepad menu navigation state
  const [titleFocusIdx, setTitleFocusIdx] = useState(0);
  const [pauseFocusIdx, setPauseFocusIdx] = useState(0);
  const [completeFocusIdx, setCompleteFocusIdx] = useState(0);
  const [gameOverFocusIdx, setGameOverFocusIdx] = useState(0);
  const [levelNav, setLevelNav] = useState<{ dirX: -1 | 0 | 1; dirY: -1 | 0 | 1; tick: number }>({
    dirX: 0,
    dirY: 0,
    tick: 0,
  });
  const [levelConfirmTick, setLevelConfirmTick] = useState(0);
  const [merchantNav, setMerchantNav] = useState<{ dirX: -1 | 0 | 1; dirY: -1 | 0 | 1; tick: number }>({
    dirX: 0,
    dirY: 0,
    tick: 0,
  });
  const [merchantConfirmTick, setMerchantConfirmTick] = useState(0);
  const [merchantTabTick, setMerchantTabTick] = useState(0);
  const [gamepad, setGamepad] = useState<GamepadStatus>(() => gamepadManager.getCurrentStatus());
  const [storyAdvanceTick, setStoryAdvanceTick] = useState(0);
  const [storySkipTick, setStorySkipTick] = useState(0);
  const [splashSkipTick, setSplashSkipTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewport3dRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const showMusicPlayerRef = useRef(false);
  showMusicPlayerRef.current = showMusicPlayer;
  const showMultiplayerRef = useRef(false);
  showMultiplayerRef.current = showMultiplayer;

  const isCanvasActive =
    phase === 'PLAYING' ||
    phase === 'PAUSED' ||
    phase === 'LEVEL_COMPLETE' ||
    phase === 'GAME_OVER';

  // Subscribe to live gamepad connect/disconnect/button updates
  useEffect(() => {
    return gamepadManager.onStatusChange(setGamepad);
  }, []);

  // Subscribe to persistent music player updates
  useEffect(() => {
    return musicPlayer.subscribe(setMusic);
  }, []);

  // Subscribe to multiplayer lobby/room state
  useEffect(() => {
    return multiplayerClient.subscribe(setMp);
  }, []);

  // Reset modal focus indices when entering overlays
  useEffect(() => {
    if (phase === 'PAUSED') setPauseFocusIdx(0);
    else if (phase === 'LEVEL_COMPLETE') setCompleteFocusIdx(0);
    else if (phase === 'GAME_OVER') setGameOverFocusIdx(0);
    else if (phase === 'TITLE') setTitleFocusIdx(0);
  }, [phase]);

  // "Sunflower" menu-only soundtrack: plays outside gameplay and after the Elrik intro
  useEffect(() => {
    if (!isCanvasActive && phase !== 'SPLASH') {
      audioEngine.stopMusic();
      if (sunflowerEnabled && !save.muted) {
        audioEngine.startMenuMusic();
      } else {
        audioEngine.stopMenuMusic(true);
      }
    } else {
      audioEngine.stopMenuMusic(true);
    }
  }, [isCanvasActive, phase, sunflowerEnabled, save.muted]);

  // Unlock browser AudioContext on first user gesture in menus so Sunflower starts seamlessly
  useEffect(() => {
    if (isCanvasActive || phase === 'SPLASH' || !sunflowerEnabled || save.muted) return;
    const unlockMenuAudio = () => {
      audioEngine.unlock();
      if (sunflowerEnabled && !save.muted) {
        audioEngine.startMenuMusic();
      }
    };
    window.addEventListener('pointerdown', unlockMenuAudio, { once: true });
    window.addEventListener('keydown', unlockMenuAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockMenuAudio);
      window.removeEventListener('keydown', unlockMenuAudio);
    };
  }, [isCanvasActive, phase, sunflowerEnabled, save.muted]);

  const startLevel = useCallback(
    (id: number) => {
      audioEngine.unlock();
      audioEngine.stopMenuMusic(true);
      audioEngine.playUiSelect();
      setCurrentLevelId(id);
      setSummary(null);
      setHud(null);
      setShowControls(false);
      setShowMerchant(false);
      setShowMusicPlayer(false);
      setShowMultiplayer(false);
      if (engineRef.current) {
        engineRef.current.setSuit(save.equippedSuit);
        engineRef.current.setMount(save.equippedMount);
        engineRef.current.setBackpack(save.equippedBackpack);
        engineRef.current.loadLevel(id);
      }
      setPhase('PLAYING');
    },
    [save.equippedSuit, save.equippedMount, save.equippedBackpack]
  );

  // React to server-triggered multiplayer match start / return to lobby
  useEffect(() => {
    return multiplayerClient.onSessionEvent((ev) => {
      if (ev.type === 'room:start') {
        startLevel(ev.levelId);
      } else if (ev.type === 'room:lobby') {
        setPhase('TITLE');
        setShowMultiplayer(true);
      }
    });
  }, [startLevel]);

  const handleBuyOrEquipSuit = useCallback((suitId: SuitId) => {
    audioEngine.unlock();
    setSave((prev) => {
      const owned = prev.unlockedSuits.includes(suitId);
      const next = owned ? equipSuit(prev, suitId) : purchaseSuit(prev, suitId);
      if (next !== prev) {
        audioEngine.playPickup(owned ? 'web' : 'health');
        engineRef.current?.setSuit(suitId);
        multiplayerClient.syncEquipment(next.equippedSuit, next.equippedMount, next.equippedBackpack);
      }
      return next;
    });
  }, []);

  const handleBuyOrEquipMount = useCallback((mountId: MountId) => {
    audioEngine.unlock();
    setSave((prev) => {
      const owned = mountId === 'none' || prev.unlockedMounts.includes(mountId);
      const next = owned ? equipMount(prev, mountId) : purchaseMount(prev, mountId);
      if (next !== prev) {
        audioEngine.playPickup(owned ? 'web' : 'health');
        engineRef.current?.setMount(mountId);
        multiplayerClient.syncEquipment(next.equippedSuit, next.equippedMount, next.equippedBackpack);
      }
      return next;
    });
  }, []);

  const handleBuyOrEquipBackpack = useCallback((backpackId: BackpackId) => {
    audioEngine.unlock();
    setSave((prev) => {
      const owned = backpackId === 'none' || prev.unlockedBackpacks.includes(backpackId);
      const next = owned ? equipBackpack(prev, backpackId) : purchaseBackpack(prev, backpackId);
      if (next !== prev) {
        audioEngine.playPickup(owned ? 'web' : 'health');
        engineRef.current?.setBackpack(backpackId);
        multiplayerClient.syncEquipment(next.equippedSuit, next.equippedMount, next.equippedBackpack);
      }
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const muted = !prev.muted;
      audioEngine.setMuted(muted);
      const next = { ...prev, muted };
      persistSave(next);
      return next;
    });
  }, []);

  const handleSetRenderMode = useCallback((mode: RenderMode) => {
    audioEngine.unlock();
    audioEngine.playUiSelect();
    setSave((prev) => {
      if (prev.renderMode === mode) return prev;
      const next = { ...prev, renderMode: mode };
      persistSave(next);
      return next;
    });
    engineRef.current?.setRenderMode(mode);
  }, []);

  const handleToggleSunflower = useCallback(() => {
    audioEngine.unlock();
    if (music.sunoActive) {
      musicPlayer.stopSuno();
    }
    if (music.localIsPlaying) {
      musicPlayer.pauseLocal();
    }
    if (music.builtInTrack && music.builtInTrack !== 'sunflower') {
      musicPlayer.selectBuiltInTrack(null);
    }
    setSunflowerEnabled((prev) => {
      const next = !prev;
      if (next && !isCanvasActive && !save.muted) {
        audioEngine.startMenuMusic();
      } else {
        audioEngine.stopMenuMusic(true);
      }
      return next;
    });
  }, [isCanvasActive, save.muted, music.sunoActive, music.localIsPlaying, music.builtInTrack]);

  const handleTouchChange = useCallback((patch: Partial<TouchInputState>) => {
    if (engineRef.current) {
      Object.assign(engineRef.current.touch, patch);
    }
  }, []);

  const handleNextAfterComplete = useCallback(() => {
    if (!summary) return;
    if (mp.room && summary.levelId < 90) {
      if (mp.isHost) {
        multiplayerClient.startMatch(summary.levelId + 1);
      } else {
        setShowMultiplayer(true);
      }
      return;
    }
    if (summary.levelId === 10) {
      setPhase('BIOME_TRANSITION');
    } else if (summary.levelId === 20) {
      setPhase('BIOME_TRANSITION_2');
    } else if (summary.levelId === 30) {
      setPhase('BIOME_TRANSITION_3');
    } else if (summary.levelId === 40) {
      setPhase('BIOME_TRANSITION_4');
    } else if (summary.levelId === 50) {
      setPhase('BIOME_TRANSITION_5');
    } else if (summary.levelId === 60) {
      setPhase('BIOME_TRANSITION_6');
    } else if (summary.levelId === 70) {
      setPhase('BIOME_TRANSITION_7');
    } else if (summary.levelId === 80) {
      setPhase('BIOME_TRANSITION_8');
    } else if (summary.levelId >= 90) {
      setPhase('VICTORY_ENDING');
    } else {
      startLevel(summary.levelId + 1);
    }
  }, [summary, startLevel, mp.room, mp.isHost]);

  const activateTitleItem = useCallback(
    (idx: number) => {
      audioEngine.unlock();
      audioEngine.playUiSelect();
      if (idx === 0) {
        if (save.unlockedLevel > 1) startLevel(save.unlockedLevel);
        else setPhase('INTRO');
      } else if (idx === 1) {
        setPhase('LEVEL_SELECT');
      } else if (idx === 2) {
        setShowMerchant(true);
      } else if (idx === 3) {
        setShowControls(true);
      } else if (idx === 4) {
        setShowMusicPlayer(true);
      } else if (idx === 5) {
        handleToggleSunflower();
      } else if (idx === 6) {
        handleToggleMute();
      } else if (idx === 7) {
        const nextMode: RenderMode =
          save.renderMode === '2d' ? '3d' : save.renderMode === '3d' ? 'fps' : '2d';
        handleSetRenderMode(nextMode);
      } else if (idx === 8) {
        setShowMultiplayer(true);
      }
    },
    [save.unlockedLevel, save.renderMode, startLevel, handleToggleSunflower, handleToggleMute, handleSetRenderMode]
  );

  // Poll gamepad when NOT actively playing (or while a modal is open) so ALL menus & modals work with a controller!
  useEffect(() => {
    if (phase === 'PLAYING' && !showMusicPlayer && !showMultiplayer) return;
    let raf = 0;
    const poll = () => {
      const sample = gamepadManager.sample();
      const anyButton =
        sample.confirmPressed ||
        sample.backPressed ||
        sample.pausePressed ||
        sample.lbPressed ||
        sample.rbPressed ||
        sample.navX !== 0 ||
        sample.navY !== 0;
      if (anyButton && !isCanvasActive && phase !== 'SPLASH' && sunflowerEnabled && !save.muted) {
        audioEngine.unlock();
        audioEngine.startMenuMusic();
      }

      if (phase === 'SPLASH') {
        if (sample.confirmPressed || sample.pausePressed || sample.backPressed) {
          setSplashSkipTick((t) => t + 1);
        }
      } else if (showMusicPlayer) {
        if (sample.backPressed || sample.pausePressed) {
          setShowMusicPlayer(false);
        } else if (sample.lbPressed) {
          if (music.localIsPlaying) musicPlayer.prevLocal();
          else musicPlayer.prevSunoTrack();
        } else if (sample.rbPressed) {
          if (music.localIsPlaying) musicPlayer.nextLocal();
          else musicPlayer.nextSunoTrack();
        } else if (sample.confirmPressed && music.localTracks.length > 0 && !music.sunoActive) {
          musicPlayer.toggleLocalPlay();
        }
      } else if (showMerchant) {
        if (sample.backPressed || sample.pausePressed) {
          setShowMerchant(false);
        } else {
          if (sample.lbPressed || sample.rbPressed) {
            audioEngine.playUiSelect();
            setMerchantTabTick((t) => t + 1);
          }
          if (sample.navX !== 0 || sample.navY !== 0) {
            setMerchantNav((n) => ({ dirX: sample.navX, dirY: sample.navY, tick: n.tick + 1 }));
          }
          if (sample.confirmPressed) {
            setMerchantConfirmTick((t) => t + 1);
          }
        }
      } else if (showMultiplayer) {
        if (sample.backPressed || sample.pausePressed) {
          setShowMultiplayer(false);
        }
      } else if (showControls) {
        if (sample.backPressed || sample.pausePressed || sample.confirmPressed) {
          setShowControls(false);
        }
      } else if (phase === 'TITLE') {
        if (sample.navX !== 0) {
          setTitleFocusIdx((prev) => (prev + sample.navX + 9) % 9);
        } else if (sample.navY !== 0) {
          setTitleFocusIdx((prev) => (prev + sample.navY + 9) % 9);
        }
        if (sample.confirmPressed || sample.pausePressed) {
          activateTitleItem(titleFocusIdx);
        }
      } else if (phase === 'LEVEL_SELECT') {
        if (sample.backPressed) {
          audioEngine.playUiSelect();
          setPhase('TITLE');
        } else {
          if (sample.navX !== 0 || sample.navY !== 0) {
            setLevelNav((n) => ({ dirX: sample.navX, dirY: sample.navY, tick: n.tick + 1 }));
          }
          if (sample.confirmPressed || sample.pausePressed) {
            setLevelConfirmTick((t) => t + 1);
          }
        }
      } else if (
        phase === 'INTRO' ||
        phase === 'BIOME_TRANSITION' ||
        phase === 'BIOME_TRANSITION_2' ||
        phase === 'BIOME_TRANSITION_3' ||
        phase === 'BIOME_TRANSITION_4' ||
        phase === 'BIOME_TRANSITION_5' ||
        phase === 'BIOME_TRANSITION_6' ||
        phase === 'BIOME_TRANSITION_7' ||
        phase === 'BIOME_TRANSITION_8' ||
        phase === 'VICTORY_ENDING'
      ) {
        if (sample.confirmPressed || sample.pausePressed) setStoryAdvanceTick((t) => t + 1);
        else if (sample.backPressed) setStorySkipTick((t) => t + 1);
      } else if (phase === 'PAUSED') {
        if (sample.backPressed || sample.pausePressed) {
          setPhase('PLAYING');
        } else if (sample.navY !== 0) {
          setPauseFocusIdx((prev) => (prev + sample.navY + 9) % 9);
        } else if (sample.confirmPressed) {
          audioEngine.playUiSelect();
          if (pauseFocusIdx === 0) setPhase('PLAYING');
          else if (pauseFocusIdx === 1) {
            const nextMode: RenderMode =
              save.renderMode === '2d' ? '3d' : save.renderMode === '3d' ? 'fps' : '2d';
            handleSetRenderMode(nextMode);
          }
          else if (pauseFocusIdx === 2) startLevel(currentLevelId);
          else if (pauseFocusIdx === 3) setShowMultiplayer(true);
          else if (pauseFocusIdx === 4) setShowMerchant(true);
          else if (pauseFocusIdx === 5) setShowMusicPlayer(true);
          else if (pauseFocusIdx === 6) setShowControls(true);
          else if (pauseFocusIdx === 7) setPhase('LEVEL_SELECT');
          else setPhase('TITLE');
        }
      } else if (phase === 'LEVEL_COMPLETE' && summary) {
        if (sample.navY !== 0) {
          setCompleteFocusIdx((prev) => (prev + sample.navY + 4) % 4);
        } else if (sample.navX !== 0 && completeFocusIdx >= 2) {
          setCompleteFocusIdx((prev) => (prev === 2 ? 3 : 2));
        } else if (sample.confirmPressed) {
          audioEngine.playUiSelect();
          if (completeFocusIdx === 0) setShowMerchant(true);
          else if (completeFocusIdx === 1) handleNextAfterComplete();
          else if (completeFocusIdx === 2) startLevel(summary.levelId);
          else setPhase('LEVEL_SELECT');
        }
      } else if (phase === 'GAME_OVER') {
        if (sample.navY !== 0) {
          setGameOverFocusIdx((prev) => (prev + sample.navY + 3) % 3);
        } else if (sample.confirmPressed) {
          audioEngine.playUiSelect();
          if (gameOverFocusIdx === 0) startLevel(currentLevelId);
          else if (gameOverFocusIdx === 1) setPhase('LEVEL_SELECT');
          else setPhase('TITLE');
        }
      }
      raf = window.requestAnimationFrame(poll);
    };
    raf = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(raf);
  }, [
    phase,
    isCanvasActive,
    sunflowerEnabled,
    save.muted,
    showControls,
    showMerchant,
    showMusicPlayer,
    showMultiplayer,
    music.localIsPlaying,
    music.localTracks.length,
    music.sunoActive,
    currentLevelId,
    summary,
    titleFocusIdx,
    pauseFocusIdx,
    completeFocusIdx,
    gameOverFocusIdx,
    save.renderMode,
    activateTitleItem,
    startLevel,
    handleNextAfterComplete,
    handleSetRenderMode,
  ]);

  useEffect(() => {
    if (!isCanvasActive || !canvasRef.current) {
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
      return;
    }

    if (!engineRef.current) {
      const engine = new GameEngine(
        canvasRef.current,
        viewport3dRef.current,
        save.renderMode,
        currentLevelId,
        save.equippedSuit,
        save.equippedMount,
        save.equippedBackpack,
        {
          onHudUpdate: (snap) => setHud(snap),
          onLevelComplete: (res) => {
            setSummary(res);
            setSave((prev) =>
              recordLevelCompletion(
                prev,
                res.levelId,
                res.score,
                res.time,
                res.stars,
                res.tokensFound,
                res.totalTokens
              )
            );
            if (res.levelId === 90) {
              setPhase('VICTORY_ENDING');
            } else {
              setPhase('LEVEL_COMPLETE');
            }
          },
          onPlayerDefeated: () => {
            setPhase('GAME_OVER');
          },
          onPauseToggle: () => {
            if (showMultiplayerRef.current) {
              setShowMultiplayer(false);
              return;
            }
            if (showMusicPlayerRef.current) {
              setShowMusicPlayer(false);
              return;
            }
            setPhase((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
          },
        }
      );
      engineRef.current = engine;
      engine.start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCanvasActive, currentLevelId]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setPaused(phase !== 'PLAYING' || showMusicPlayer || showMultiplayer);
    }
  }, [phase, showMusicPlayer, showMultiplayer]);

  useEffect(() => {
    return () => {
      engineRef.current?.destroy();
      audioEngine.stopAllMusic();
    };
  }, []);

  const totalStars = Object.values(save.records).reduce((a, r) => a + r.stars, 0);
  const focusRing = 'ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-950 scale-[1.02]';

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 text-white">
      {/* Live Game Canvas (2D & 3D/FPS WebGL viewport) */}
      {isCanvasActive && (
        <div className="absolute inset-0">
          <canvas ref={canvasRef} className="block w-full h-full" />
          <div
            ref={viewport3dRef}
            className="absolute inset-0"
            style={{
              display: save.renderMode === '3d' || save.renderMode === 'fps' ? 'block' : 'none',
            }}
          />
        </div>
      )}

      {/* Active Gameplay HUD */}
      {phase === 'PLAYING' && hud && (
        <Hud
          hud={hud}
          muted={save.muted}
          music={music}
          renderMode={save.renderMode}
          onSetRenderMode={handleSetRenderMode}
          onToggleMute={handleToggleMute}
          onPause={() => setPhase('PAUSED')}
          onOpenMusicPlayer={() => setShowMusicPlayer(true)}
          onToggleMusicPlay={() => musicPlayer.toggleLocalPlay()}
          onNextMusic={() => musicPlayer.nextLocal()}
          onTouchChange={handleTouchChange}
          mpRoom={mp.room}
          mpPlayerId={mp.playerId}
          onOpenMultiplayer={() => setShowMultiplayer(true)}
        />
      )}

      {/* Animated Creator Intro Splash */}
      {phase === 'SPLASH' && (
        <ElrikIntro skipTick={splashSkipTick} onComplete={() => setPhase('TITLE')} />
      )}

      {/* Title Screen */}
      {phase === 'TITLE' && (
        <div className="relative w-full h-full overflow-hidden">
          <img
            src={TITLE_ART_URL}
            alt="Spider-Man se balançant au crépuscule au-dessus de la ville"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/75 to-transparent" />
          <div className="absolute inset-0 halftone-overlay pointer-events-none" />

          {/* Minimal Top Utilities */}
          <div className="relative z-10 flex flex-wrap items-center justify-end gap-3 p-5 sm:p-7">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-amber-300 bg-slate-950/65 border border-amber-400/25 rounded-lg px-3 py-2 tabular-nums">
              <Coins className="w-4 h-4" />
              <span>{save.pointsBalance.toLocaleString('fr-FR')} jetons</span>
            </div>
            {gamepad.connected && (
              <div className="inline-flex items-center gap-2 text-xs text-emerald-300 bg-slate-950/65 border border-emerald-400/25 rounded-lg px-3 py-2">
                <Gamepad2 className="w-4 h-4" />
                <span>{gamepad.name}</span>
              </div>
            )}
            <button
              type="button"
              onMouseEnter={() => setTitleFocusIdx(4)}
              onClick={() => activateTitleItem(4)}
              aria-label="Ouvrir le lecteur musical"
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer max-w-[210px] ${
                music.sunoActive || music.localIsPlaying
                  ? 'bg-rose-600/25 border-rose-400/50 text-rose-100 hover:bg-rose-600/35'
                  : 'bg-slate-950/65 border-amber-400/35 text-amber-200 hover:bg-slate-900'
              } ${titleFocusIdx === 4 ? focusRing : ''}`}
            >
              {music.sunoActive || music.localIsPlaying ? (
                <Disc3 className="w-4 h-4 shrink-0 animate-spin text-rose-300" />
              ) : (
                <ListMusic className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">
                {music.sunoActive
                  ? music.sunoTracks[music.sunoIndex]?.title
                  : music.localIsPlaying && music.localTrack
                  ? music.localTrack.title
                  : `Lecteur (${music.sunoTracks.length})`}
              </span>
            </button>
            <button
              type="button"
              onMouseEnter={() => setTitleFocusIdx(5)}
              onClick={handleToggleSunflower}
              aria-label={sunflowerEnabled ? 'Couper Sunflower' : 'Jouer Sunflower'}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                sunflowerEnabled && !save.muted && !music.sunoActive && !music.localIsPlaying
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-slate-950/65 border-white/15 text-slate-400 hover:text-white'
              } ${titleFocusIdx === 5 ? focusRing : ''}`}
            >
              <Music className="w-4 h-4" />
              <span>Sunflower</span>
            </button>
            <button
              type="button"
              onMouseEnter={() => setTitleFocusIdx(6)}
              onClick={handleToggleMute}
              aria-label={save.muted ? 'Activer le son' : 'Couper le son'}
              className={`w-10 h-10 flex items-center justify-center rounded-lg bg-slate-950/65 hover:bg-slate-800 border border-white/15 text-slate-200 transition-all cursor-pointer ${
                titleFocusIdx === 6 ? focusRing : ''
              }`}
            >
              {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Focal Hero Content */}
          <main className="relative z-10 flex flex-col justify-center h-[calc(100%-88px)] px-6 sm:px-14 lg:px-20 max-w-3xl pb-12">
            <div className="flex flex-wrap items-center gap-2 text-sm text-amber-300 font-medium mb-3">
              <span>90 niveaux</span>
              <span aria-hidden="true">·</span>
              <span>9 biomes</span>
              <span aria-hidden="true">·</span>
              <span>9 boss</span>
              <span aria-hidden="true">·</span>
              <span>8 montures</span>
              <span aria-hidden="true">·</span>
              <span>7 sacs à dos</span>
            </div>

            <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl font-extrabold italic tracking-tight text-white comic-text-shadow leading-[0.94]">
              Spider-Man
              <span className="block text-rose-500 not-italic text-4xl sm:text-5xl lg:text-6xl mt-1">
                Ombres de la Métropole
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              Traverse la ville, la jungle nocturne, la neige, le désert, le Jurassique, la cité aquatique, le volcan, les nuages et la forêt enchantée.
              Affronte Le Hérisson Enchanté, équipe le Sac Fleur et chevauche le Faucon ou la Licorne.
            </p>

            {/* 2D / 3D / FPS Display Mode Selector */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Affichage
              </span>
              <div
                role="group"
                aria-label="Choisir le mode 2D, 3D ou 3D FPS"
                onMouseEnter={() => setTitleFocusIdx(7)}
                className={`inline-flex items-center bg-slate-950/85 border border-white/15 rounded-lg p-1 h-11 transition-all ${
                  titleFocusIdx === 7 ? focusRing : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSetRenderMode('2d')}
                  aria-pressed={save.renderMode === '2d'}
                  className={`inline-flex items-center gap-2 h-full px-3.5 rounded-md text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    save.renderMode === '2d'
                      ? 'bg-rose-600 text-white comic-shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Mode 2D</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetRenderMode('3d')}
                  aria-pressed={save.renderMode === '3d'}
                  className={`inline-flex items-center gap-2 h-full px-3.5 rounded-md text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    save.renderMode === '3d'
                      ? 'bg-sky-500 text-slate-950 comic-shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Box className="w-4 h-4" />
                  <span>Mode 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetRenderMode('fps')}
                  aria-pressed={save.renderMode === 'fps'}
                  className={`inline-flex items-center gap-2 h-full px-3.5 rounded-md text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    save.renderMode === 'fps'
                      ? 'bg-amber-400 text-slate-950 comic-shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Crosshair className="w-4 h-4" />
                  <span>3D FPS</span>
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onMouseEnter={() => setTitleFocusIdx(0)}
                onClick={() => activateTitleItem(0)}
                className={`inline-flex items-center gap-2.5 px-7 py-3.5 bg-rose-600 hover:bg-rose-500 text-white text-base font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer comic-shadow ${
                  titleFocusIdx === 0 ? focusRing : ''
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                <span>
                  {save.unlockedLevel > 1
                    ? `Continuer (Niveau ${save.unlockedLevel})`
                    : 'Commencer l’aventure'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setTitleFocusIdx(8)}
                onClick={() => activateTitleItem(8)}
                className={`inline-flex items-center gap-2 px-5 py-3.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer comic-shadow ${
                  titleFocusIdx === 8 ? focusRing : ''
                }`}
              >
                <Users className="w-4 h-4" />
                <span>
                  {mp.room
                    ? `Salon ${mp.room.code} (${mp.room.players.length}/${mp.room.maxPlayers})`
                    : 'Multijoueur (5)'}
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setTitleFocusIdx(1)}
                onClick={() => activateTitleItem(1)}
                className={`inline-flex items-center gap-2 px-5 py-3.5 bg-slate-900/80 hover:bg-slate-800 border border-white/15 text-slate-100 text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  titleFocusIdx === 1 ? focusRing : ''
                }`}
              >
                <Map className="w-4 h-4" />
                <span>90 Niveaux</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setTitleFocusIdx(2)}
                onClick={() => activateTitleItem(2)}
                className={`inline-flex items-center gap-2 px-5 py-3.5 bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  titleFocusIdx === 2 ? focusRing : ''
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Marché</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setTitleFocusIdx(3)}
                onClick={() => activateTitleItem(3)}
                className={`inline-flex items-center gap-2 px-5 py-3.5 bg-slate-900/80 hover:bg-slate-800 border border-white/15 text-slate-100 text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  titleFocusIdx === 3 ? focusRing : ''
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Manette</span>
              </button>
            </div>

            {save.totalScore > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-300 tabular-nums">
                <span>Tenue : {getSuit(save.equippedSuit).name}</span>
                {getMount(save.equippedMount) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Monture : {getMount(save.equippedMount)!.name}</span>
                  </>
                )}
                {getBackpack(save.equippedBackpack) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Sac : {getBackpack(save.equippedBackpack)!.name}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>Étoiles : {totalStars}/270</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setPhase('INTRO')}
                  className="underline hover:text-white cursor-pointer"
                >
                  Revoir l’intro
                </button>
              </div>
            )}
          </main>

          {/* Creator Attribution & YouTube Channel Link */}
          <a
            href="https://youtube.com/@LachainedElrik"
            target="_blank"
            rel="noopener noreferrer"
            className="group absolute bottom-5 right-5 sm:bottom-7 sm:right-7 z-20 inline-flex items-center gap-2.5 px-3 py-2 min-h-[44px] rounded-lg bg-slate-950/80 hover:bg-slate-900/95 border border-amber-300/30 hover:border-amber-300/60 text-left transition-all cursor-pointer comic-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            title="Ouvrir La Chaîne d'Elrik sur YouTube (youtube.com/@LachainedElrik)"
          >
            <img
              src={ELRIK_ART_URL}
              alt="La Chaîne d'Elrik"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full bg-white object-contain p-0.5 ring-1 ring-amber-300/70 shrink-0"
            />
            <span className="text-xs leading-tight whitespace-nowrap">
              <span className="block text-slate-300">Offert par</span>
              <span className="font-semibold text-amber-300 group-hover:text-amber-200 transition-colors">
                La Chaîne d’Elrik
              </span>
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="w-4 h-4 shrink-0 text-rose-500 group-hover:scale-110 transition-transform ml-0.5"
              fill="currentColor"
            >
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </a>
        </div>
      )}

      {/* Story Cutscenes: Intro / Biome Transitions / Grand Ending */}
      {phase === 'INTRO' && (
        <StoryOverlay
          mode="intro"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(1)}
        />
      )}

      {phase === 'BIOME_TRANSITION' && (
        <StoryOverlay
          mode="biome_transition"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(11)}
        />
      )}

      {phase === 'BIOME_TRANSITION_2' && (
        <StoryOverlay
          mode="biome_transition_2"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(21)}
        />
      )}

      {phase === 'BIOME_TRANSITION_3' && (
        <StoryOverlay
          mode="biome_transition_3"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(31)}
        />
      )}

      {phase === 'BIOME_TRANSITION_4' && (
        <StoryOverlay
          mode="biome_transition_4"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(41)}
        />
      )}

      {phase === 'BIOME_TRANSITION_5' && (
        <StoryOverlay
          mode="biome_transition_5"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(51)}
        />
      )}

      {phase === 'BIOME_TRANSITION_6' && (
        <StoryOverlay
          mode="biome_transition_6"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(61)}
        />
      )}

      {phase === 'BIOME_TRANSITION_7' && (
        <StoryOverlay
          mode="biome_transition_7"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(71)}
        />
      )}

      {phase === 'BIOME_TRANSITION_8' && (
        <StoryOverlay
          mode="biome_transition_8"
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(81)}
        />
      )}

      {phase === 'VICTORY_ENDING' && (
        <StoryOverlay
          mode="ending"
          finalSummary={summary}
          totalScore={save.totalScore}
          totalStars={totalStars}
          advanceTick={storyAdvanceTick}
          skipTick={storySkipTick}
          onFinish={() => startLevel(1)}
          onLevelSelect={() => setPhase('LEVEL_SELECT')}
        />
      )}

      {/* 90-Level Campaign Map */}
      {phase === 'LEVEL_SELECT' && (
        <LevelSelect
          save={save}
          onSelectLevel={startLevel}
          onBack={() => setPhase('TITLE')}
          navSignal={levelNav}
          confirmTick={levelConfirmTick}
        />
      )}

      {/* Pause Modal */}
      {phase === 'PAUSED' && (
        <div
          className={`fixed inset-0 z-30 flex items-center justify-center ${
            save.renderMode !== '2d' ? 'bg-slate-950/85' : 'bg-slate-950/75 backdrop-blur-sm'
          } p-4`}
        >
          <div className="w-full max-w-sm bg-slate-900 border border-white/15 rounded-xl p-6 comic-shadow space-y-5">
            <div className="text-center">
              <div className="text-xs text-slate-400">
                Niveau {currentLevelId} ·{' '}
                {currentLevelId <= 10
                  ? 'La Ville'
                  : currentLevelId <= 20
                  ? 'Jungle de Nuit'
                  : currentLevelId <= 30
                  ? 'La Neige'
                  : currentLevelId <= 40
                  ? 'Le Désert'
                  : currentLevelId <= 50
                  ? 'Le Jurassique'
                  : currentLevelId <= 60
                  ? 'Cité Aquatique'
                  : currentLevelId <= 70
                  ? 'Le Volcan'
                  : currentLevelId <= 80
                  ? 'Les Nuages'
                  : 'Forêt Enchantée'}
              </div>
              <h2 className="font-display text-4xl font-bold text-white tracking-wide mt-1">
                Pause
              </h2>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(0)}
                onClick={() => setPhase('PLAYING')}
                className={`w-full py-3 bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 0 ? focusRing : ''
                }`}
              >
                Reprendre
              </button>

              <div
                role="group"
                aria-label="Mode d'affichage 2D, 3D ou 3D FPS"
                onMouseEnter={() => setPauseFocusIdx(1)}
                className={`grid grid-cols-3 gap-1 bg-slate-950 border border-white/15 rounded-lg p-1 transition-all ${
                  pauseFocusIdx === 1 ? focusRing : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSetRenderMode('2d')}
                  aria-pressed={save.renderMode === '2d'}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    save.renderMode === '2d'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>2D</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetRenderMode('3d')}
                  aria-pressed={save.renderMode === '3d'}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    save.renderMode === '3d'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetRenderMode('fps')}
                  aria-pressed={save.renderMode === 'fps'}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    save.renderMode === 'fps'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>FPS</span>
                </button>
              </div>

              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(2)}
                onClick={() => startLevel(currentLevelId)}
                className={`w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 2 ? focusRing : ''
                }`}
              >
                Recommencer le niveau
              </button>
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(3)}
                onClick={() => setShowMultiplayer(true)}
                className={`w-full inline-flex items-center justify-center gap-2 py-2.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 3 ? focusRing : ''
                }`}
              >
                <Users className="w-4 h-4" />
                <span>
                  {mp.room
                    ? `Salon ${mp.room.code} (${mp.room.players.length}/${mp.room.maxPlayers})`
                    : 'Multijoueur (5 joueurs)'}
                </span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(4)}
                onClick={() => setShowMerchant(true)}
                className={`w-full py-2.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 4 ? focusRing : ''
                }`}
              >
                Marché ({save.pointsBalance.toLocaleString('fr-FR')} jetons)
              </button>
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(5)}
                onClick={() => setShowMusicPlayer(true)}
                className={`w-full py-2.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-400/30 text-rose-100 text-sm font-medium rounded-lg transition-all cursor-pointer truncate px-3 ${
                  pauseFocusIdx === 5 ? focusRing : ''
                }`}
              >
                {music.sunoActive
                  ? `Lecteur · ${music.sunoTracks[music.sunoIndex]?.title}`
                  : music.localIsPlaying && music.localTrack
                  ? `Lecteur · ${music.localTrack.title}`
                  : 'Lecteur musical'}
              </button>
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(6)}
                onClick={() => setShowControls(true)}
                className={`w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 6 ? focusRing : ''
                }`}
              >
                Commandes & Manette
              </button>
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(7)}
                onClick={() => setPhase('LEVEL_SELECT')}
                className={`w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 7 ? focusRing : ''
                }`}
              >
                Carte des niveaux
              </button>
              <button
                type="button"
                onMouseEnter={() => setPauseFocusIdx(8)}
                onClick={() => setPhase('TITLE')}
                className={`w-full py-2 text-slate-400 hover:text-white text-sm rounded-lg transition-all cursor-pointer ${
                  pauseFocusIdx === 8 ? focusRing : ''
                }`}
              >
                Menu principal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Complete Modal */}
      {phase === 'LEVEL_COMPLETE' && summary && (
        <div
          className={`fixed inset-0 z-30 flex items-center justify-center ${
            save.renderMode !== '2d' ? 'bg-slate-950/85' : 'bg-slate-950/75 backdrop-blur-sm'
          } p-4`}
        >
          <div className="w-full max-w-md bg-slate-900 border border-white/15 rounded-xl p-7 comic-shadow text-center space-y-5">
            <div>
              <div className="text-xs text-amber-300 font-medium">
                {summary.isBoss ? 'Boss vaincu' : `Niveau ${summary.levelId} terminé`}
              </div>
              <h2 className="font-display text-4xl font-bold text-white tracking-wide mt-1">
                {summary.levelName}
              </h2>
            </div>

            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 ${
                    s <= summary.stars
                      ? 'fill-amber-300 text-amber-300 drop-shadow'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 text-sm tabular-nums">
              <div>
                <div className="text-xs text-slate-400">Score</div>
                <div className="font-mono font-bold text-white mt-0.5">
                  {summary.score.toLocaleString('fr-FR')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Temps</div>
                <div className="font-mono font-bold text-white mt-0.5">
                  {formatTime(summary.time)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Jetons</div>
                <div className="font-mono font-bold text-white mt-0.5">
                  {summary.tokensFound}/{summary.totalTokens}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onMouseEnter={() => setCompleteFocusIdx(0)}
                onClick={() => setShowMerchant(true)}
                className={`w-full inline-flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold rounded-lg transition-all cursor-pointer tabular-nums ${
                  completeFocusIdx === 0 ? focusRing : ''
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Marché · {save.pointsBalance.toLocaleString('fr-FR')} jetons</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setCompleteFocusIdx(1)}
                onClick={handleNextAfterComplete}
                className={`w-full inline-flex items-center justify-center gap-2 py-3 bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  completeFocusIdx === 1 ? focusRing : ''
                }`}
              >
                <span>
                  {summary.levelId === 10
                    ? 'Découvrir la Jungle de Nuit'
                    : summary.levelId === 20
                    ? 'Découvrir la Métropole Enneigée'
                    : summary.levelId === 30
                    ? 'Découvrir le Désert Brûlant'
                    : summary.levelId === 40
                    ? 'Découvrir le Jurassique'
                    : summary.levelId === 50
                    ? 'Plonger dans la Cité Aquatique'
                    : summary.levelId === 60
                    ? 'Entrer dans le Monde du Volcan'
                    : summary.levelId === 70
                    ? 'Monter au Royaume des Nuages'
                    : summary.levelId === 80
                    ? 'Entrer dans la Forêt Enchantée'
                    : `Niveau ${summary.levelId + 1}`}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onMouseEnter={() => setCompleteFocusIdx(2)}
                  onClick={() => startLevel(summary.levelId)}
                  className={`flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                    completeFocusIdx === 2 ? focusRing : ''
                  }`}
                >
                  Rejouer
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setCompleteFocusIdx(3)}
                  onClick={() => {
                    if (mp.room) {
                      if (mp.isHost) multiplayerClient.returnToLobby();
                      else setShowMultiplayer(true);
                    } else {
                      setPhase('LEVEL_SELECT');
                    }
                  }}
                  className={`flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                    completeFocusIdx === 3 ? focusRing : ''
                  }`}
                >
                  {mp.room ? `Salon ${mp.room.code}` : 'Niveaux'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {phase === 'GAME_OVER' && (
        <div
          className={`fixed inset-0 z-30 flex items-center justify-center ${
            save.renderMode !== '2d' ? 'bg-slate-950/88' : 'bg-slate-950/80 backdrop-blur-sm'
          } p-4`}
        >
          <div className="w-full max-w-sm bg-slate-900 border border-rose-500/30 rounded-xl p-7 comic-shadow text-center space-y-5">
            <div>
              <div className="text-xs text-rose-400 font-medium">Niveau {currentLevelId}</div>
              <h2 className="font-display text-4xl font-bold text-white tracking-wide mt-1">
                Spider-Man est tombé
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Retente ta chance et enchaîne les toiles pour vaincre tes ennemis.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onMouseEnter={() => setGameOverFocusIdx(0)}
                onClick={() => startLevel(currentLevelId)}
                className={`w-full inline-flex items-center justify-center gap-2 py-3 bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  gameOverFocusIdx === 0 ? focusRing : ''
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Réessayer</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setGameOverFocusIdx(1)}
                onClick={() => setPhase('LEVEL_SELECT')}
                className={`w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                  gameOverFocusIdx === 1 ? focusRing : ''
                }`}
              >
                Carte des niveaux
              </button>
              <button
                type="button"
                onMouseEnter={() => setGameOverFocusIdx(2)}
                onClick={() => setPhase('TITLE')}
                className={`w-full py-2 text-slate-400 hover:text-white text-sm rounded-lg transition-all cursor-pointer ${
                  gameOverFocusIdx === 2 ? focusRing : ''
                }`}
              >
                Menu principal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controls & Live Gamepad Modal */}
      {showControls && (
        <ControlsModal gamepad={gamepad} onClose={() => setShowControls(false)} />
      )}

      {/* Persistent Suno, Local MP3 & Built-In Music Player Modal */}
      <MusicPlayerModal
        isOpen={showMusicPlayer}
        snapshot={music}
        muted={save.muted}
        onToggleMute={handleToggleMute}
        onClose={() => setShowMusicPlayer(false)}
      />

      {/* 5-Player Co-op Multiplayer Lobby Modal */}
      {showMultiplayer && (
        <MultiplayerModal
          snapshot={mp}
          save={save}
          initialJoinCode={initialJoinCode}
          isPlayingInMatch={isCanvasActive && mp.room?.status === 'playing'}
          onClose={() => setShowMultiplayer(false)}
          onOpenMerchant={() => setShowMerchant(true)}
        />
      )}

      {/* Merchant Market Modal (Tenue / Monture / Sac à dos) */}
      {showMerchant && (
        <MerchantModal
          save={save}
          onBuyOrEquipSuit={handleBuyOrEquipSuit}
          onBuyOrEquipMount={handleBuyOrEquipMount}
          onBuyOrEquipBackpack={handleBuyOrEquipBackpack}
          onClose={() => setShowMerchant(false)}
          onContinueNext={
            phase === 'LEVEL_COMPLETE' && summary
              ? () => {
                  setShowMerchant(false);
                  handleNextAfterComplete();
                }
              : undefined
          }
          continueLabel={
            summary?.levelId === 10
              ? 'Aller vers la Jungle'
              : summary?.levelId === 20
              ? 'Aller vers la Neige'
              : summary?.levelId === 30
              ? 'Aller vers le Désert'
              : summary?.levelId === 40
              ? 'Aller vers le Jurassique'
              : summary?.levelId === 50
              ? 'Aller vers la Cité Aquatique'
              : summary?.levelId === 60
              ? 'Aller vers le Volcan'
              : summary?.levelId === 70
              ? 'Aller vers les Nuages'
              : summary?.levelId === 80
              ? 'Aller vers la Forêt Enchantée'
              : summary
              ? `Niveau ${summary.levelId + 1}`
              : undefined
          }
          navSignal={merchantNav}
          confirmTick={merchantConfirmTick}
          tabSwitchTick={merchantTabTick}
        />
      )}
    </div>
  );
}
