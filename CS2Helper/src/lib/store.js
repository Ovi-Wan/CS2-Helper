// Progress, saved lineups, your own lineups and plans. Everything stays in this browser.
import { useSyncExternalStore } from "react";
import { cleanLineup, cleanPlan, cleanStore, LIMITS } from "./validate";

const KEY = "cs2-helper";
const listeners = new Set();
let state = read();

function read() {
  try {
    return cleanStore(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return cleanStore(null);
  }
}

function set(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: the page still works, it just won't remember.
  }
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY && e.key !== null) return;
    state = read();
    listeners.forEach((fn) => fn());
  });
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);

function toggle(bucket, key) {
  const next = { ...state[bucket] };
  if (next[key]) delete next[key];
  else next[key] = Date.now();
  set({ [bucket]: next });
}

export const toggleLearned = (key) => toggle("learned", key);
export const toggleSaved = (key) => toggle("saved", key);
export const setLast = (key) => state.last !== key && set({ last: key });

const upsert = (items, item) => (items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);

export function saveCustom(lineup) {
  const item = cleanLineup(lineup);
  if (!item || (state.custom.length >= LIMITS.lineups && !state.custom.some((c) => c.id === item.id))) return null;
  set({ custom: upsert(state.custom, item) });
  return item;
}

export function deleteCustom(id) {
  const drop = (bucket) => Object.fromEntries(Object.entries(state[bucket]).filter(([k]) => !k.endsWith(`/${id}`)));
  set({ custom: state.custom.filter((c) => c.id !== id), learned: drop("learned"), saved: drop("saved") });
}

export function savePlan(plan) {
  const item = cleanPlan(plan);
  if (!item || (state.plans.length >= LIMITS.plans && !state.plans.some((p) => p.id === item.id))) return null;
  set({ plans: upsert(state.plans, item) });
  return item;
}

export const deletePlan = (id) => set({ plans: state.plans.filter((p) => p.id !== id) });

export function saveQuizScore(mapId, score, seconds) {
  const best = state.quiz[mapId];
  const better = !best || score > best.score || (score === best.score && seconds < best.seconds);
  if (better) set({ quiz: { ...state.quiz, [mapId]: { score, seconds } } });
  return better;
}

export const exportBackup = () => JSON.stringify({ app: "cs2-helper", ...state }, null, 2);

// Adds a backup to what is already here. Throws when the file is not one of ours.
export function importBackup(text) {
  if (typeof text !== "string" || text.length > LIMITS.file) throw new Error("too big");
  const raw = JSON.parse(text);
  const ours = raw && typeof raw === "object" && ["learned", "saved", "custom", "plans", "quiz"].some((k) => Object.hasOwn(raw, k));
  if (!ours) throw new Error("not a backup");
  const incoming = cleanStore(raw);
  set({
    learned: { ...incoming.learned, ...state.learned },
    saved: { ...incoming.saved, ...state.saved },
    quiz: { ...incoming.quiz, ...state.quiz },
    custom: incoming.custom.reduce(upsert, state.custom).slice(0, LIMITS.lineups),
    plans: incoming.plans.reduce(upsert, state.plans).slice(0, LIMITS.plans),
  });
  return { lineups: incoming.custom.length, plans: incoming.plans.length };
}

export const clearEverything = () => set(cleanStore(null));
