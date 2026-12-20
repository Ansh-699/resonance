import assert from "node:assert/strict";
import { restoreTake } from "../src/features/studio/take-store";

async function checkTakes() {
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.write("WAVEfmt ", 8);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(8000, 24);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.writeUInt32LE(16000, 40);
  const original = new Blob([header, new Uint8Array(16000)], { type: "audio/wav" });
  const row = {
    id: "take-1", number: 1, project: "demo", title: "Script", words: 42, target: 30, favorite: true,
    created: Date.now(), original, clip: { blob: original, start: 0, end: 1 }, revision: 1,
  };
  const take = await restoreTake(structuredClone(row));
  assert.equal(take.favorite, true);
  assert.equal(take.recording.duration, 1);
  const clip = { start: 0.1, end: 0.8, fadeIn: true, blob: take.recording.trim(0.1, 0.8) };
  const edited = await restoreTake(structuredClone({ ...row, clip }));
  assert.equal(edited.clip.fadeIn, true);
  assert.equal(edited.clip.blob.size, 11244);
  assert.equal(edited.recording.blob.size, original.size);
  await assert.rejects(restoreTake({ ...row, original: {} }));
  await assert.rejects(restoreTake({ ...row, clip: { ...clip, start: 0.9 } }));
  await assert.rejects(restoreTake({ ...row, clip: { ...clip, end: 2 } }));
  await assert.rejects(restoreTake({ ...row, clip: { ...clip, end: 0.6 } }));
}
void checkTakes();
