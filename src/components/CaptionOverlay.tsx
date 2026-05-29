import { useEffect, useRef, useState } from "preact/hooks";
import type { CaptionPlacement, CaptionTemplate } from "../core/presets";
import type { LineCue, Transcript, WordCue } from "../core/transcript";

function activeLine(lines: LineCue[], time: number): LineCue | null {
  for (const line of lines) {
    if (time >= line.start && time <= line.end) return line;
  }
  return null;
}

function activeWordIndex(line: LineCue, time: number): number {
  for (let i = 0; i < line.words.length; i++) {
    const w = line.words[i];
    if (time >= w.start && time < w.end) return i;
  }
  return -1;
}

function captionFontSize(video: HTMLVideoElement, fontSize: number, template: CaptionTemplate): number {
  const h = video.clientHeight || 480;
  const base = h * (video.videoHeight > video.videoWidth ? 0.072 : 0.055);
  const scaled = base * (fontSize / 52) * template.sizeMul;
  return Math.max(18, Math.min(scaled, 72));
}

function chunkWords(words: WordCue[], perRow: number): WordCue[][] {
  const rows: WordCue[][] = [];
  for (let i = 0; i < words.length; i += perRow) {
    rows.push(words.slice(i, i + perRow));
  }
  return rows;
}

export function CaptionOverlay({
  video,
  transcript,
  template,
  fontSize,
  primaryColor,
  placement,
  wordsPerRow = 4,
  onWordClick,
}: {
  video: HTMLVideoElement | null;
  transcript: Transcript;
  template: CaptionTemplate;
  fontSize: number;
  primaryColor: string;
  placement: CaptionPlacement;
  wordsPerRow?: number;
  onWordClick?: (wordIndex: number, word: WordCue) => void;
}) {
  const [line, setLine] = useState<LineCue | null>(null);
  const [time, setTime] = useState(0);
  const [sz, setSz] = useState(32);
  const prevLineId = useRef<string>("");

  useEffect(() => {
    if (!video) return;

    const sync = () => {
      const t = video.currentTime;
      setTime(t);
      setLine(activeLine(transcript.lines, t));
    };

    const onResize = () => setSz(captionFontSize(video, fontSize, template));
    sync();
    onResize();
    video.addEventListener("timeupdate", sync);
    video.addEventListener("seeked", sync);
    video.addEventListener("play", sync);
    window.addEventListener("resize", onResize);
    return () => {
      video.removeEventListener("timeupdate", sync);
      video.removeEventListener("seeked", sync);
      video.removeEventListener("play", sync);
      window.removeEventListener("resize", onResize);
    };
  }, [video, transcript.lines, fontSize, template]);

  if (!line || !video) return null;

  const lineId = `${line.start}-${line.end}`;
  const isNewLine = lineId !== prevLineId.current;
  if (isNewLine) prevLineId.current = lineId;

  const wordIdx = activeWordIndex(line, time);
  const tplClass = template.styleClass ? ` ${template.styleClass}` : "";
  const wordClick = onWordClick
    ? (i: number, w: WordCue) => onWordClick(i, w)
    : undefined;

  if (template.layout === "stack") {
    return (
      <StackCaption
        line={line}
        wordIdx={wordIdx}
        isNewLine={isNewLine}
        lineId={lineId}
        template={template}
        primaryColor={primaryColor}
        placement={placement}
        sz={sz}
        tplClass={tplClass}
      />
    );
  }

  if (template.layout === "editorial") {
    return (
      <EditorialCaption
        line={line}
        wordIdx={wordIdx}
        isNewLine={isNewLine}
        lineId={lineId}
        template={template}
        primaryColor={primaryColor}
        placement={placement}
        sz={sz}
        tplClass={tplClass}
      />
    );
  }

  const lineStyle: Record<string, string | number> = {
    fontFamily: `"${template.fontFamily}", sans-serif`,
    fontWeight: template.fontWeight,
    fontStyle: template.italic ? "italic" : "normal",
    textTransform: template.uppercase ? "uppercase" : "none",
    letterSpacing: template.letterSpacing ? `${template.letterSpacing}em` : "normal",
    fontSize: `${sz}px`,
    lineHeight: 1.25,
    padding: template.lineBg ? "0.35em 0.65em" : "0",
    borderRadius: template.lineBg ? "10px" : "0",
    background: template.lineBg ?? "transparent",
    border: template.lineBorder ?? "none",
    boxShadow: template.lineBorder ? "0 8px 32px rgba(0,0,0,0.35)" : "none",
  };

  if (template.gradient && !template.wordByWord) {
    lineStyle.background = template.gradient;
    lineStyle.WebkitBackgroundClip = "text";
    lineStyle.WebkitTextFillColor = "transparent";
    lineStyle.backgroundClip = "text";
  }

  const animClass =
    template.animation === "glow" ? " caption-anim-glow" :
    isNewLine && template.animation === "bounce" ? " caption-anim-line-bounce" : "";

  const rows = chunkWords(line.words, wordsPerRow);

  return (
    <div class={`caption-overlay caption-overlay--${placement}${wordClick ? " caption-overlay--interactive" : ""}`}>
      <div class={`caption-block${tplClass}${animClass}`} style={lineStyle} key={lineId}>
        {rows.map((rowWords, ri) => {
          const base = rows.slice(0, ri).reduce((n, r) => n + r.length, 0);
          return (
          <p class="caption-row" key={`${lineId}-r${ri}`}>
            {rowWords.map((w, j) => {
              const i = base + j;
              return (
                <Word
                  key={`${w.text}-${i}-${lineId}`}
                  word={w}
                  index={i}
                  isActive={i === wordIdx}
                  isNewLine={isNewLine}
                  template={template}
                  primaryColor={primaryColor}
                  sz={sz}
                  onWordClick={wordClick ? () => wordClick(i, w) : undefined}
                />
              );
            })}
          </p>
          );
        })}
      </div>
    </div>
  );
}

