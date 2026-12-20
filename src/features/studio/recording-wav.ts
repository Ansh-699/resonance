// RecordRTC writes a 44-byte PCM header followed by interleaved sample frames.
export async function readRecording(blob: Blob) {
  const header = await blob.slice(0, 44).arrayBuffer();
  const view = new DataView(header);
  const rate = view.getUint32(24, true);
  const frameBytes = view.getUint16(32, true);
  const dataBytes = view.getUint32(40, true);
  if (!rate || !frameBytes || !dataBytes || dataBytes % frameBytes || dataBytes + 44 !== blob.size) {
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

  return { blob, duration, trim };
}
