export async function decodeAudioFile(file: File): Promise<{
  samples: Float32Array;
  duration: number;
}> {
  const buffer = await file.arrayBuffer();
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const decoded = await ctx.decodeAudioData(buffer.slice(0));
    const duration = decoded.duration;
    const mono = mixToMono(decoded);
    const samples = resampleLinear(mono, decoded.sampleRate, 16000);
    return { samples, duration };
  } finally {
    await ctx.close();
  }
}

function mixToMono(buffer: AudioBuffer): Float32Array {
  if (buffer.numberOfChannels === 1) {
    return buffer.getChannelData(0).slice();
  }
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const out = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) {
    out[i] = (left[i] + right[i]) / 2;
  }
  return out;
}

function resampleLinear(
  input: Float32Array,
  fromRate: number,
  toRate: number,
): Float32Array {
  if (fromRate === toRate) return input;
  const ratio = fromRate / toRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = input[idx] ?? 0;
    const b = input[idx + 1] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

export function isLikelyVideo(file: File): boolean {
  return file.type.startsWith("video/") || /\.(mp4|webm|mov|mkv)$/i.test(file.name);
}

export function isLikelyAudio(file: File): boolean {
  return (
    file.type.startsWith("audio/") ||
    /\.(wav|mp3|m4a|ogg|flac|aac)$/i.test(file.name)
  );
}
