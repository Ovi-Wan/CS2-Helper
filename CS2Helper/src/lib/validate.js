// The gatekeeper. Everything that comes from outside the code (backups, shared links, localStorage)
// passes through here before the app touches it. Unknown fields are dropped, text is capped,
// and anything that could reach the game console or a video player is rebuilt from parsed parts.
import { maps } from "../data/mapsConfig";
import { parsePosition, SIDES, TYPES, videoIdFrom } from "./lineups";

export const LIMITS = { name: 80, notes: 600, lineups: 500, plans: 100, steps: 24, marks: 3000, file: 2_000_000, share: 12_000 };

const MAP_IDS = new Set(maps.map((m) => m.id));
const AREA = /^[A-Za-z]{1,32}$/;
const MARK = /^([a-z0-9]{1,16})\/(ct|t)\/([\w-]{1,32})$/;
const KEYS = ["W", "A", "S", "D", "CTRL", "SHIFT"];
const THROWS = ["Stand still", "Jumpthrow", "Runthrow"];
const EDGE = 20_000; // no CS2 map reaches further than this from its centre

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const has = (table, key) => typeof key === "string" && Object.hasOwn(table, key);

// Plain text only: no control characters, no invisible direction overrides, capped length.
export function cleanText(value, max, multiline = false) {
  if (typeof value !== "string") return "";
  const text = value
    .slice(0, max * 4)
    .normalize("NFC")
    .replace(multiline ? /[^\P{C}\n]/gu : /\p{C}/gu, "");
  return text.trim().slice(0, max);
}

const number = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);

export const newId = (prefix) => {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `${prefix}-${[...bytes].map((b) => (b % 36).toString(36)).join("")}`;
};
const keepId = (id, prefix) => (typeof id === "string" && new RegExp(`^${prefix}-[a-z0-9]{1,24}$`).test(id) ? id : newId(prefix));

export function cleanLineup(raw) {
  if (!isObject(raw) || !MAP_IDS.has(raw.map) || !has(SIDES, raw.side) || !has(TYPES, raw.type)) return null;
  const name = cleanText(raw.name, LIMITS.name);
  if (!name) return null;
  const parts = typeof raw.action === "string" ? raw.action.slice(0, 100).split("+").map((s) => s.trim()) : [];
  const action = [...KEYS.filter((k) => parts.includes(k)), THROWS.find((k) => parts.includes(k))].filter(Boolean).join(" + ");
  const video = typeof raw.videoUrl === "string" ? videoIdFrom(raw.videoUrl.slice(0, 200)) : null;
  // Rebuilt from numbers, so a shared lineup can never smuggle another console command.
  const position = typeof raw.position === "string" ? (parsePosition(raw.position.slice(0, 300))?.command ?? "") : "";
  const area = (v) => (typeof v === "string" && AREA.test(v) ? v : "");
  return {
    id: keepId(raw.id, "my"),
    map: raw.map,
    side: raw.side,
    type: raw.type,
    name,
    site: ["A", "B", "Mid"].includes(raw.site) ? raw.site : "",
    target: area(raw.target),
    origin: area(raw.origin),
    position,
    action,
    videoUrl: video ? `https://www.youtube.com/embed/${video}` : "",
    description: cleanText(raw.description, LIMITS.notes, true),
  };
}

const cleanPoint = (p) => {
  if (!Array.isArray(p) || p.length !== 3) return null;
  const out = p.map((n) => number(n, -EDGE, EDGE));
  return out.includes(null) ? null : out.map(Math.round);
};

export function cleanPlan(raw) {
  if (!isObject(raw) || !MAP_IDS.has(raw.map) || !has(SIDES, raw.side)) return null;
  const steps = list(raw.steps, LIMITS.steps)
    .map((s) => {
      if (!isObject(s) || !(s.type === "run" || has(TYPES, s.type))) return null;
      const from = cleanPoint(s.from);
      const to = cleanPoint(s.to);
      if (!from || !to) return null;
      return { type: s.type, from, to, at: Math.round((number(s.at, 0, 115) ?? 0) * 2) / 2 };
    })
    .filter(Boolean);
  return { id: keepId(raw.id, "plan"), map: raw.map, side: raw.side, name: cleanText(raw.name, LIMITS.name) || "Untitled plan", steps };
}

function cleanMarks(raw) {
  if (!isObject(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw)
      .slice(0, LIMITS.marks)
      .filter(([key, v]) => MAP_IDS.has(key.match(MARK)?.[1]) && v)
      .map(([key, v]) => [key, number(v, 1, 1e14) ?? 1])
  );
}

const unique = (items) => [...new Map(items.filter(Boolean).map((i) => [i.id, i])).values()];

export function cleanStore(raw) {
  const src = isObject(raw) ? raw : {};
  const quiz = {};
  for (const id of MAP_IDS) {
    const best = isObject(src.quiz) && Object.hasOwn(src.quiz, id) ? src.quiz[id] : null;
    const score = number(best?.score, 0, 10);
    const seconds = number(best?.seconds, 0, 36_000);
    if (score !== null && seconds !== null) quiz[id] = { score, seconds };
  }
  return {
    learned: cleanMarks(src.learned),
    saved: cleanMarks(src.saved),
    custom: unique(list(src.custom, LIMITS.lineups).map(cleanLineup)),
    plans: unique(list(src.plans, LIMITS.plans).map(cleanPlan)),
    quiz,
    last: typeof src.last === "string" && MARK.test(src.last) ? src.last : null,
  };
}
