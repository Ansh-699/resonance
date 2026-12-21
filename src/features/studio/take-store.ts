import { z } from "zod";
import { readRecording, type ClipSettings } from "./recording-wav";

export const MAX_TAKE_NOTES = 100;
export const MAX_NOTE_LENGTH = 160;

const savedTake = z.object({
  id: z.string().min(1),
  number: z.int().positive(),
  project: z.string(),
  title: z.string(),
  words: z.int().nonnegative(),
  target: z.number().positive(),
  created: z.number().positive(),
  favorite: z.boolean(),
  notes: z.array(z.object({
    at: z.number().nonnegative(),
    text: z.string().trim().min(1).max(MAX_NOTE_LENGTH),
  })).max(MAX_TAKE_NOTES).default([]),
  original: z.instanceof(Blob),
  clip: z.object({
    blob: z.instanceof(Blob),
    start: z.number().nonnegative(),
    end: z.number().positive(),
    normalize: z.boolean().optional(),
    fadeIn: z.boolean().optional(),
    fadeOut: z.boolean().optional(),
  }),
  revision: z.int().nonnegative(),
});

export type Clip = ClipSettings & { blob: Blob };
export type Take = Omit<z.infer<typeof savedTake>, "original"> & {
  recording: Awaited<ReturnType<typeof readRecording>>;
  dirty?: boolean;
};

// Notes stay on the original timeline so undoing a trim brings every cue back.
export function noteOffset(at: number, clip: Clip) {
  return at < clip.start || at > clip.end ? null : at - clip.start;
}

export function audacityLabels({ notes, clip }: Take) {
  return notes.map(({ at, text }) => {
    const seconds = noteOffset(at, clip)?.toFixed(6);
    // Audacity point labels use equal start and end times in seconds.
    return seconds ? `${seconds}\t${seconds}\t${text.replace(/[\r\n\t]+/g, " ")}\n` : "";
  }).join("");
}

export async function restoreTake(raw: unknown): Promise<Take> {
  const { original, ...data } = savedTake.parse(raw);
  const recording = await readRecording(original);
  if (data.notes.some(note => note.at > recording.duration)) throw new Error("Invalid note time");
  const { blob, start, end } = data.clip;
  const rendered = await readRecording(blob);
  if (start >= end || end > recording.duration + 0.001 || Math.abs(rendered.duration - (end - start)) > 0.002) {
    throw new Error("Invalid edit region");
  }
  return { ...data, recording };
}

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("resonance-takes", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("takes", { keyPath: ["scope", "id"] });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// The second component is always a string, which sorts before any array in IndexedDB.
function scopeRange(scope: string) {
  return IDBKeyRange.bound([scope], [scope, []]);
}

export async function loadTakes(scope: string) {
  const db = await database();
  try {
    const request = db.transaction("takes").objectStore("takes").getAll(scopeRange(scope));
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const restored = await Promise.allSettled(rows.map(restoreTake));
    const takes = restored.flatMap(row => row.status === "fulfilled" ? row.value : []);
    return { takes: takes.sort((a, b) => b.created - a.created), unreadable: rows.length - takes.length };
  } finally {
    db.close();
  }
}

export async function changeTakes(scope: string, action: "save" | "delete", take: Take): Promise<void>;
export async function changeTakes(scope: string, action: "clear"): Promise<void>;
export async function changeTakes(scope: string, action: "save" | "delete" | "clear", take?: Take) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("takes", "readwrite");
      const store = tx.objectStore("takes");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      if (!take) {
        store.delete(scopeRange(scope));
        return;
      }
      const key = [scope, take.id];
      const previous = store.get(key);
      previous.onsuccess = () => {
        // A stale tab must never overwrite a newer edit or recreate a deleted take.
        if ((previous.result?.revision ?? 0) !== take.revision) {
          reject(new Error("Another tab changed this take. Download your WAV before reloading."));
          return;
        }
        if (action === "delete") store.delete(key);
        else {
          const raw = savedTake.parse({ ...take, original: take.recording.blob });
          store.put({ ...raw, scope, revision: take.revision + 1 });
        }
      };
    });
  } finally {
    db.close();
  }
}
