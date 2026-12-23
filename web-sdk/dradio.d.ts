export {};

type DradioRgb = [number, number, number];
type DradioColorObject = { r: number; g: number; b: number };
type DradioColor = number | string | DradioRgb | DradioColorObject;

interface DradioMediaSnapshot {
  enabled: boolean;
  title: string;
  artist: string;
  subTitle: string;
  album: string;
  albumArtist: string;
  genres: string;
  contentType: 'music' | 'video' | 'image' | '';
  artwork: string;
  colors: {
    primary: string;
    secondary: string;
    tertiary: string;
    text: string;
    highContrast: string;
  };
  playbackState: 0 | 1 | 2;
  playing: boolean;
  canSeek: boolean;
  canSeekBackward: boolean;
  position: number;
  duration: number;
  positionMs: number;
  durationMs: number;
  updatedAt: number;
  work: { name: string; kind: string } | null;
}

interface DradioLyricWord {
  start: number;
  duration: number;
  text: string;
}

interface DradioLyricLine {
  time: number;
  text: string;
  translation: string;
  romanization: string;
}

interface DradioLyricsSnapshot {
  hasLyrics: boolean;
  playing: boolean;
  text: string;
  translation: string;
  romanization: string;
  lineElapsed: number;
  lineDuration: number;
  position: number;
  activeIndex: number;
  lines: DradioLyricLine[];
  words: DradioLyricWord[];
}

interface DradioPlayback {
  playPause(): void;
  next(): void;
  previous(): void;
  seek(seconds: number): void;
}

interface DradioPickedFile {
  url: string;
  name: string;
  kind: 'image' | 'video';
}

interface DradioBridgeError {
  code: string;
  message: string;
}

interface DradioLighting {
  isAvailable(): boolean;
  onAvailability(callback: (available: boolean) => void): () => void;
  setColor(color: DradioColor): void;
  setImageData(encodedRgb: string, width: number, height: number): void;
}

interface DradioProjectInfo {
  title: string;
  author: string;
  version: string;
  date: string;
  description: string;
}

interface DradioBridge {
  readonly version: string;
  readonly PLAYBACK_STATE: {
    readonly STOPPED: 0;
    readonly PLAYING: 1;
    readonly PAUSED: 2;
  };
  isWallpaper(): boolean;
  ready(callback: () => void): void;
  getGeneral(): { fps: number; language: string; isWallpaper: boolean };
  getProject(): DradioProjectInfo;
  getProperties(): Record<string, unknown>;
  getProperty(key: string): unknown;
  setProperty(key: string, value: unknown): boolean;
  setProperties(patch: Record<string, unknown>): boolean;
  onProperties(callback: (properties: Record<string, unknown>) => void): () => void;
  getMedia(): DradioMediaSnapshot;
  getPosition(): number;
  onMedia(callback: (media: DradioMediaSnapshot) => void): () => void;
  getLyrics(): DradioLyricsSnapshot;
  onLyrics(callback: (lyrics: DradioLyricsSnapshot) => void): () => void;
  onAudio(callback: (levels: number[]) => void): () => void;
  getPaused(): boolean;
  onPaused(callback: (paused: boolean) => void): () => void;
  onError(callback: (error: DradioBridgeError) => void): () => void;
  readonly playback: DradioPlayback;
  pickFile(options?: { accept?: 'image' | 'video' | 'media' }): Promise<DradioPickedFile | null>;
  randomFile(propertyKey: string): Promise<DradioPickedFile | null>;
  readonly lighting: DradioLighting;
}

interface DradioSdkLighting {
  isAvailable(): boolean;
  onAvailability(callback: (available: boolean) => void): () => void;
  setColor(color: DradioColor): void;
  pushCanvas(source: HTMLCanvasElement | HTMLVideoElement | HTMLImageElement): boolean;
}

interface DradioSdk {
  readonly version: string;
  readonly lighting: DradioSdkLighting;
}

declare global {
  interface Window {
    dradio: DradioBridge;
    Dradio: DradioSdk;
  }
}