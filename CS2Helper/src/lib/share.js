// A lineup or plan packed into a link. The data sits after the # so it is never sent to a server,
// and it goes through validate.js on the way back in.
import { cleanLineup, cleanPlan, LIMITS } from "./validate";

const pack = (value) => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const unpack = (code) => {
  const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
};

const strip = (item) => Object.fromEntries(Object.entries(item).filter(([k, v]) => k !== "id" && v !== ""));

export const shareCode = (kind, item) => `${kind}=${pack(strip(item))}`;
export const shareLink = (kind, item) => `${window.location.origin}/shared#${shareCode(kind, item)}`;

// Accepts a full link or just the code. Returns { kind, item } or null.
export function readShare(text) {
  if (typeof text !== "string" || text.length > LIMITS.share) return null;
  const m = text.trim().match(/(?:^|#)(lineup|plan)=([\w-]+)$/);
  if (!m) return null;
  try {
    const item = (m[1] === "lineup" ? cleanLineup : cleanPlan)(unpack(m[2]));
    return item && { kind: m[1], item };
  } catch {
    return null;
  }
}
