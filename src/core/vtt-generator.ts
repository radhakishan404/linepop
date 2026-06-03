import type { Transcript } from "./transcript";

function secondsToVttTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const whole = Math.floor(s);
  const ms = Math.round((s - whole) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

export function generateVtt(transcript: Transcript): string {
  const cues = transcript.lines
    .map((line) => {
      const text = line.text.replace(/\n/g, " ").trim();
      return `${secondsToVttTime(line.start)} --> ${secondsToVttTime(line.end)}\n${text}`;
    })
    .join("\n\n");
  return `WEBVTT\n\n${cues}\n`;
}
