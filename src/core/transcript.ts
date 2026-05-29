export type SpeechMode = "english" | "hinglish";

export interface WordCue {
  text: string;
  start: number;
  end: number;
}

export interface LineCue {
  start: number;
  end: number;
  text: string;
  words: WordCue[];
}

export interface Transcript {
  version: 1;
  mode: SpeechMode;
  duration: number;
  lines: LineCue[];
}

export interface ChunkTimestamp {
  timestamp: [number, number | null];
  text: string;
}
