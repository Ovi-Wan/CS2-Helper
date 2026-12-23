import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cspMeta, hostedHeaders } from "../security.config.js";
import { readShare, shareCode } from "../src/lib/share";
import { cleanLineup, cleanPlan, cleanStore, cleanText, LIMITS } from "../src/lib/validate";

const lineup = { map: "mirage", side: "t", type: "smoke", name: "Window", target: "SnipersNest" };
const plan = { map: "nuke", side: "ct", name: "Hold B", steps: [{ type: "run", from: [1, 2, 3], to: [4, 5, 6], at: 1.5 }] };

describe("lineups from outside", () => {
  test("a good one survives", () => expect(cleanLineup(lineup)).toMatchObject(lineup));
  test.each([
    ["wrong map", { map: "__proto__" }], ["wrong side", { side: "constructor" }], ["wrong type", { type: "toString" }],
    ["no name", { name: "   " }], ["name is an object", { name: { a: 1 } }],
  ])("rejected: %s", (_, bad) => expect(cleanLineup({ ...lineup, ...bad })).toBeNull());
  test.each([null, 5, "x", [], undefined])("rejected: %j", (v) => expect(cleanLineup(v)).toBeNull());

  test("console commands can't ride along with a position", () => {
    const out = cleanLineup({ ...lineup, position: 'setpos 1 2 3;setang 4 5 0;quit;bind w "say hacked";exec evil' });
    expect(out.position).toBe("setpos 1 2 3;setang 4 5 0.000000");
  });
  test.each(["javascript:alert(1)", "https://evil.example/embed/", "data:text/html,<script>"])("video address dropped: %s", (videoUrl) =>
    expect(cleanLineup({ ...lineup, videoUrl }).videoUrl).toBe(""));
  test("a video on another site becomes a plain YouTube id", () =>
    expect(cleanLineup({ ...lineup, videoUrl: "https://evil.example/embed/o-lO1WQA7wM" }).videoUrl).toBe("https://www.youtube.com/embed/o-lO1WQA7wM"));
  test("unknown fields and keys are dropped", () => {
    const out = cleanLineup({ ...lineup, extra: 1, action: "W + format c: + Jumpthrow", id: "../../x" });
    expect(out).not.toHaveProperty("extra");
    expect(out.action).toBe("W + Jumpthrow");
    expect(out.id).toMatch(/^my-[a-z0-9]{8}$/);
  });
});

describe("plans, backups and links", () => {
  test("bad steps go, good ones stay", () => {
    const steps = [...plan.steps, { type: "run", from: [1, 2], to: [1, 2, 3] }, { type: "nuke", from: [0, 0, 0], to: [0, 0, 0] }, { type: "smoke", from: [NaN, 0, 0], to: [0, 0, 0] }];
    expect(cleanPlan({ ...plan, steps }).steps).toEqual(plan.steps);
  });
  test("numbers and counts are capped", () => {
    const out = cleanPlan({ ...plan, steps: Array(999).fill({ type: "flash", from: [9e9, 0, 0], to: [0, 0, 0], at: 1e9 }) });
    expect(out.steps).toHaveLength(LIMITS.steps);
    expect(out.steps[0]).toMatchObject({ from: [20000, 0, 0], at: 115 });
  });
  test("prototype pollution does nothing", () => {
    const out = cleanStore(JSON.parse('{"__proto__":{"evil":1},"learned":{"__proto__":{"evil":1},"mirage/t/1":5},"quiz":{"constructor":{"score":1,"seconds":1}}}'));
    expect({}.evil).toBeUndefined();
    expect(Object.keys(out.learned)).toEqual(["mirage/t/1"]);
    expect(out.quiz).toEqual({});
  });
  test.each([null, [], 4, "x", { custom: "no", plans: 7, learned: [] }])("a broken store becomes an empty one: %j", (v) =>
    expect(cleanStore(v)).toEqual({ learned: {}, saved: {}, custom: [], plans: [], quiz: {}, last: null }));
  test("links survive the round trip, accents included", () => {
    expect(readShare(`https://x.test/shared#${shareCode("plan", cleanPlan({ ...plan, name: "Țintă B 🎯" }))}`).item).toMatchObject({ ...plan, name: "Țintă B 🎯" });
    expect(readShare(shareCode("lineup", cleanLineup(lineup))).item).toMatchObject(lineup);
  });
  test.each(["", "#lineup=", "#plan=%%%", "#lineup=bnVsbA", `#plan=${"A".repeat(20_000)}`, "#admin=e30"])("bad link refused", (v) => expect(readShare(v)).toBeNull());
  test("hidden characters are stripped from text", () => expect(cleanText("a\u202Eb\u0000c\u200Bd\n", 20)).toBe("abcd"));
});

describe("site policy", () => {
  test("no unsafe scripts or styles", () => expect(cspMeta).not.toMatch(/unsafe|\*|http:/));
  test("vercel.json matches security.config.js", () => {
    const file = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
    expect(Object.fromEntries(file.headers[0].headers.map((h) => [h.key, h.value]))).toEqual(hostedHeaders);
  });
});
