import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describeVoice, filterVoices, getBundledVoices } from "../src/features/voices/data/voice-scoping";

async function checkPreview() {
  const voices = getBundledVoices();
  const names = voices.map((voice) => voice.name);
  assert.equal(names.length, 20);
  assert.deepEqual(names.map((name) => `${name}.wav`), readdirSync("public/system-voices").sort());
  assert.deepEqual(getBundledVoices(" aBiGaIL ").map((voice) => voice.name), ["Abigail"]);
  assert.equal(getBundledVoices("no such voice").length, 0);

  for (const voice of voices) {
    assert.equal(voice.src, `/system-voices/${voice.name}.wav`);
    const wav = readFileSync(`public${voice.src}`);
    // The bundled recordings are 16-bit PCM. Check the 32 RMS bars without loading audio on page open.
    assert.equal(wav.readUInt16LE(34), 16);
    const samples = wav.subarray(wav.indexOf("data") + 8);
    const seconds = Math.round(samples.length / wav.readUInt32LE(28));
    const energy = Array<number>(32).fill(0);
    for (let i = 0; i < samples.length; i += 2) {
      energy[Math.floor(i * energy.length / samples.length)] += samples.readInt16LE(i) ** 2;
    }
    const peak = Math.max(...energy);
    const bars = energy.map((value) => Math.max(1, Math.round(15 * Math.sqrt(value / peak))));
    assert.deepEqual(voice.waveform, { seconds, bars }, voice.name);
  }

  assert.deepEqual(getBundledVoices("  WARM   united KINGDOM ").map((voice) => voice.name), ["Abigail"]);
  assert.deepEqual(getBundledVoices("RU-ru").map((voice) => voice.name), ["Ivan"]);
  assert.deepEqual(getBundledVoices("English meditation").map((voice) => voice.name), ["Gavin"]);
  const india = { category: "Customer Service", language: "English", region: "India" };
  assert.deepEqual(filterVoices(voices, india).map((voice) => voice.name), ["Anaya", "Meera"]);
  assert.equal(filterVoices(voices, { ...india, language: "Russian" }).length, 0);
  assert.equal(filterVoices(voices, { ...india, category: "Podcast" }).length, 0);
  assert.equal(filterVoices(voices, { ...india, query: "helpful" })[0].name, "Meera");
  assert.equal(describeVoice({ ...voices[0], language: "zh-Hant-TW" }).labels.region, "Taiwan");
  assert.doesNotThrow(() => describeVoice({ ...voices[0], language: "invalid tag" }));
  const custom = describeVoice({ ...voices[0], variant: "CUSTOM", id: "team/1" });
  assert.equal(custom.src, "/api/voices/team%2F1");
  assert.equal(custom.waveform, undefined);

  process.env.RESONANCE_PREVIEW = "true";
  const { POST: upload } = await import("../src/app/api/voices/create/route");
  const { POST: rpc } = await import("../src/app/api/trpc/[trpc]/route");
  const request = new Request("http://localhost/", { method: "POST" });
  assert.equal((await upload(request)).status, 503);
  assert.equal((await rpc(request)).status, 503);
}

void checkPreview();
