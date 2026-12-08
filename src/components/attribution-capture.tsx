"use client";

import { useEffect } from "react";
import { ATTRIBUTION_COOKIE, type RawAttribution } from "@/lib/attribution";

/**
 * Remembers where a visitor first came from (UTM tags, a Google Ads click, a ?ref= link or the referring site)
 * in a first-party cookie for 90 days. Runs in the browser so cached pages stay cacheable; sign-up reads it.
 */
export function AttributionCapture() {
  useEffect(() => {
    if (document.cookie.split("; ").some((c) => c.startsWith(`${ATTRIBUTION_COOKIE}=`))) return;
    const q = new URLSearchParams(location.search);
    const pick = (k: string) => q.get(k)?.slice(0, 80) || undefined;
    let r: string | undefined;
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : "";
      if (host && host !== location.hostname) r = host;
    } catch {
      // Unreadable referrer: treat as direct.
    }
    const data: RawAttribution = {
      s: pick("utm_source"),
      m: pick("utm_medium"),
      c: pick("utm_campaign"),
      ...(q.has("gclid") || q.has("gbraid") || q.has("wbraid") ? { g: 1 as const } : {}),
      ref: pick("ref"),
      r,
      l: location.pathname.slice(0, 200),
      t: Date.now(),
    };
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(data))}; Max-Age=${60 * 60 * 24 * 90}; Path=/; SameSite=Lax${secure}`;
  }, []);
  return null;
}
