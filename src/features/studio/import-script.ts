import { TEXT_MAX_LENGTH } from "../text-to-speech/data/constants";

const timing = /^\d{1,3}:[0-5]\d:[0-5]\d[,.]\d{3}\s+-->\s+\d{1,3}:[0-5]\d:[0-5]\d[,.]\d{3}(?:\s+.*)?$/;

function readCaptions(contents: string) {
  return contents.trim().split(/\n(?:[ \t]*\n)+/).map((block) => {
    const lines = block.split("\n");
    if (/^\d+$/.test(lines[0].trim())) lines.shift();
    if (!timing.test(lines.shift()?.trim() ?? "") || !lines.length) {
      throw new Error("Check the SRT timestamps and separate captions with blank lines.");
    }
    return lines.join(" ").replace(/<\/?(?:[ibu]|font)(?:\s[^>]*)?>/gi, "").trim();
  }).join("\n");
}

export function importScript(name: string, contents: string) {
  if (!/\.(txt|srt)$/i.test(name) || contents.includes("\0")) {
    throw new Error("Choose a plain text (.txt) or subtitle (.srt) file.");
  }
  const stem = name.slice(0, -4).trim() || "Imported script";
  let text = contents.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (/\.srt$/i.test(name)) text = readCaptions(text);
  if (!text.trim()) throw new Error("Choose a file that contains text.");

  const sections = [];
  while (text.length > TEXT_MAX_LENGTH) {
    const page = text.slice(0, TEXT_MAX_LENGTH);
    let end = page.lastIndexOf("\n") + 1;
    if (end < TEXT_MAX_LENGTH / 2) end = page.lastIndexOf(" ") + 1;
    if (end < TEXT_MAX_LENGTH / 2) end = TEXT_MAX_LENGTH;
    if (/[\uD800-\uDBFF]/.test(page[end - 1])) end--;
    if (page.slice(0, end).trim()) sections.push(page.slice(0, end));
    text = text.slice(end);
  }
  if (text.trim()) sections.push(text);
  return sections.map((text, i) => {
    const part = sections.length > 1 ? ` · ${i + 1}/${sections.length}` : "";
    return { text, title: stem.slice(0, 80 - part.length).replace(/[\uD800-\uDBFF]$/, "") + part };
  });
}
