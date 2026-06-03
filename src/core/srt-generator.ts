import type { Transcript } from "./transcript";
import { secondsToSrtTime } from "./timecode";

export function generateSrt(transcript: Transcript): string {
  return transcript.lines
    .map((line, i) => {
      return `${i + 1}\n${secondsToSrtTime(line.start)} --> ${secondsToSrtTime(line.end)}\n${line.text}\n`;
    })
    .join("\n");
}

/** One cue per word — useful for frame-accurate edits in DaVinci Resolve. */
export function generateSrtWordLevel(transcript: Transcript): string {
  let n = 0;
  const blocks: string[] = [];
  for (const line of transcript.lines) {
    if (line.words.length > 0) {
      for (const word of line.words) {
        const text = word.text.trim();
        if (!text) continue;
        n += 1;
        blocks.push(
          `${n}\n${secondsToSrtTime(word.start)} --> ${secondsToSrtTime(word.end)}\n${text}\n`,
        );
      }
    } else if (line.text.trim()) {
      n += 1;
      blocks.push(
        `${n}\n${secondsToSrtTime(line.start)} --> ${secondsToSrtTime(line.end)}\n${line.text}\n`,
      );
    }
  }
  return blocks.join("\n");
}
