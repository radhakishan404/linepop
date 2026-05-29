import type { LineCue, Transcript, WordCue } from "./transcript";

export function syncLineText(line: LineCue): LineCue {
  return {
    ...line,
    text: line.words.map((w) => w.text).join(" "),
  };
}

export function updateLineWords(line: LineCue, words: WordCue[]): LineCue {
  if (words.length === 0) return line;
  return syncLineText({
    ...line,
    start: words[0].start,
    end: words[words.length - 1].end,
    words,
  });
}

export function updateLineFromText(line: LineCue, newText: string): LineCue {
  const parts = newText.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { ...line, text: "", words: [] };

  const span = Math.max(0.05, line.end - line.start);
  const per = span / parts.length;
  const words: WordCue[] = parts.map((text, i) => ({
    text,
    start: line.start + i * per,
    end: line.start + (i + 1) * per,
  }));
  return updateLineWords(line, words);
}

/** Split one line into two at word index `afterWord` (words before stay on line 1). */
export function splitLineAt(line: LineCue, afterWord: number): [LineCue, LineCue] | null {
  if (afterWord < 0 || afterWord >= line.words.length - 1) return null;
  const a = line.words.slice(0, afterWord + 1);
  const b = line.words.slice(afterWord + 1);
  const lineA = updateLineWords({ ...line, words: a }, a);
  const lineB = updateLineWords(
    { ...line, words: b },
    b,
  );
  return [lineA, lineB];
}

export function updateWord(
  transcript: Transcript,
  lineIndex: number,
  wordIndex: number,
  patch: { text?: string; start?: number; end?: number },
): Transcript {
  const line = transcript.lines[lineIndex];
  if (!line) return transcript;
  const words = line.words.map((w, i) =>
    i === wordIndex ? { ...w, ...patch } : w,
  );
  const lines = [...transcript.lines];
  lines[lineIndex] = syncLineText(updateLineWords(line, words));
  return { ...transcript, lines };
}

export function trimLine(
  transcript: Transcript,
  lineIndex: number,
  start: number,
  end: number,
): Transcript {
  const line = transcript.lines[lineIndex];
  if (!line || end <= start) return transcript;
  const span = end - start;
  const words = line.words.map((w, i) => ({
    ...w,
    start: start + (i / line.words.length) * span,
    end: start + ((i + 1) / line.words.length) * span,
  }));
  const lines = [...transcript.lines];
  lines[lineIndex] = syncLineText(updateLineWords({ ...line, start, end }, words));
  return { ...transcript, lines };
}

export function transcriptToScript(transcript: Transcript): string {
  return transcript.lines.map((l) => l.text).join("\n");
}

/** One line of text per row (VEED-style script). Preserves timings when possible. */
export function applyTranscriptScript(transcript: Transcript, script: string): Transcript {
  const rows = script.split("\n");
  const old = transcript.lines;
  if (old.length === 0) return transcript;

  const lines: LineCue[] = [];
  const endCap = transcript.duration || old[old.length - 1]?.end || 1;

  for (let i = 0; i < rows.length; i++) {
    const text = rows[i];
    if (i < old.length) {
      lines.push(updateLineFromText(old[i], text));
    } else {
      const prev = lines[i - 1]!;
      const start = prev.end;
      const end = Math.min(endCap, start + 0.4);
      lines.push(
        updateLineFromText({ start, end, text: "", words: [] }, text),
      );
    }
  }

  if (lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = {
      ...last,
      end: Math.max(last.end, old[old.length - 1]?.end ?? endCap),
    };
  }

  return { ...transcript, lines, duration: lines.at(-1)?.end ?? transcript.duration };
}

export function replaceLine(transcript: Transcript, index: number, line: LineCue): Transcript {
  const lines = [...transcript.lines];
  lines[index] = line;
  return { ...transcript, lines, duration: lines.at(-1)?.end ?? transcript.duration };
}

export function insertLines(
  transcript: Transcript,
  index: number,
  newLines: LineCue[],
): Transcript {
  const lines = [...transcript.lines];
  lines.splice(index, 1, ...newLines);
  return { ...transcript, lines, duration: lines.at(-1)?.end ?? transcript.duration };
}

export interface WrapOptions {
  maxChars: number;
  maxWords: number;
}

export function rewrapTranscript(transcript: Transcript, opts: WrapOptions): Transcript {
  const allWords = transcript.lines.flatMap((l) => l.words);
  if (allWords.length === 0) return transcript;

  const lines: LineCue[] = [];
  let buffer: WordCue[] = [];

  const flush = () => {
    if (buffer.length === 0) return;
    const start = buffer[0].start;
    const end = buffer[buffer.length - 1].end;
    lines.push({
      start,
      end,
      text: buffer.map((w) => w.text).join(" "),
      words: [...buffer],
    });
    buffer = [];
  };

  for (const word of allWords) {
    const nextLen =
      [...buffer, word].map((w) => w.text).join(" ").length + (buffer.length > 0 ? 1 : 0);
    if (
      buffer.length > 0 &&
      (buffer.length >= opts.maxWords || nextLen > opts.maxChars)
    ) {
      flush();
    }
    buffer.push(word);
  }
  flush();

  return {
    ...transcript,
    lines,
    duration: lines.at(-1)?.end ?? transcript.duration,
  };
}
