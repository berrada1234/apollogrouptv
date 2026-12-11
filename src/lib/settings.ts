import "server-only";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";

/** Used whenever the saved WhatsApp number is empty, so the WhatsApp buttons always have a number. */
export const DEFAULT_WHATSAPP = "12342881749";

const url = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);

export const settingsSchemas = {
  general: z.object({
    brandName: z.string().trim().min(2).max(80),
    tagline: z.string().trim().max(160),
    supportEmail: z.union([z.literal(""), z.email()]),
    supportPhone: z.string().trim().max(40),
    supportHours: z.string().trim().max(120),
    // International format digits only, e.g. 15551234567 — enables WhatsApp buttons.
    whatsapp: z.union([z.literal(""), z.string().trim().regex(/^\d{7,15}$/, "Digits only, with country code")]),
    address: z.string().trim().max(240),
  }),
  social: z.object({
    x: url,
    facebook: url,
    instagram: url,
    youtube: url,
    telegram: url,
    tiktok: url.default(""),
    pinterest: url.default(""),
    linkedin: url.default(""),
    reddit: url.default(""),
    quora: url.default(""),
    tumblr: url.default(""),
    // A WhatsApp channel or community link (chat buttons use the WhatsApp number in General).
    whatsapp: url.default(""),
    // Listing and review profiles: Organization.sameAs only (Mastodon also gets a footer icon with rel="me").
    mastodon: url.default(""),
    crunchbase: url.default(""),
    trustpilot: url.default(""),
    sitejabber: url.default(""),
  }),
  seo: z.object({
    defaultTitle: z.string().trim().min(5).max(70),
    defaultDescription: z.string().trim().min(20).max(170),
    googleSiteVerification: z.string().trim().max(120),
  }),
  referral: z.object({
    // Rewards are never advertised while `enabled` is false.
    enabled: z.boolean(),
    rewardDescription: z.string().trim().max(240),
    qualifyingRule: z.string().trim().max(500),
  }),
  apps: z.object({
    // App-wide details shown on Apps & Guides. Blank values are simply hidden.
    appVersion: z.string().trim().max(20).default(""),
    appTagline: z.string().trim().max(400).default(""),
    releaseNotes: z.string().trim().max(2000).default(""),
    // Three headline figures on Apps & Guides ("Label | Value" per line). The owner is responsible for keeping them true.
    stats: z.string().trim().max(300).default(""),
    // Link encoded in the QR code (e.g. a page that redirects to the right download).
    qrUrl: url.default(""),
    // Third-party players ("Name | Status" per line) and the note shown above them.
    players: z.string().trim().max(1000).default(""),
    playersNote: z.string().trim().max(600).default(""),
    platforms: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(60),
          verified: z.boolean(),
          downloadUrl: url,
          instructions: z.string().trim().max(2000),
          method: z.string().trim().max(80).default(""),
          downloadLabel: z.string().trim().max(40).default(""),
          // Values the customer types elsewhere ("Label | value" per line), e.g. a Downloader code or server URL.
          copyItems: z.string().trim().max(600).default(""),
        }),
      )
      .max(20),
  }),
  legal: z.object({
    // Policies show a “draft” notice until the owner approves them here.
    approved: z.boolean(),
    lastUpdated: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    entityName: z.string().trim().max(160),
    entityAddress: z.string().trim().max(300),
    governingLaw: z.string().trim().max(120),
    officialDomain: z.string().trim().max(120),
    refundTerms: z.string().trim().max(4000),
    // What the Apollo TV app itself collects (it isn't part of this codebase) and where servers are hosted.
    appDataPractices: z.string().trim().max(1500).default(""),
    hostingRegion: z.string().trim().max(160).default(""),
    dmcaAgentName: z.string().trim().max(160),
    dmcaAgentEmail: z.union([z.literal(""), z.email()]),
    dmcaAgentAddress: z.string().trim().max(300),
  }),
  // Homepage hero claims. The owner is responsible for keeping these true; blank hides an item.
  highlights: z.object({
    moneyBackDays: z.union([z.literal(""), z.string().trim().regex(/^\d{1,3}$/, "Days as a number, e.g. 7")]),
    liveChannels: z.string().trim().max(20),
    moviesShows: z.string().trim().max(20),
    // Proof bar under the hero. Blank = use live data (approved reviews, verified members).
    rating: z.union([z.literal(""), z.string().trim().regex(/^([0-4](\.\d)?|5(\.0)?)$/, "A rating from 0 to 5, e.g. 4.8")]).default(""),
    reviewCount: z.string().trim().max(20).default(""),
    members: z.string().trim().max(20).default(""),
  }),
  // How customers pay, shown on Plans & Billing. Only list methods you actually accept.
  payments: z.object({
    intro: z.string().trim().max(600).default(""),
    // One method per line, e.g. "Bitcoin" or "Bank transfer".
    methods: z.string().trim().max(400).default(""),
    // "Label | https://link" per line — guides that help customers pay (e.g. how to buy crypto).
    guides: z.string().trim().max(1200).default(""),
  }),
  // Bitcoin checkout. The wallet is shown only inside a customer's payment window.
  crypto: z.object({
    btcAddress: z.string().trim().max(120).default(""),
    network: z.enum(["mainnet", "testnet4"]).default("mainnet"),
    priceProvider: z.enum(["coinbase", "kraken", "coingecko"]).default("coinbase"),
    quoteMinutes: z.coerce.number().int().min(5).max(120).default(30),
    reservationMinutes: z.coerce.number().int().min(15).max(1440).default(60),
    minimumUsd: z.coerce.number().min(0).max(100000).default(0),
    confirmations: z.coerce.number().int().min(0).max(6).default(1),
    tolerancePct: z.coerce.number().min(0).max(10).default(1),
  }),
  notifications: z.object({
    adminEmail: z.union([z.literal(""), z.email()]),
    notifyOnNewTicket: z.boolean(),
    notifyOnNewReview: z.boolean(),
  }),
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type Settings = { [K in SettingsKey]: z.infer<(typeof settingsSchemas)[K]> };

