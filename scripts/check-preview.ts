import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describeVoice, filterVoices, getBundledVoices } from "../src/features/voices/data/voice-scoping";

async function checkPreview() {
  const names = getBundledVoices("").map((voice) => voice.name);
  assert.equal(names.length, 20);
  assert.deepEqual(names.map((name) => `${name}.wav`), readdirSync("public/system-voices").sort());
  assert.deepEqual(getBundledVoices(" aBiGaIL ").map((voice) => voice.name), ["Abigail"]);
  assert.equal(getBundledVoices("no such voice").length, 0);

  const voices = getBundledVoices();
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

  process.env.RESONANCE_PREVIEW = "true";
  const { POST: upload } = await import("../src/app/api/voices/create/route");
  const { POST: rpc } = await import("../src/app/api/trpc/[trpc]/route");
  const request = new Request("http://localhost/", { method: "POST" });
  assert.equal((await upload(request)).status, 503);
  assert.equal((await rpc(request)).status, 503);
}

void checkPreview();
