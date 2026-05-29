import type { Transcript } from "./transcript";
import { secondsToSrtTime } from "./timecode";

export function generateSrt(transcript: Transcript): string {
  return transcript.lines
    .map((line, i) => {
      return `${i + 1}\n${secondsToSrtTime(line.start)} --> ${secondsToSrtTime(line.end)}\n${line.text}\n`;
    })
    .join("\n");
}