export const defaultSettings: Settings = {
  general: {
    brandName: "Apollo Group TV",
    tagline: "Your entertainment, organized.",
    supportEmail: "",
    supportPhone: "",
    supportHours: "",
    // The team WhatsApp (+1 234 288 1749), asked for by the owner 2026-12-04.
    whatsapp: DEFAULT_WHATSAPP,
    address: "",
  },
  social: { x: "", facebook: "", instagram: "", youtube: "", telegram: "", tiktok: "", pinterest: "", linkedin: "", reddit: "", quora: "", tumblr: "", whatsapp: "", mastodon: "", crunchbase: "", trustpilot: "", sitejabber: "" },
  seo: {
    defaultTitle: "Apollo Group TV — Digital Entertainment Platform",
    defaultDescription:
      "Flexible plans, an organized channel catalog, multi-device apps and responsive support from Apollo Group TV.",
    googleSiteVerification: "",
  },
  referral: { enabled: false, rewardDescription: "", qualifyingRule: "" },
  apps: { appVersion: "", appTagline: "", releaseNotes: "", stats: "", qrUrl: "", players: "", playersNote: "", platforms: [] },
  highlights: { moneyBackDays: "7", liveChannels: "22,000+", moviesShows: "90,000+", rating: "", reviewCount: "", members: "" },
  payments: { intro: "", methods: "", guides: "" },
  crypto: {
    btcAddress: "",
    network: "mainnet",
    priceProvider: "coinbase",
    quoteMinutes: 30,
    reservationMinutes: 60,
    minimumUsd: 0,
    confirmations: 1,
    tolerancePct: 1,
  },
  notifications: { adminEmail: "", notifyOnNewTicket: false, notifyOnNewReview: false },
  legal: {
    approved: false,
    lastUpdated: "",
    entityName: "",
    entityAddress: "",
    governingLaw: "",
    officialDomain: "",
    refundTerms: "",
    appDataPractices: "",
    hostingRegion: "",
    dmcaAgentName: "",
    dmcaAgentEmail: "",
    dmcaAgentAddress: "",
  },
};

/** Reads all settings once per request, falling back to defaults per key. */
export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.siteSetting.findMany();
  const result: Settings = structuredClone(defaultSettings);
  for (const row of rows) {
    const key = row.key as SettingsKey;
    if (!(key in settingsSchemas)) continue;
    const parsed = settingsSchemas[key].safeParse({ ...defaultSettings[key], ...(row.value as object) });
    if (parsed.success) (result as Record<SettingsKey, unknown>)[key] = parsed.data;
  }
  if (!result.general.whatsapp) result.general.whatsapp = DEFAULT_WHATSAPP;
  return result;
});