function StackCaption({
  line,
  wordIdx,
  isNewLine,
  lineId,
  template,
  primaryColor,
  placement,
  sz,
  tplClass,
}: {
  line: LineCue;
  wordIdx: number;
  isNewLine: boolean;
  lineId: string;
  template: CaptionTemplate;
  primaryColor: string;
  placement: CaptionPlacement;
  sz: number;
  tplClass: string;
}) {
  const lead = line.words.slice(0, -1);
  const last = line.words[line.words.length - 1];
  const leadIdx = wordIdx >= 0 && wordIdx < lead.length ? wordIdx : -1;

  const wrapStyle: Record<string, string | number> = {
    fontFamily: `"${template.fontFamily}", sans-serif`,
    padding: template.lineBg ? "0.5em 0.75em" : "0",
    borderRadius: template.lineBg ? "12px" : "0",
    background: template.lineBg ?? "transparent",
    border: template.lineBorder ?? "none",
    boxShadow: template.lineBorder ? "0 8px 32px rgba(0,0,0,0.4)" : "none",
  };

  return (
    <div class={`caption-overlay caption-overlay--${placement}${wordClick ? " caption-overlay--interactive" : ""}`}>
      <div class={`caption-stack${tplClass}${isNewLine ? " caption-anim-line-bounce" : ""}`} style={wrapStyle} key={lineId}>
        {lead.length > 0 ? (
          <p class="caption-stack-lead" style={{ fontSize: `${sz * 0.55}px`, fontWeight: template.fontWeight }}>
            {lead.map((w, i) => (
              <Word
                key={`${w.text}-${i}`}
                word={w}
                index={i}
                isActive={i === leadIdx}
                isNewLine={isNewLine}
                template={template}
                primaryColor={primaryColor}
                sz={sz * 0.55}
                emphasis={false}
              />
            ))}
          </p>
        ) : null}
        {last ? (
          <p class="caption-stack-emphasis" style={{ fontSize: `${sz * template.activeScale}px`, fontWeight: Math.min(900, template.fontWeight + 200) }}>
            <Word
              word={last}
              index={lead.length}
              isActive={wordIdx === line.words.length - 1}
              isNewLine={isNewLine}
              template={template}
              primaryColor={primaryColor}
              sz={sz * template.activeScale}
              emphasis
            />
          </p>
        ) : null}
      </div>
    </div>
  );
}

