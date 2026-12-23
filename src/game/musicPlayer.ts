import { audioEngine, type BuiltInTrackId } from './audio';

export interface SunoTrack {
  id: string;
  sunoId: string;
  title: string;
  coverUrl: string;
  sunoUrl: string;
  embedUrl: string;
}

export interface LocalTrack {
  id: string;
  title: string;
  fileName: string;
  url: string;
  duration: number;
}

export type RepeatMode = 'all' | 'one' | 'off';

export interface MusicPlayerSnapshot {
  sunoTracks: SunoTrack[];
  sunoIndex: number;
  sunoActive: boolean;
  sunoMuteGameBgm: boolean;
  localTracks: LocalTrack[];
  localIndex: number;
  localTrack: LocalTrack | null;
  localIsPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  builtInTrack: BuiltInTrackId | null;
  error: string | null;
}

export interface BuiltInTrackMeta {
  id: BuiltInTrackId;
  name: string;
  subtitle: string;
}

export const SUNO_TRACKS: SunoTrack[] = [
  {
    id: 'suno_1',
    sunoId: 'fc5e854a-1cf4-43d7-9c92-b260ae0a06b2',
    title: 'Souchi le Rasta Dog',
    coverUrl: 'https://cdn2.suno.ai/image_large_fc5e854a-1cf4-43d7-9c92-b260ae0a06b2.jpeg',
    sunoUrl: 'https://suno.com/s/Jc2S35HXJK397mek',
    embedUrl: 'https://suno.com/embed/fc5e854a-1cf4-43d7-9c92-b260ae0a06b2',
  },
  {
    id: 'suno_2',
    sunoId: '75051606-0009-4af4-95d7-61386dbcf1cc',
    title: 'Le Temple Maudit',
    coverUrl: 'https://cdn2.suno.ai/image_large_75051606-0009-4af4-95d7-61386dbcf1cc.jpeg',
    sunoUrl: 'https://suno.com/s/HTK1EYPqFPEJqPHe',
    embedUrl: 'https://suno.com/embed/75051606-0009-4af4-95d7-61386dbcf1cc',
  },
  {
    id: 'suno_3',
    sunoId: '3d528b0e-a7bb-49c3-977d-d4e44243e05b',
    title: 'Chien Foufou',
    coverUrl: 'https://cdn2.suno.ai/image_large_3d528b0e-a7bb-49c3-977d-d4e44243e05b.jpeg',
    sunoUrl: 'https://suno.com/s/uDMR4WYZUMFUci2W',
    embedUrl: 'https://suno.com/embed/3d528b0e-a7bb-49c3-977d-d4e44243e05b',
  },
  {
    id: 'suno_4',
    sunoId: '718ac47a-3e69-4346-813f-c5395273d5f5',
    title: 'L’Ourson de Verre',
    coverUrl: 'https://cdn2.suno.ai/image_large_718ac47a-3e69-4346-813f-c5395273d5f5.jpeg',
    sunoUrl: 'https://suno.com/s/sfj6GdSqKLLYTj4u',
    embedUrl: 'https://suno.com/embed/718ac47a-3e69-4346-813f-c5395273d5f5',
  },
  {
    id: 'suno_5',
    sunoId: '5de6fcc8-385a-486e-940b-dcb2e43e5bfc',
    title: 'Plier sans rompre',
    coverUrl: 'https://cdn2.suno.ai/image_large_5de6fcc8-385a-486e-940b-dcb2e43e5bfc.jpeg',
    sunoUrl: 'https://suno.com/s/6t7sJz8HDeeIibZt',
    embedUrl: 'https://suno.com/embed/5de6fcc8-385a-486e-940b-dcb2e43e5bfc',
  },
  {
    id: 'suno_6',
    sunoId: '61d8584f-e18a-4716-81eb-40cc24099e19',
    title: 'Léviator Shiny',
    coverUrl: 'https://cdn2.suno.ai/image_large_61d8584f-e18a-4716-81eb-40cc24099e19.jpeg',
    sunoUrl: 'https://suno.com/s/nTWEspO9apiUOSja',
    embedUrl: 'https://suno.com/embed/61d8584f-e18a-4716-81eb-40cc24099e19',
  },
  {
    id: 'suno_7',
    sunoId: 'f6cb4573-3c31-462c-ac42-d5374271c43d',
    title: 'Les Rois des Toits',
    coverUrl: 'https://cdn2.suno.ai/image_large_f6cb4573-3c31-462c-ac42-d5374271c43d.jpeg',
    sunoUrl: 'https://suno.com/s/aahEPWbnVmPIYvJS',
    embedUrl: 'https://suno.com/embed/f6cb4573-3c31-462c-ac42-d5374271c43d',
  },
  {
    id: 'suno_8',
    sunoId: 'b81ab10e-e343-413f-997d-ec9eabd33c01',
    title: 'Fréquence Zéro-Gravité (I)',
    coverUrl: 'https://cdn2.suno.ai/image_large_b81ab10e-e343-413f-997d-ec9eabd33c01.jpeg',
    sunoUrl: 'https://suno.com/s/2y8Zm59wnNG8j784',
    embedUrl: 'https://suno.com/embed/b81ab10e-e343-413f-997d-ec9eabd33c01',
  },
  {
    id: 'suno_9',
    sunoId: '98f67832-a8fe-4fb8-b979-5841472784f2',
    title: 'Fréquence Zéro-Gravité (II)',
    coverUrl: 'https://cdn2.suno.ai/image_large_98f67832-a8fe-4fb8-b979-5841472784f2.jpeg',
    sunoUrl: 'https://suno.com/s/gALxT45y62H7j5k0',
    embedUrl: 'https://suno.com/embed/98f67832-a8fe-4fb8-b979-5841472784f2',
  },
  {
    id: 'suno_10',
    sunoId: '42025386-bd8c-4bbe-8ee3-2b9a58d7cfe9',
    title: 'L’éclipse d’ébène',
    coverUrl: 'https://cdn2.suno.ai/image_large_42025386-bd8c-4bbe-8ee3-2b9a58d7cfe9.jpeg',
    sunoUrl: 'https://suno.com/s/qrhcZ6CBForFkLY8',
    embedUrl: 'https://suno.com/embed/42025386-bd8c-4bbe-8ee3-2b9a58d7cfe9',
  },
];

