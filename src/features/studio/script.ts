export type Pronunciation = { spelling: string; spoken: string };

export function downloadText(name: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  link.download = name + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function pronounce(text: string, entries: Pronunciation[]) {
  if (!entries.length) return text;
  const words = new Map(entries.map(({ spelling, spoken }) => [spelling.toLowerCase(), spoken]));
  const alternatives = [...words.keys()]
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}_])(?:${alternatives})(?![\\p{L}\\p{M}\\p{N}_])`,
    "giu",
  );
  return text.replace(pattern, (word) => words.get(word.toLowerCase()) ?? word);
}

export function readingQueue(text: string, language: string, start = 0, end = text.length) {
  const excerpt = text.slice(start, end);
  const queue: { start: number; end: number }[] = [];
  const sentences = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(language || undefined, { granularity: "sentence" }).segment(excerpt)
    : excerpt.matchAll(/[^.!?\n]+[.!?]*/gu);

  for (const sentence of sentences) {
    const content = "segment" in sentence ? sentence.segment : sentence[0];
    // Keep long sentences short enough for mobile speech engines.
    for (const chunk of content.matchAll(/\S.{0,159}(?=\s|$)|\S{1,160}/gu)) {
      const offset = start + sentence.index + chunk.index;
      queue.push({ start: offset, end: offset + chunk[0].trimEnd().length });
    }
  }
  return queue;
}

export function estimate(text: string, language: string, rate: number, target: number, pace = Math.round(150 * rate)) {
  const words = typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter(language || undefined, { granularity: "word" }).segment(text)]
        .filter((word) => word.isWordLike).length
    : text.match(/\S+/g)?.length ?? 0;
  const seconds = Math.ceil(60 * words / pace);
  const budget = Math.floor(target * pace / 60);
  return {
    words, pace, seconds, budget,
    cut: Math.max(0, words - budget),
    requiredPace: Math.ceil(words * 60 / target),
  };
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
