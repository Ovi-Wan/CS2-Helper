import { describe, expect, test } from "vitest";
import { knownAreas, spawnArea } from "../src/data/callouts";
import { maps } from "../src/data/mapsConfig";
import { landingPoint, loadGeometry, routeBetween, startPoint } from "../src/lib/geometry";
import { getLineups, matches, parseAction, parsePosition, videoIdFrom } from "../src/lib/lineups";

describe.each(maps.map((m) => m.id))("%s", (id) => {
  test("both sides can walk to both sites in a sensible time", async () => {
    const geo = await loadGeometry(id);
    for (const side of ["t", "ct"])
      for (const site of ["BombsiteA", "BombsiteB"]) {
        const route = routeBetween(geo, spawnArea(id, side), site);
        expect(route.seconds).toBeGreaterThan(3);
        expect(route.seconds).toBeLessThan(35);
      }
  });
  test("every callout exists on the map", async () => {
    const geo = await loadGeometry(id);
    for (const { area } of knownAreas(id)) expect(geo.byArea[area], area).toBeTruthy();
  });
});

test("every Mirage lineup with a guide can be drawn", async () => {
  const geo = await loadGeometry("mirage");
  for (const l of ["t", "ct"].flatMap((s) => getLineups("mirage", s)).filter((l) => l.ready)) expect(landingPoint(geo, l.target), l.name).toBeTruthy();
});
test("all ten T spawns stand on T spawn", async () => {
  const geo = await loadGeometry("mirage");
  const spawns = getLineups("mirage", "t").filter((l) => l.spawn);
  expect(spawns).toHaveLength(10);
  for (const l of spawns) {
    const [x, y] = startPoint(geo, l);
    expect(Math.hypot(x - geo.byArea.TSpawn.x, y - geo.byArea.TSpawn.y)).toBeLessThan(500);
  }
});
test("reads actions, positions and videos", () => {
  expect(parseAction("+ CTRL + Jumpthrow")).toEqual(["CTRL", "Jumpthrow"]);
  expect(parsePosition("setpos 1 -2.5 3")).toMatchObject({ x: 1, y: -2.5, z: 3 });
  expect(videoIdFrom("https://www.youtube.com/watch?v=o-lO1WQA7wM&t=3")).toBe("o-lO1WQA7wM");
  expect(getLineups("mirage", "t").filter((l) => matches(l, "connector smoke"))).toHaveLength(2);
});