function EditorialCaption({
  line,
  wordIdx,
  isNewLine,
  lineId,
  template,
  primaryColor,
  placement,
  sz,
  tplClass,
}: {
  line: LineCue;
  wordIdx: number;
  isNewLine: boolean;
  lineId: string;
  template: CaptionTemplate;
  primaryColor: string;
  placement: CaptionPlacement;
  sz: number;
  tplClass: string;
}) {
  return (
    <div class={`caption-overlay caption-overlay--${placement} caption-overlay--editorial`} aria-hidden="true">
      <p
        class={`caption-line caption-line--editorial${tplClass}${isNewLine ? " caption-anim-line-bounce" : ""}`}
        style={{
          fontFamily: `"${template.fontFamily}", Georgia, serif`,
          fontWeight: template.fontWeight,
          fontSize: `${sz}px`,
          lineHeight: 1.15,
        }}
        key={lineId}
      >
        {line.words.map((w, i) => (
          <Word
            key={`${w.text}-${i}-${lineId}`}
            word={w}
            index={i}
            isActive={i === wordIdx}
            isNewLine={isNewLine}
            template={template}
            primaryColor={primaryColor}
            sz={sz}
            emphasis={i === wordIdx}
          />
        ))}
      </p>
    </div>
  );
}

function Word({
  word,
  index,
  isActive,
  isNewLine,
  template,
  primaryColor,
  sz,
  emphasis = false,
  onWordClick,
}: {
  word: WordCue;
  index: number;
  isActive: boolean;
  isNewLine: boolean;
  template: CaptionTemplate;
  primaryColor: string;
  sz: number;
  emphasis?: boolean;
  onWordClick?: () => void;
}) {
  const useHighlight = template.wordByWord;
  const scaled = emphasis && isActive ? sz * template.activeScale : sz;

  let color: string;
  if (useHighlight) {
    const active = template.activeColor === "#FFFFFF" ? primaryColor : template.activeColor;
    color = isActive ? active : template.inactiveColor;
  } else {
    color = template.textColor === "#FFFFFF" ? primaryColor : template.textColor;
  }

  if (template.accentColor && isActive) {
    color = template.accentColor;
  }

  const style: Record<string, string | number | undefined> = {
    display: "inline-block",
    color,
    fontSize: emphasis && isActive ? `${scaled}px` : undefined,
    textShadow: template.textShadow === "none" ? "none" : template.textShadow,
    transition: "color 0.1s ease, transform 0.18s var(--ease-out), filter 0.15s ease",
    marginRight: "0.22em",
    verticalAlign: "baseline",
  };

  if (template.textStroke > 0) {
    style.WebkitTextStroke = `${template.textStroke}px ${template.textStrokeColor}`;
    style.paintOrder = "stroke fill";
  }

  if (template.gradient && template.wordByWord && (isActive || emphasis)) {
    style.background = template.gradient;
    style.WebkitBackgroundClip = "text";
    style.WebkitTextFillColor = "transparent";
    style.backgroundClip = "text";
    style.color = undefined;
  }

  if (useHighlight && isActive && template.activeWordBg) {
    style.background = template.activeWordBg;
    style.padding = "0.04em 0.22em";
    style.borderRadius = `${template.wordBgRadius}px`;
    style.color = template.activeColor;
    style.WebkitTextFillColor = template.activeColor;
  }

  if (useHighlight && isActive && template.animation === "pop") {
    style.transform = `scale(${template.popScale})`;
  }

  if (isActive && template.layout === "editorial") {
    style.transform = `scale(${template.activeScale})`;
    style.transformOrigin = "center bottom";
  }

  let animClass = "";
  if (useHighlight && isActive && template.animation === "bounce") {
    animClass = " caption-anim-bounce";
  }
  if (useHighlight && isActive && template.animation === "wave") {
    animClass = " caption-anim-wave";
    style.animationDelay = `${index * 0.04}s`;
  }

  if (onWordClick) {
    style.cursor = "pointer";
    style.pointerEvents = "auto";
  }

  return (
    <span
      class={`caption-word${animClass}`}
      style={style}
      role={onWordClick ? "button" : undefined}
      tabIndex={onWordClick ? 0 : undefined}
      onClick={onWordClick ? (e) => { e.stopPropagation(); onWordClick(); } : undefined}
      onKeyDown={
        onWordClick
          ? (e) => {
              if (e.key === "Enter") {
                e.stopPropagation();
                onWordClick();
              }
            }
          : undefined
      }
    >
      {word.text}
    </span>
  );
}
