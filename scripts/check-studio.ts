import assert from "node:assert/strict";
import { clock, estimate, pronounce, readingQueue } from "../src/features/studio/script";

const script = "Skip this.  Here we go!\nCafé anyone?  Skip that.";
const selected = readingQueue(script, "en", 10, script.indexOf("Skip that"));
assert.deepEqual(selected.map(({ start, end }) => script.slice(start, end)), ["Here we go!", "Café anyone?"]);
assert.deepEqual(readingQueue("  \n ", ""), []);
const long = "🌱".repeat(400);
const parts = readingQueue(long, "en").map(({ start, end }) => long.slice(start, end));
assert.equal(parts.length, 3);
assert.equal(parts.join(""), long);
assert(parts.every((part) => part.isWellFormed()));

assert.equal(pronounce("Art artful ART class C++ Chat.GPT ChatXGPT", [
  { spelling: "Art", spoken: "aRt" },
  { spelling: "art class", spoken: "lesson" },
  { spelling: "C++", spoken: "see plus plus" },
  { spelling: "Chat.GPT", spoken: "$1" },
]), "aRt artful lesson see plus plus $1 ChatXGPT");
assert.deepEqual(estimate("hello ".repeat(90), "en", 1, 30), {
  words: 90, seconds: 36, pace: 150, budget: 75, cut: 15, requiredPace: 180,
});
assert.equal(estimate("one two three", "en", 2, 30).cut, 0);
assert.equal(estimate(" ", "en", 1, 30).seconds, 0);
assert.equal(clock(61), "1:01");
