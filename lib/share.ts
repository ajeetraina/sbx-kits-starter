/**
 * Encode a KitConfig into a URL hash and back, so a shared link reproduces the
 * exact form state (the generator is deterministic). JSON → UTF-8 → base64url.
 */

import { emptyConfig, type KitConfig } from "./schema-v3";

export function encodeConfig(c: KitConfig): string {
  const json = JSON.stringify(c);
  const b64 = typeof btoa !== "undefined"
    ? btoa(unescape(encodeURIComponent(json)))
    : Buffer.from(json, "utf-8").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeConfig(s: string): KitConfig | null {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const json =
      typeof atob !== "undefined"
        ? decodeURIComponent(escape(atob(b64)))
        : Buffer.from(b64, "base64").toString("utf-8");
    const parsed = JSON.parse(json);
    // Merge over a fresh default so missing/renamed fields never crash the form.
    return mergeConfig(emptyConfig(parsed.kind === "workload" ? "workload" : "mixin"), parsed);
  } catch {
    return null;
  }
}

/** Shallow-merge known top-level keys; nested objects replaced wholesale when present. */
function mergeConfig(base: KitConfig, p: Partial<KitConfig>): KitConfig {
  return {
    ...base,
    ...p,
    install: { ...base.install, ...(p.install ?? {}) },
    net: { ...base.net, ...(p.net ?? {}) },
    agentContext: { ...base.agentContext, ...(p.agentContext ?? {}) },
    licenses: p.licenses ?? base.licenses,
    env: p.env ?? base.env,
    homeFiles: p.homeFiles ?? base.homeFiles,
    requires: p.requires ?? base.requires,
    credentials: p.credentials ?? base.credentials,
  };
}
