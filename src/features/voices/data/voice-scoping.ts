import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";
import { VOICE_CATEGORY_LABELS } from "./voice-categories";
import waveforms from "./sample-waveforms.json";
import type { VoiceCategory } from "@/generated/prisma/client";

interface VoiceMetadata {
  description: string;
  category: VoiceCategory;
  language: string;
}

export const systemVoiceMetadata: Record<string, VoiceMetadata> = {
  Aaron: {
    description: "Soothing and calm, like a self-help audiobook narrator",
    category: "AUDIOBOOK",
    language: "en-US",
  },
  Abigail: {
    description: "Friendly and conversational with a warm, approachable tone",
    category: "CONVERSATIONAL",
    language: "en-GB",
  },
  Anaya: {
    description: "Polite and professional, suited for customer service",
    category: "CUSTOMER_SERVICE",
    language: "en-IN",
  },
  Andy: {
    description: "Versatile and clear, a reliable all-purpose narrator",
    category: "GENERAL",
    language: "en-US",
  },
  Archer: {
    description: "Laid-back and reflective with a steady, storytelling pace",
    category: "NARRATIVE",
    language: "en-US",
  },
  Brian: {
    description: "Professional and helpful with a clear customer support tone",
    category: "CUSTOMER_SERVICE",
    language: "en-US",
  },
  Chloe: {
    description: "Bright and bubbly with a cheerful, outgoing personality",
    category: "CORPORATE",
    language: "en-AU",
  },
  Dylan: {
    description:
      "Thoughtful and intimate, like a quiet late-night conversation",
    category: "GENERAL",
    language: "en-US",
  },
  Emmanuel: {
    description: "Nasally and distinctive with a quirky, cartoon-like quality",
    category: "CHARACTERS",
    language: "en-US",
  },
  Ethan: {
    description: "Polished and warm with crisp, studio-quality delivery",
    category: "VOICEOVER",
    language: "en-US",
  },
  Evelyn: {
    description: "Warm Southern charm with a heartfelt, down-to-earth feel",
    category: "CONVERSATIONAL",
    language: "en-US",
  },
  Gavin: {
    description: "Calm and reassuring with a smooth, natural flow",
    category: "MEDITATION",
    language: "en-US",
  },
  Gordon: {
    description: "Warm and encouraging with an uplifting, motivational tone",
    category: "MOTIVATIONAL",
    language: "en-US",
  },
  Ivan: {
    description: "Deep and cinematic with a dramatic, movie-character presence",
    category: "CHARACTERS",
    language: "ru-RU",
  },
  Laura: {
    description: "Authentic and warm with a conversational Midwestern tone",
    category: "CONVERSATIONAL",
    language: "en-US",
  },
  Lucy: {
    description: "Direct and composed with a professional phone manner",
    category: "CUSTOMER_SERVICE",
    language: "en-US",
  },
  Madison: {
    description: "Energetic and unfiltered with a casual, chatty vibe",
    category: "PODCAST",
    language: "en-US",
  },
  Marisol: {
    description: "Confident and polished with a persuasive, ad-ready delivery",
    category: "ADVERTISING",
    language: "en-US",
  },
  Meera: {
    description: "Friendly and helpful with a clear, service-oriented tone",
    category: "CUSTOMER_SERVICE",
    language: "en-IN",
  },
  Walter: {
    description: "Old and raspy with deep gravitas, like a wise grandfather",
    category: "NARRATIVE",
    language: "en-US",
  },
};

export const CANONICAL_SYSTEM_VOICE_NAMES = Object.keys(systemVoiceMetadata);

export type VoiceItem = inferRouterOutputs<AppRouter>["voices"]["getAll"]["custom"][number];

const languages = new Intl.DisplayNames(["en"], { type: "language" });
const regions = new Intl.DisplayNames(["en"], { type: "region" });

export function describeVoice(voice: VoiceItem, bundled = false) {
  let language = voice.language;
  let region = "";
  try {
    const locale = new Intl.Locale(voice.language);
    language = languages.of(locale.language) ?? locale.language;
    if (locale.region) region = regions.of(locale.region) ?? locale.region;
  } catch {
    // Older custom voices can have free-form language tags.
  }
  const id = encodeURIComponent(voice.id);
  return {
    ...voice,
    labels: { language, region, category: VOICE_CATEGORY_LABELS[voice.category] },
    locale: [language, region].filter(Boolean).join(", "),
    src: bundled ? `/system-voices/${id}.wav` : `/api/voices/${id}`,
    waveform: bundled ? waveforms[voice.id as keyof typeof waveforms] : undefined,
  };
}

export type Recording = ReturnType<typeof describeVoice>;
type Filters = Partial<Recording["labels"]> & { query?: string };

export function filterVoices(voices: Recording[], { query = "", category, language, region }: Filters) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return voices.filter((voice) => {
    const labels = voice.labels;
    if ((category && labels.category !== category) ||
        (language && labels.language !== language) ||
        (region && labels.region !== region)) return false;
    const text = [voice.name, voice.description, voice.language, ...Object.values(labels)]
      .join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

const bundledVoices = CANONICAL_SYSTEM_VOICE_NAMES.map((name) =>
  describeVoice({ ...systemVoiceMetadata[name], id: name, name, variant: "SYSTEM" }, true)
);

export function getBundledVoices(query = "") {
  return filterVoices(bundledVoices, { query });
}
