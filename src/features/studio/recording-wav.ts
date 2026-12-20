// RecordRTC writes a 44-byte PCM header followed by interleaved sample frames.
export async function readRecording(blob: Blob) {
  const header = await blob.slice(0, 44).arrayBuffer();
  const view = new DataView(header);
  const rate = view.getUint32(24, true);
  const frameBytes = view.getUint16(32, true);
  const dataBytes = view.getUint32(40, true);
  if (view.getUint16(20, true) !== 1 || view.getUint16(34, true) !== 16 ||
      !rate || !frameBytes || frameBytes !== view.getUint16(22, true) * 2 || !dataBytes || dataBytes % frameBytes || dataBytes + 44 !== blob.size) {
    throw new Error("Invalid WAV recording");
  }
  const duration = dataBytes / frameBytes / rate;

  function trim(start: number, end: number) {
    const from = Math.round(start * rate) * frameBytes;
    const to = Math.round(end * rate) * frameBytes;
    if (!(start >= 0 && end <= duration && from < to)) throw new RangeError("Invalid trim range");
    if (from === 0 && to === dataBytes) return blob;
    const copy = new DataView(header.slice(0));
    copy.setUint32(4, 36 + to - from, true);
    copy.setUint32(40, to - from, true);
    return new Blob([copy, blob.slice(44 + from, 44 + to)], { type: "audio/wav" });
  }

  const channels = frameBytes / 2;
  async function analyse() {
    const samples = new Int16Array(await blob.slice(44).arrayBuffer());
    const frames = samples.length / channels;
    const peaks = new Float32Array(Math.min(frames, 500));
    let first = frames, last = -1;
    for (let i = 0; i < samples.length; i++) {
      const frame = Math.floor(i / channels);
      const peak = Math.abs(samples[i]) / 32768;
      const bin = Math.floor(frame * peaks.length / frames);
      peaks[bin] = Math.max(peaks[bin], peak);
      // Only remove quiet edges below -40 dBFS. Preserve a little room tone.
      if (peak >= 0.01) {
        first = Math.min(first, frame);
        last = frame;
      }
    }
    const edges = last < 0 ? null : {
      start: Math.max(0, first / rate - 0.08),
      end: Math.min(duration, (last + 1) / rate + 0.08),
    };
    return { peaks, edges };
  }

  async function render({ start, end, normalize, fadeIn, fadeOut }: ClipSettings) {
    const portion = trim(start, end);
    if (!normalize && !fadeIn && !fadeOut) return portion;
    const data = await portion.arrayBuffer();
    const samples = new Int16Array(data, 44);
    const frames = samples.length / channels;
    const fade = Math.max(1, Math.min(rate * 0.15, frames / 2));
    let peak = 0;
    if (normalize) for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    const gain = peak ? 0.95 * 32767 / peak : 1;
    for (let i = 0; i < samples.length; i++) {
      const frame = Math.floor(i / channels);
      const envelope = Math.min(1, fadeIn ? frame / fade : 1, fadeOut ? (frames - 1 - frame) / fade : 1);
      samples[i] = Math.round(samples[i] * gain * envelope);
    }
    return new Blob([data], { type: "audio/wav" });
  }

  return { blob, duration, trim, analyse, render };
}

export type ClipSettings = {
  start: number;
  end: number;
  normalize?: boolean;
  fadeIn?: boolean;
  fadeOut?: boolean;
};
