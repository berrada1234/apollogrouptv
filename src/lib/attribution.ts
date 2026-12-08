/**
 * First-touch traffic source. The browser stores it once, in a first-party cookie (see AttributionCapture),
 * and sign-up copies it into an audit log entry so Admin → Funnel can show sales by source.
 * No third-party script, and nothing here identifies a person.
 */
export const ATTRIBUTION_COOKIE = "agtv_src";
export const ATTRIBUTION_ACTION = "attribution.signup";

/** What the browser stores (short keys keep the cookie small). */
export type RawAttribution = {
  s?: string; // utm_source
  m?: string; // utm_medium
  c?: string; // utm_campaign
  g?: 1; // a Google Ads click id was present
  ref?: string; // ?ref= code (refer-a-friend or a partner link)
  r?: string; // referring host
  l?: string; // landing path
  t?: number; // first seen (ms)
};

export type Attribution = {
  source: string;
  medium: string;
  campaign: string | null;
  referrer: string | null;
  landing: string | null;
  firstSeen: string | null;
};

const clean = (v: unknown, max = 80) =>
  typeof v === "string" ? v.trim().toLowerCase().replace(/[^\w.\-:/ ]/g, "").slice(0, max) || undefined : undefined;

const SEARCH = [/(^|\.)google\./, /(^|\.)bing\.com$/, /(^|\.)duckduckgo\.com$/, /(^|\.)yahoo\./, /(^|\.)yandex\./, /(^|\.)ecosia\.org$/, /(^|\.)brave\.com$/];
const AI: [RegExp, string][] = [
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, "chatgpt"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/^gemini\.google\.com$/, "gemini"],
  [/(^|\.)copilot\.microsoft\.com$/, "copilot"],
  [/(^|\.)claude\.ai$/, "claude"],
];
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "youtube"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)instagram\.com$/, "meta"],
  [/(^|\.)x\.com$|(^|\.)twitter\.com$|^t\.co$/, "x"],
  [/(^|\.)pinterest\./, "pinterest"],
  [/(^|\.)quora\.com$/, "quora"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "linkedin"],
  [/(^|\.)tumblr\.com$/, "tumblr"],
  [/(^|\.)t\.me$|(^|\.)telegram\.org$/, "telegram"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
];

/** Turns the stored cookie into a source / medium pair, in the spirit of GA's default channel rules. */
export function classifyAttribution(raw: RawAttribution | null): Attribution {
  const referrer = clean(raw?.r, 120) ?? null;
  const base = {
    campaign: clean(raw?.c) ?? null,
    referrer,
    landing: typeof raw?.l === "string" ? raw.l.slice(0, 200) : null,
    firstSeen: typeof raw?.t === "number" && Number.isFinite(raw.t) ? new Date(raw.t).toISOString() : null,
  };
  const s = clean(raw?.s);
  if (s) return { source: s, medium: clean(raw?.m) ?? "(none)", ...base };
  if (raw?.g) return { source: "google", medium: "cpc", ...base };
  const ref = clean(raw?.ref, 40);
  if (ref) return { source: `ref:${ref}`, medium: "referral-link", ...base };
  if (referrer) {
    if (SEARCH.some((re) => re.test(referrer)) && !/^gemini\./.test(referrer)) return { source: referrer.replace(/^www\./, "").split(".")[0], medium: "organic", ...base };
    const ai = AI.find(([re]) => re.test(referrer));
    if (ai) return { source: ai[1], medium: "ai", ...base };
    const social = SOCIAL.find(([re]) => re.test(referrer));
    if (social) return { source: social[1], medium: "social", ...base };
    return { source: referrer.replace(/^www\./, ""), medium: "referral", ...base };
  }
  return { source: "direct", medium: "(none)", ...base };
}

export function parseAttributionCookie(value: string | null | undefined): RawAttribution | null {
  if (!value || value.length > 1500) return null;
  try {
    const data = JSON.parse(value);
    return data && typeof data === "object" ? (data as RawAttribution) : null;
  } catch {
    return null;
  }
}
