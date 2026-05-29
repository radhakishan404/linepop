# Linepop cinematic renderer (Remotion)

Frame-accurate, GPU-friendly subtitle animations for **1080×1920** reels. Uses the same `transcript.json` export as the main Linepop app.

## Can we build the full VEED/CapCut engine?

**Yes.** Recommended split:

| Layer | Tool | Role |
|--------|------|------|
| Transcription | Linepop (Whisper Medium in browser) | Word-level JSON |
| Preview | Linepop HTML overlay | Fast template try-on |
| **Production render** | **This Remotion package** | Spring per word, blur depth, presets |
| Mux / delivery | FFmpeg (`remotion render` → H.264) | Final MP4 |

The browser app cannot match CapCut-quality motion on export (FFmpeg `drawtext` is limited). Remotion renders **every frame** with React + springs — that is how you get Hormozi/VEED-style motion.

## Features (this scaffold)

- Per-word animation with `@remotion` spring scale
- Active word scale-up; inactive/past words lowered opacity
- Large blurred duplicate behind active word (cinematic depth)
- Presets: minimal, cinematic, bold-popup, glow, shadow-bg, karaoke
- Safe-area positioning for vertical reels
- Sample `sample-transcript.json` (Linepop format)

## Commands

```bash
cd remotion
npm install
npm run studio    # preview in Remotion Studio
npm run render    # export out/reel.mp4 (add video to public/ first)
```

## Wire your Linepop export

1. In Linepop, download **transcript.json**.
2. Copy into `remotion/src/subtitles/` or pass as render prop.
3. Put source video in `remotion/public/source.mp4`.
4. Render:

```bash
npx remotion render src/index.ts Reel out/captioned.mp4 --props='{"videoSrc":"source.mp4","presetId":"cinematic"}'
```

## Next steps (production)

- [ ] Load transcript + video from CLI args
- [ ] Auto line-wrap by pixel width
- [ ] Motion blur via layered opacity trails
- [ ] Integrate “Export cinematic (Remotion)” button in Linepop (calls local render script)
- [ ] Optional: Remotion Lambda for cloud render
