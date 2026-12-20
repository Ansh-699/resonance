import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { getBundledVoices } from "../src/features/voices/data/voice-scoping";

async function checkPreview() {
  const names = getBundledVoices("").map((voice) => voice.name);
  assert.equal(names.length, 20);
  assert.deepEqual(names.map((name) => `${name}.wav`), readdirSync("public/system-voices").sort());
  assert.deepEqual(getBundledVoices(" aBiGaIL ").map((voice) => voice.name), ["Abigail"]);
  assert.equal(getBundledVoices("no such voice").length, 0);

  process.env.RESONANCE_PREVIEW = "true";
  const { POST: upload } = await import("../src/app/api/voices/create/route");
  const { POST: rpc } = await import("../src/app/api/trpc/[trpc]/route");
  const request = new Request("http://localhost/", { method: "POST" });
  assert.equal((await upload(request)).status, 503);
  assert.equal((await rpc(request)).status, 503);
}

void checkPreview();
