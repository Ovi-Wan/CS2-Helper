// Turns a plan's steps into what the 3D model draws.
import { findRoute, tileAt } from "./geometry";

export const PACE = 2; // plans play back at twice real speed
export const RUN_COLORS = { t: "#ffc24a", ct: "#7cc4ff" };

export const areaName = (geo, [x, y, z]) => geo.places[tileAt(geo, x, y, z)?.place]?.name ?? "the map";
export const runRoute = (geo, from, to) => findRoute(geo, tileAt(geo, ...from), tileAt(geo, ...to));

export function describePlan(geo, plan) {
  return plan.steps.map((step) => {
    const route = step.type === "run" ? runRoute(geo, step.from, step.to) : null;
    return { ...step, route, start: areaName(geo, step.from), end: areaName(geo, step.to), done: step.at + (route?.seconds ?? 0) };
  });
}

export function planScene(steps, side) {
  return {
    throws: steps.filter((s) => s.type !== "run").map((s) => ({ type: s.type, from: s.from, to: s.to, delay: s.at / PACE })),
    routes: steps.filter((s) => s.route).map((s) => ({ points: s.route.points, seconds: s.route.seconds, delay: s.at, pace: PACE, color: RUN_COLORS[side] })),
    labels: steps.map((s, i) => ({ id: `step${i}`, at: s.to, text: i + 1, kind: s.type === "run" ? "place" : "goal", priority: 9 - i * 0.1, always: true, lift: s.type === "run" ? 1 : 2.6 })),
  };
}

// A grenade thrown where a run ends should wait for the player to arrive.
export function suggestTime(steps, from) {
  const arriving = steps.filter((s) => s.type === "run" && Math.hypot(s.to[0] - from[0], s.to[1] - from[1]) < 220);
  return arriving.length ? Math.ceil(Math.min(...arriving.map((s) => s.done)) * 2) / 2 : 0;
}