export const BUILT_IN_TRACKS: BuiltInTrackMeta[] = [
  { id: 'sunflower', name: 'Sunflower', subtitle: 'Thème du menu principal' },
  { id: 'city', name: 'La Ville au Crépuscule', subtitle: 'Monde 1 · Niveaux 1–10' },
  { id: 'jungle', name: 'Jungle de Nuit', subtitle: 'Monde 2 · Niveaux 11–20' },
  { id: 'snow', name: 'Métropole Enneigée', subtitle: 'Monde 3 · Niveaux 21–30' },
  { id: 'desert', name: 'Le Désert Brûlant', subtitle: 'Monde 4 · Niveaux 31–40' },
  { id: 'jurassic', name: 'Vallée Jurassique', subtitle: 'Monde 5 · Niveaux 41–50' },
  { id: 'aquatic', name: 'Cité Aquatique', subtitle: 'Monde 6 · Niveaux 51–60' },
  { id: 'volcano', name: 'Monde du Volcan', subtitle: 'Monde 7 · Niveaux 61–70' },
  { id: 'cloud', name: 'Royaume des Nuages', subtitle: 'Monde 8 · Niveaux 71–80' },
  { id: 'forest', name: 'Forêt Enchantée', subtitle: 'Monde 9 · Niveaux 81–90' },
  { id: 'boss', name: 'Duel de Boss', subtitle: 'Thème de combat final' },
];

const DB_NAME = 'spider_elrik_music_library_v1';
const STORE_NAME = 'tracks';
const VOLUME_STORAGE_KEY = 'spider_elrik_music_vol_v1';

interface StoredTrackRecord {
  id: string;
  title: string;
  fileName: string;
  blob: Blob;
  addedAt: number;
}

function cleanTrackTitle(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  return withoutExt.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || fileName;
}

function openMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

async function saveTrackToDb(record: StoredTrackRecord): Promise<void> {
  try {
    const db = await openMusicDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback: keep track in memory
  }
}

