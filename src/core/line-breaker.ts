import type { ChunkTimestamp, LineCue, SpeechMode, Transcript, WordCue } from "./transcript";

/** Defaults tuned for 9:16 reels (shorter lines). */
export const DEFAULT_WRAP = { maxChars: 20, maxWords: 4 };

function wrapOpts(override?: Partial<typeof DEFAULT_WRAP>) {
  return { ...DEFAULT_WRAP, ...override };
}

function splitWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function allocateWordTimes(
  words: string[],
  start: number,
  end: number,
): WordCue[] {
  if (words.length === 0) return [];
  const span = Math.max(0.05, end - start);
  const per = span / words.length;
  return words.map((text, i) => ({
    text,
    start: start + i * per,
    end: start + (i + 1) * per,
  }));
}

function flushLine(words: WordCue[], lines: LineCue[]): void {
  if (words.length === 0) return;
  const start = words[0].start;
  const end = words[words.length - 1].end;
  lines.push({
    start,
    end,
    text: words.map((w) => w.text).join(" "),
    words: [...words],
  });
}

export function chunksToTranscript(
  chunks: ChunkTimestamp[],
  mode: SpeechMode,
  wrap = DEFAULT_WRAP,
  audioDuration?: number,
): Transcript {
  const { maxChars, maxWords } = wrapOpts(wrap);
  const lines: LineCue[] = [];
  let buffer: WordCue[] = [];

  for (const chunk of chunks) {
    const start = chunk.timestamp[0] ?? 0;
    const end = chunk.timestamp[1] ?? start + 1.5;
    const words = allocateWordTimes(splitWords(chunk.text), start, end);

    for (const word of words) {
      const nextLen =
        [...buffer, word].map((w) => w.text).join(" ").length +
        (buffer.length > 0 ? 1 : 0);
      if (
        buffer.length > 0 &&
        (buffer.length >= maxWords || nextLen > maxChars)
      ) {
        flushLine(buffer, lines);
        buffer = [];
      }
      buffer.push(word);
    }
  }
  flushLine(buffer, lines);

  const lineEnd = lines.length > 0 ? lines[lines.length - 1].end : 0;
  const duration =
    audioDuration && audioDuration > 0
      ? Math.max(audioDuration, lineEnd)
      : lineEnd;

  return { version: 1, mode, duration, lines };
}

export function plainTextToTranscript(
  text: string,
  mode: SpeechMode,
  duration: number,
  wrap = DEFAULT_WRAP,
): Transcript {
  const { maxChars, maxWords } = wrapOpts(wrap);
  const words = splitWords(text);
  if (words.length === 0) {
    return { version: 1, mode, duration: 0, lines: [] };
  }
  const end = duration > 0 ? duration : words.length * 0.35;
  const wordCues = allocateWordTimes(words, 0, end);
  const lines: LineCue[] = [];
  let buffer: WordCue[] = [];

  for (const word of wordCues) {
    const nextLen =
      [...buffer, word].map((w) => w.text).join(" ").length +
      (buffer.length > 0 ? 1 : 0);
    if (
      buffer.length > 0 &&
      (buffer.length >= maxWords || nextLen > maxChars)
    ) {
      flushLine(buffer, lines);
      buffer = [];
    }
    buffer.push(word);
  }
  flushLine(buffer, lines);

  return {
    version: 1,
    mode,
    duration: lines.length ? lines[lines.length - 1].end : end,
    lines,
  };
}
