import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "node_modules", "@ffmpeg", "core", "dist", "esm");
const destDir = join(root, "public", "ffmpeg");

const files = ["ffmpeg-core.js", "ffmpeg-core.wasm"];

if (!existsSync(srcDir)) {
  console.warn("[linepop] @ffmpeg/core not installed — run npm install");
  process.exit(0);
}

mkdirSync(destDir, { recursive: true });
for (const name of files) {
  copyFileSync(join(srcDir, name), join(destDir, name));
}
console.log("[linepop] FFmpeg core copied to public/ffmpeg/");