async function deleteTrackFromDb(id: string): Promise<void> {
  try {
    const db = await openMusicDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

async function clearTracksInDb(): Promise<void> {
  try {
    const db = await openMusicDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

async function loadTracksFromDb(): Promise<StoredTrackRecord[]> {
  try {
    const db = await openMusicDb();
    const records = await new Promise<StoredTrackRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredTrackRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records.sort((a, b) => a.addedAt - b.addedAt);
  } catch {
    return [];
  }
}

class MusicPlayerManager {
  private audio: HTMLAudioElement;
  private sunoIndex = 0;
  private sunoActive = false;
  private sunoMuteGameBgm = true;
  private localTracks: LocalTrack[] = [];
  private localIndex = -1;
  private localIsPlaying = false;
  private currentTime = 0;
  private duration = 0;
  private volume = 0.75;
  private shuffle = false;
  private repeat: RepeatMode = 'all';
  private builtInTrack: BuiltInTrackId | null = null;
  private error: string | null = null;
  private listeners = new Set<(snap: MusicPlayerSnapshot) => void>();
  private initialized = false;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';

    try {
      const savedVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (Number.isFinite(parsed)) {
          this.volume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      // Ignore
    }
    this.audio.volume = this.volume;

    this.audio.addEventListener('timeupdate', () => {
      this.currentTime = this.audio.currentTime || 0;
      this.emit();
    });

    this.audio.addEventListener('loadedmetadata', () => {
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
      this.duration = dur;
      if (this.localIndex >= 0 && this.localTracks[this.localIndex] && dur > 0) {
        this.localTracks = this.localTracks.map((t, idx) =>
          idx === this.localIndex ? { ...t, duration: dur } : t
        );
      }
      this.emit();
    });

    this.audio.addEventListener('play', () => {
      this.localIsPlaying = true;
      this.error = null;
      this.syncBgmSuppression();
      this.emit();
    });

    this.audio.addEventListener('pause', () => {
      this.localIsPlaying = false;
      if (!this.audio.ended) {
        this.syncBgmSuppression();
      }
      this.emit();
    });

    this.audio.addEventListener('ended', () => {
      this.handleLocalEnded();
    });

    this.audio.addEventListener('error', () => {
      this.localIsPlaying = false;
      this.error = 'Format audio non pris en charge par le navigateur.';
      this.syncBgmSuppression();
      this.emit();
    });
  }

  private syncBgmSuppression(): void {
    const shouldSuppress = this.localIsPlaying || (this.sunoActive && this.sunoMuteGameBgm);
    audioEngine.setBgmSuppressed(shouldSuppress);
  }

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;
    void loadTracksFromDb().then((stored) => {
      if (stored.length === 0) return;
      const loaded: LocalTrack[] = stored.map((rec) => ({
        id: rec.id,
        title: rec.title,
        fileName: rec.fileName,
        url: URL.createObjectURL(rec.blob),
        duration: 0,
      }));
      this.localTracks = [...this.localTracks, ...loaded];
      if (this.localIndex === -1 && this.localTracks.length > 0) {
        this.localIndex = 0;
      }
      loaded.forEach((t) => this.probeDuration(t.id, t.url));
      this.emit();
    });
  }

  private probeDuration(id: string, url: string): void {
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.src = url;
    const cleanup = () => {
      probe.removeAttribute('src');
      probe.load();
    };
    probe.addEventListener(
      'loadedmetadata',
      () => {
        const dur = Number.isFinite(probe.duration) ? probe.duration : 0;
        if (dur > 0) {
          this.localTracks = this.localTracks.map((t) => (t.id === id ? { ...t, duration: dur } : t));
          this.emit();
        }
        cleanup();
      },
      { once: true }
    );
    probe.addEventListener('error', cleanup, { once: true });
  }

  public getSnapshot(): MusicPlayerSnapshot {
    const localTrack =
      this.localIndex >= 0 && this.localIndex < this.localTracks.length
        ? this.localTracks[this.localIndex]
        : null;
    return {
      sunoTracks: SUNO_TRACKS,
      sunoIndex: this.sunoIndex,
      sunoActive: this.sunoActive,
      sunoMuteGameBgm: this.sunoMuteGameBgm,
      localTracks: this.localTracks,
      localIndex: this.localIndex,
      localTrack,
      localIsPlaying: this.localIsPlaying,
      currentTime: this.currentTime,
      duration: this.duration || localTrack?.duration || 0,
      volume: this.volume,
      shuffle: this.shuffle,
      repeat: this.repeat,
      builtInTrack: this.builtInTrack,
      error: this.error,
    };
  }

  public subscribe(listener: (snap: MusicPlayerSnapshot) => void): () => void {
    this.init();
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  // --- Suno Official Embed Controls ---

  public selectSunoTrack(index: number): void {
    if (index < 0 || index >= SUNO_TRACKS.length) return;
    if (this.localIsPlaying) {
      this.audio.pause();
    }
    this.builtInTrack = null;
    audioEngine.setLockedTrack(null);
    this.sunoIndex = index;
    this.sunoActive = true;
    this.syncBgmSuppression();
    this.emit();
  }

  public nextSunoTrack(): void {
    const nextIdx = (this.sunoIndex + 1) % SUNO_TRACKS.length;
    this.selectSunoTrack(nextIdx);
  }

  public prevSunoTrack(): void {
    const prevIdx = (this.sunoIndex - 1 + SUNO_TRACKS.length) % SUNO_TRACKS.length;
    this.selectSunoTrack(prevIdx);
  }

  public randomSunoTrack(): void {
    let idx = this.sunoIndex;
    while (idx === this.sunoIndex) {
      idx = Math.floor(Math.random() * SUNO_TRACKS.length);
    }
    this.selectSunoTrack(idx);
  }

  public stopSuno(): void {
    this.sunoActive = false;
    this.syncBgmSuppression();
    this.emit();
  }

  public toggleSunoMuteGameBgm(): void {
    this.sunoMuteGameBgm = !this.sunoMuteGameBgm;
    this.syncBgmSuppression();
    this.emit();
  }

  // --- Local Audio Files Controls ---

  public async addFiles(fileList: FileList | File[]): Promise<number> {
    const files = Array.from(fileList).filter(
      (f) =>
        f.type.startsWith('audio/') ||
        /\.(mp3|wav|ogg|m4a|flac|aac|opus|webm)$/i.test(f.name)
    );
    if (files.length === 0) {
      this.error = 'Sélectionne un fichier audio (MP3, WAV, OGG, M4A, FLAC…).';
      this.emit();
      return 0;
    }

    this.error = null;
    const startIdx = this.localTracks.length;
    const now = Date.now();
    const added: LocalTrack[] = files.map((file, idx) => {
      const id = `trk_${now}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
      const title = cleanTrackTitle(file.name);
      const url = URL.createObjectURL(file);
      void saveTrackToDb({
        id,
        title,
        fileName: file.name,
        blob: file,
        addedAt: now + idx,
      });
      this.probeDuration(id, url);
      return {
        id,
        title,
        fileName: file.name,
        url,
        duration: 0,
      };
    });

    this.localTracks = [...this.localTracks, ...added];

    if (!this.localIsPlaying) {
      this.playLocalTrack(startIdx);
    } else {
      this.emit();
    }

    return added.length;
  }

  public playLocalTrack(index: number): void {
    if (index < 0 || index >= this.localTracks.length) return;
    this.sunoActive = false;
    this.builtInTrack = null;
    audioEngine.setLockedTrack(null);
    this.error = null;
    this.localIndex = index;
    const track = this.localTracks[index];
    this.audio.src = track.url;
    this.currentTime = 0;
    this.duration = track.duration || 0;
    this.audio.volume = this.volume;
    audioEngine.setBgmSuppressed(true);
    void this.audio.play().catch(() => {
      this.localIsPlaying = false;
      this.error = 'Clique sur Lecture pour lancer la musique.';
      this.syncBgmSuppression();
      this.emit();
    });
    this.emit();
  }

  public toggleLocalPlay(): void {
    if (this.localTracks.length === 0) return;
    if (this.localIndex < 0 || this.localIndex >= this.localTracks.length) {
      this.playLocalTrack(0);
      return;
    }
    if (this.localIsPlaying) {
      this.audio.pause();
    } else {
      this.sunoActive = false;
      this.builtInTrack = null;
      audioEngine.setLockedTrack(null);
      const track = this.localTracks[this.localIndex];
      if (!this.audio.src || this.audio.src !== track.url) {
        this.audio.src = track.url;
      }
      audioEngine.setBgmSuppressed(true);
      void this.audio.play().catch(() => {
        this.localIsPlaying = false;
        this.syncBgmSuppression();
        this.emit();
      });
    }
  }

  public pauseLocal(): void {
    if (this.localIsPlaying) {
      this.audio.pause();
    }
  }

  public nextLocal(): void {
    if (this.localTracks.length === 0) return;
    if (this.shuffle && this.localTracks.length > 1) {
      let nextIdx = this.localIndex;
      while (nextIdx === this.localIndex) {
        nextIdx = Math.floor(Math.random() * this.localTracks.length);
      }
      this.playLocalTrack(nextIdx);
      return;
    }
    const nextIdx = (this.localIndex + 1) % this.localTracks.length;
    this.playLocalTrack(nextIdx);
  }

  public prevLocal(): void {
    if (this.localTracks.length === 0) return;
    if (this.audio.currentTime > 3) {
      this.seek(0);
      return;
    }
    const prevIdx = (this.localIndex - 1 + this.localTracks.length) % this.localTracks.length;
    this.playLocalTrack(prevIdx);
  }

  private handleLocalEnded(): void {
    if (this.localTracks.length === 0) {
      this.localIsPlaying = false;
      this.syncBgmSuppression();
      this.emit();
      return;
    }
    if (this.repeat === 'one') {
      this.audio.currentTime = 0;
      void this.audio.play();
      return;
    }
    if (this.shuffle && this.localTracks.length > 1) {
      this.nextLocal();
      return;
    }
    if (this.localIndex + 1 < this.localTracks.length) {
      this.playLocalTrack(this.localIndex + 1);
    } else if (this.repeat === 'all') {
      this.playLocalTrack(0);
    } else {
      this.localIsPlaying = false;
      this.currentTime = 0;
      this.syncBgmSuppression();
      this.emit();
    }
  }

  public seek(seconds: number): void {
    if (!Number.isFinite(seconds)) return;
    const maxDur = Number.isFinite(this.audio.duration) ? this.audio.duration : this.duration;
    const clamped = Math.max(0, Math.min(maxDur || 0, seconds));
    this.audio.currentTime = clamped;
    this.currentTime = clamped;
    this.emit();
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.volume = clamped;
    this.audio.volume = clamped;
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore
    }
    this.emit();
  }

  public toggleShuffle(): void {
    this.shuffle = !this.shuffle;
    this.emit();
  }

  public cycleRepeat(): void {
    this.repeat = this.repeat === 'all' ? 'one' : this.repeat === 'one' ? 'off' : 'all';
    this.emit();
  }

  public removeLocalTrack(id: string): void {
    const idx = this.localTracks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const target = this.localTracks[idx];
    URL.revokeObjectURL(target.url);
    void deleteTrackFromDb(id);
    this.localTracks = this.localTracks.filter((t) => t.id !== id);

    if (this.localTracks.length === 0) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.localIndex = -1;
      this.localIsPlaying = false;
      this.currentTime = 0;
      this.duration = 0;
      this.syncBgmSuppression();
    } else if (idx === this.localIndex) {
      const nextIdx = Math.min(idx, this.localTracks.length - 1);
      if (this.localIsPlaying) {
        this.playLocalTrack(nextIdx);
        return;
      } else {
        this.localIndex = nextIdx;
        this.audio.src = this.localTracks[nextIdx].url;
        this.currentTime = 0;
        this.duration = this.localTracks[nextIdx].duration || 0;
      }
    } else if (idx < this.localIndex) {
      this.localIndex -= 1;
    }

    this.emit();
  }

  public clearLocalTracks(): void {
    this.localTracks.forEach((t) => URL.revokeObjectURL(t.url));
    this.localTracks = [];
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.localIndex = -1;
    this.localIsPlaying = false;
    this.currentTime = 0;
    this.duration = 0;
    this.syncBgmSuppression();
    void clearTracksInDb();
    this.emit();
  }

  // --- Built-in Game Soundtracks ---

  public selectBuiltInTrack(track: BuiltInTrackId | null): void {
    audioEngine.unlock();
    if (this.localIsPlaying) {
      this.audio.pause();
    }
    this.sunoActive = false;
    this.builtInTrack = track;
    this.syncBgmSuppression();
    audioEngine.setLockedTrack(track);
    this.emit();
  }
}

export const musicPlayer = new MusicPlayerManager();
