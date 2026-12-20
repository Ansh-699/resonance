import assert from "node:assert/strict";
import { readRecording } from "../src/features/studio/recording-wav";

async function checkRecording() {
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(52, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(48000, 24);
  header.writeUInt32LE(192000, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(16, 40);
  const samples = new Int16Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const original = new Blob([header, samples], { type: "audio/wav" });
  const { trim, duration } = await readRecording(original);
  assert.equal(duration, 4 / 48000);
  assert.equal(trim(0, duration), original);
  const clip = trim(1 / 48000, 3 / 48000);
  assert.equal(clip.type, "audio/wav");
  const bytes = await clip.arrayBuffer();
  assert.equal(new DataView(bytes).getUint32(4, true), clip.size - 8);
  assert.deepEqual([...new Int16Array(bytes, 44)], [3, 4, 5, 6]);
  assert.equal((await readRecording(clip)).duration, 2 / 48000);
  assert.throws(() => trim(-1, duration), RangeError);
  assert.throws(() => trim(duration, duration), RangeError);
  assert.throws(() => trim(0, duration + 1), RangeError);
  assert.throws(() => trim(NaN, duration), RangeError);
  await assert.rejects(readRecording(original.slice(0, -1)));
}

void checkRecording();
