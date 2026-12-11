// Shared catalog data for the agent wizard and the Avatars page.
//
// Avatars now come from GET /api/avatars/catalogue (MuseTalk + LiveAvatar +
// the owner's own uploads). MUSETALK_AVATARS below is the offline fallback
// `lib/api/avatars.ts` falls back to when that call fails — keep the ids in
// sync with the backend's _MUSETALK_AVATARS list.

export interface AvatarItem {
  id: string;
  name: string;
  description: string;
  preview_url: string;
  kind: "video" | "photo";
}

export const MUSETALK_AVATARS: AvatarItem[] = [
  { id: "ava", name: "Ava", description: "Professional female presenter", preview_url: "/avatars/Ava.png", kind: "video" },
  { id: "yongen", name: "Yongen", description: "Default demo avatar", preview_url: "/avatars/Yongen.png", kind: "video" },
  { id: "maya", name: "Maya", description: "Default demo avatar", preview_url: "/avatars/maya.png", kind: "video" },
  { id: "mayamid", name: "Maya (Mid Quality)", description: "Default demo avatar", preview_url: "/avatars/maya.png", kind: "video" },
  { id: "ava4", name: "Ava (Low Quality)", description: "Default demo avatar", preview_url: "/avatars/Ava.png", kind: "video" },
  { id: "sidhart", name: "Sidharth", description: "Friendly Indian male avatar", preview_url: "/avatars/sidharth.png", kind: "video" },
  { id: "sidhartmid", name: "Sidharth (Mid Quality)", description: "Friendly Indian male avatar", preview_url: "/avatars/sidharth.png", kind: "video" },
  { id: "theo", name: "Theo", description: "Corporate support rep from Oceania", preview_url: "/avatars/theo.png", kind: "video" },
  { id: "attorneyX", name: "Attorney X", description: "Formal legal-counsel presenter", preview_url: "/avatars/attorneyX.jpeg", kind: "video" },
];

export interface VoiceItem {
  id: string;
  name: string;
  description: string;
  language: string;
  gender: string;
  previewUrl: string;
}

export const CARTESIA_VOICES: VoiceItem[] = [
  { id: "47c38ca4-5f35-497b-b1a3-415245fb35e1", name: "Daniel", description: "Deep, crisp, professional corporate American male", language: "en", gender: "Masculine", previewUrl: "./voice/daniel.wav" },
  { id: "db6b0ed5-d5d3-463d-ae85-518a07d3c2b4", name: "Skylar", description: "Warm, empathetic conversational American female", language: "en", gender: "Feminine", previewUrl: "./voice/sarah.wav" },
  { id: "95d51f79-c397-46f9-b49a-23763d3eaa2d", name: "Arushi", description: "Natural English / Hindi hybrid speaker", language: "hi", gender: "Feminine", previewUrl: "./voice/arushi.wav" },
  { id: "62ae83ad-4f6a-430b-af41-a9bede9286ca", name: "British Reading Lady", description: "Elegant Received Pronunciation storyteller", language: "en", gender: "Feminine", previewUrl: "./voice/british.wav" },
  { id: "79f8b5fb-2cc8-479a-80df-29f7a7cf1a3e", name: "Theo", description: "Friendly, casual corporate support rep from Oceania", language: "en", gender: "Masculine", previewUrl: "./voice/theo.wav" },
];

export const LANGUAGES = [
  { value: "en", label: "English", flag: "🇺🇸" },
  { value: "hi", label: "Hindi", flag: "🇮🇳" },
  { value: "es", label: "Spanish", flag: "🇪🇸" },
  { value: "fr", label: "French", flag: "🇫🇷" },
  { value: "de", label: "German", flag: "🇩🇪" },
  { value: "pt", label: "Portuguese", flag: "🇵🇹" },
  { value: "it", label: "Italian", flag: "🇮🇹" },
  { value: "nl", label: "Dutch", flag: "🇳🇱" },
  { value: "ja", label: "Japanese", flag: "🇯🇵" },
  { value: "zh", label: "Chinese", flag: "🇨🇳" },
];

/**
 * The 28 codes the backend accepts in `supported_languages`. Unknown codes are
 * silently dropped server-side, so this list is the source of truth for the UI.
 * `autoDetect` languages switch on their own when heard; the rest share a script
 * with another language (Devanagari, Arabic, CJK, Latin, Cyrillic…) and only
 * switch when the visitor asks.
 */
export const MULTILINGUAL_LANGUAGES: {
  value: string;
  label: string;
  autoDetect: boolean;
}[] = [
  { value: "en", label: "English", autoDetect: false },
  { value: "hi", label: "Hindi", autoDetect: false },
  { value: "es", label: "Spanish", autoDetect: false },
  { value: "fr", label: "French", autoDetect: false },
  { value: "de", label: "German", autoDetect: false },
  { value: "pt", label: "Portuguese", autoDetect: false },
  { value: "it", label: "Italian", autoDetect: false },
  { value: "nl", label: "Dutch", autoDetect: false },
  { value: "sv", label: "Swedish", autoDetect: false },
  { value: "pl", label: "Polish", autoDetect: false },
  { value: "ru", label: "Russian", autoDetect: false },
  { value: "tr", label: "Turkish", autoDetect: false },
  { value: "ar", label: "Arabic", autoDetect: false },
  { value: "ur", label: "Urdu", autoDetect: false },
  { value: "zh", label: "Chinese", autoDetect: false },
  { value: "id", label: "Indonesian", autoDetect: false },
  { value: "vi", label: "Vietnamese", autoDetect: false },
  { value: "mr", label: "Marathi", autoDetect: false },
  { value: "ja", label: "Japanese", autoDetect: true },
  { value: "ko", label: "Korean", autoDetect: true },
  { value: "th", label: "Thai", autoDetect: true },
  { value: "bn", label: "Bengali", autoDetect: true },
  { value: "gu", label: "Gujarati", autoDetect: true },
  { value: "pa", label: "Punjabi", autoDetect: true },
  { value: "ta", label: "Tamil", autoDetect: true },
  { value: "te", label: "Telugu", autoDetect: true },
  { value: "kn", label: "Kannada", autoDetect: true },
  { value: "ml", label: "Malayalam", autoDetect: true },
];

/** Keep only accepted codes, de-duplicated, in catalogue order. */
export function normalizeLanguages(codes: readonly string[] | null | undefined): string[] {
  const set = new Set(codes ?? []);
  return MULTILINGUAL_LANGUAGES.map((l) => l.value).filter((c) => set.has(c));
}

export const PERSONALITIES = [
  "Friendly and Professional",
  "Warm and Empathetic",
  "Energetic and Persuasive",
  "Calm and Concise",
  "Playful and Witty",
  "Formal and Authoritative",
];
