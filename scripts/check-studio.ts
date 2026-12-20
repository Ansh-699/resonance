import assert from "node:assert/strict";
import { importScript } from "../src/features/studio/import-script";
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
assert.equal(estimate("word ".repeat(120), "en", 2, 60, 120).seconds, 60);
assert.equal(clock(61), "1:01");

const captions = "1\r\n00:00:00,123 --> 00:00:02,000\r\n<i>Hello</i>\r\nthere!\r\n\r\n2\r\n00:00:03,123 --> 00:00:05,000\r\nBye.";
assert.deepEqual(importScript("Episode.SRT", captions), [{ title: "Episode", text: "Hello there!\nBye." }]);
assert.throws(() => importScript("episode.srt", "1\nA broken cue\n"));
assert.throws(() => importScript("blank.txt", " \t"));
assert.throws(() => importScript("image.png", "image"));
const manuscript = "a".repeat(4999) + "🎤" + "word ".repeat(2200);
const sections = importScript("book.txt", manuscript);
assert.equal(sections.map((piece) => piece.text).join(""), manuscript);
assert.equal(sections[0].title, `book · 1/${sections.length}`);
assert(sections.every(({ text }) => text.length <= 5000 && text.isWellFormed()));
