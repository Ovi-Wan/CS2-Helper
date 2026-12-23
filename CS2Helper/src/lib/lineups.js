// Turns the raw entries in data/*-lineups.js into one consistent shape for the UI.
import { lineupsData, maps } from "../data/mapsConfig";
import { knownAreas } from "../data/callouts";

import smokeImg from "../assets/img/smoke.webp";
import mollyImg from "../assets/img/molly.webp";
import flashImg from "../assets/img/flash.webp";
import heImg from "../assets/img/hegrenade.webp";

export const TYPES = {
  smoke: { label: "Smoke", plural: "Smokes", icon: smokeImg, color: "#dfe7e8" },
  flash: { label: "Flashbang", plural: "Flashbangs", icon: flashImg, color: "#ffe98a" },
  molly: { label: "Molotov", plural: "Molotovs", icon: mollyImg, color: "#ff8a4c" },
  heGrenade: { label: "HE grenade", plural: "HE grenades", icon: heImg, color: "#a8d46f" },
};

export const SIDES = { ct: "CT", t: "T" };

const SITE_AREA = { A: "BombsiteA", B: "BombsiteB", Mid: "Middle" };
const NUM = "(-?\\d+(?:\\.\\d+)?)";
const SETPOS = new RegExp(`setpos(?:_exact)?\\s+${NUM}\\s+${NUM}\\s+${NUM}`);
const SETANG = new RegExp(`setang(?:_exact)?\\s+${NUM}\\s+${NUM}`);

export function parsePosition(text = "") {
  const pos = text.match(SETPOS);
  if (!pos) return null;
  const ang = text.match(SETANG);
  if (pos.slice(1).some((n) => Math.abs(n) > 32768)) return null;
  const command = `setpos ${pos.slice(1).join(" ")}` + (ang ? `;setang ${ang[1]} ${ang[2]} 0.000000` : "");
  return { x: +pos[1], y: +pos[2], z: +pos[3], command };
}

export function videoIdFrom(url = "") {
  const m = url.trim().match(/(?:youtu\.be\/|\/embed\/|\/shorts\/|\/live\/|[?&]v=)([\w-]{11})/) ?? url.trim().match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}

// "+ CTRL + Jumpthrow" -> ["CTRL", "Jumpthrow"]
export function parseAction(action = "") {
  const parts = action
    .replace(/[()]/g, "+")
    .split("+")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.map((p) => (/^normal throw$/i.test(p) ? "Stand still" : p));
}

// Early entries use code-style names (InstaSmokeSP1, flashMid). Show those as plain words.
function readableName(name) {
  const spawn = name.match(/^InstaSmokeSP(\d+)$/i);
  if (spawn) return `Instant smoke, spawn ${spawn[1]}`;
  if (/\s/.test(name)) return name.trim().replace(/\s+-\s+/g, ", ").replace(/(Spawn|Version)/, (w) => w.toLowerCase());
  const words = name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
  const plain = words.replace(/^he Grenade/i, "HE grenade").replace(/ Ct Side\b/i, ", CT side").replace(/^molly/i, "Molotov");
  return plain.charAt(0).toUpperCase() + plain.slice(1).replace(/ Mid$/, " mid");
}

// Finds which callout a lineup lands on from its name ("Smoke Connector" -> Connector).
function targetArea(mapId, item) {
  if (item.target) return item.target;
  const name = ` ${item.name.toLowerCase()} `;
  let best = null;
  for (const { area, names } of knownAreas(mapId)) {
    for (const n of names) {
      const word = n.toLowerCase();
      if (name.includes(` ${word} `) && word.length > (best?.len ?? 0)) best = { area, len: word.length };
    }
  }
  if (best) return best.area;
  const plain = name.match(/ (connector|jungle|stairs|banana|arch|pit|library|ramp|garage|heaven|secret|lobby) /);
  if (plain) return plain[1].charAt(0).toUpperCase() + plain[1].slice(1);
  return SITE_AREA[item.site] ?? null;
}

function normalise(mapId, side, item, mine) {
  const position = parsePosition(item.description) ?? parsePosition(item.position);
  const lines = (item.description ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  let action = item.action;
  const notes = lines.filter((line) => {
    if (SETPOS.test(line) || /^spawn position/i.test(line)) return false;
    if (!action && /^[\w +]*(jumpthrow|runthrow)\.?$/i.test(line)) {
      action = line.replace(/\.$/, "");
      return false;
    }
    return true;
  });
  const spawn = item.name.match(/(?:spawn\s*|SP)(\d+)$/i);
  const videoId = videoIdFrom(item.videoUrl);
  const keys = parseAction(action);
  const name = mine ? item.name : readableName(item.name);
  return {
    key: `${mapId}/${side}/${item.id}`,
    id: String(item.id),
    map: mapId,
    side,
    mine,
    raw: item,
    rawName: item.name,
    name,
    title: name.replace(/, (spawn|version) \d+$/, ""),
    variant: name.match(/, ((?:spawn|version) \d+)$/)?.[1].replace(/^./, (c) => c.toUpperCase()) ?? null,
    type: Object.hasOwn(TYPES, item.type) ? item.type : "smoke",
    site: item.site,
    keys,
    notes: notes.join("\n"),
    position,
    origin: item.origin ?? null,
    target: targetArea(mapId, item),
    spawn: spawn ? +spawn[1] : null,
    videoId,
    ready: Boolean(mine || videoId || keys.length || notes.length || position),
  };
}

// A cleaned lineup from the editor or a shared link, in the shape the UI uses.
export const fromRaw = (item) => normalise(item.map, item.side, item, true);

const builtIn = {};
for (const { id } of maps) {
  builtIn[id] = {};
  for (const side of ["ct", "t"]) {
    builtIn[id][side] = (lineupsData[id]?.[side] ?? []).map((item) => normalise(id, side, item, false));
  }
}

export function getLineups(mapId, side, custom = []) {
  const own = custom.filter((c) => c.map === mapId && c.side === side).map((c) => normalise(mapId, side, c, true));
  return [...(builtIn[mapId]?.[side] ?? []), ...own];
}

export function allLineups(custom = []) {
  return maps.flatMap((m) => ["t", "ct"].flatMap((side) => getLineups(m.id, side, custom)));
}

export function countReady(mapId, custom = []) {
  const n = (side) => getLineups(mapId, side, custom).filter((l) => l.ready).length;
  const t = n("t");
  const ct = n("ct");
  return { t, ct, total: t + ct };
}

export const lineupPath = (l) => `/utility/${l.map}/sides/${l.side}?lineup=${encodeURIComponent(l.id)}`;

export function matches(lineup, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${lineup.name} ${lineup.rawName} ${lineup.notes} ${lineup.keys.join(" ")} ${lineup.site} ${TYPES[lineup.type].plural}`.toLowerCase();
  return q.split(/\s+/).every((word) => hay.includes(word));
}

export const lineupsMatching = (list, query) => (query.trim() ? list.filter((l) => matches(l, query)) : list);

// Text you can paste straight into a data/<map>-<side>-lineups.js file.
export function toDataEntry(item) {
  const fields = { name: item.name, type: item.type, site: item.site, action: item.action, description: item.description, position: item.position, target: item.target, origin: item.origin, videoUrl: item.videoUrl };
  const body = Object.entries(fields)
    .filter(([, v]) => v)
    .map(([k, v]) => `    ${k}: ${JSON.stringify(v)},`)
    .join("\n");
  return `  {\n    id: ${JSON.stringify(item.id)},\n${body}\n  },`;
}
