import type { Transcript } from "../core/transcript";

export function MiniTimeline({
  transcript,
  duration,
  currentTime,
  selectedLineIndex,
  onSeek,
  onSelectLine,
  onTrimLine,
}: {
  transcript: Transcript;
  duration: number;
  currentTime: number;
  selectedLineIndex: number;
  onSeek: (t: number) => void;
  onSelectLine: (index: number) => void;
  onTrimLine: (index: number, start: number, end: number) => void;
}) {
  const total = Math.max(duration, transcript.duration, 0.1);

  return (
    <div class="mini-timeline">
      <div class="mini-timeline-track" role="list">
        {transcript.lines.map((line, i) => {
          const left = (line.start / total) * 100;
          const width = Math.max(2, ((line.end - line.start) / total) * 100);
          const active = currentTime >= line.start && currentTime <= line.end;
          const selected = i === selectedLineIndex;
          return (
            <button
              type="button"
              key={`${line.start}-${i}`}
              class={`mini-timeline-block${active ? " is-active" : ""}${selected ? " is-selected" : ""}`}
              style={{ left: `${left}%`, width: `${width}%` }}
              title={line.text}
              onClick={() => {
                onSelectLine(i);
                onSeek(line.start);
              }}
            />
          );
        })}
        <div
          class="mini-timeline-playhead"
          style={{ left: `${(currentTime / total) * 100}%` }}
        />
      </div>
      {selectedLineIndex >= 0 && transcript.lines[selectedLineIndex] ? (
        <div class="mini-timeline-trim">
          <span class="mini-timeline-trim-label">Trim line</span>
          <input
            type="range"
            min={0}
            max={total}
            step={0.05}
            value={transcript.lines[selectedLineIndex].start}
            onInput={(e) => {
              const start = Number((e.target as HTMLInputElement).value);
              const line = transcript.lines[selectedLineIndex];
              onTrimLine(selectedLineIndex, start, Math.max(start + 0.2, line.end));
            }}
          />
          <input
            type="range"
            min={0}
            max={total}
            step={0.05}
            value={transcript.lines[selectedLineIndex].end}
            onInput={(e) => {
              const end = Number((e.target as HTMLInputElement).value);
              const line = transcript.lines[selectedLineIndex];
              onTrimLine(selectedLineIndex, Math.min(line.start, end - 0.2), end);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
