import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CopyButton from "../components/CopyButton";
import Icon from "../components/Icon";
import Keys from "../components/Keys";
import MapModel from "../components/MapModel";
import MapPanels from "../components/MapPanels";
import RaceBars from "../components/RaceBars";
import { useGeometry } from "../hooks/useGeometry";
import { useMedia, useReducedMotion } from "../hooks/useMedia";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { landingPoint, routeBetween, startPoint } from "../lib/geometry";
import { allLineups, countReady, getLineups, lineupPath } from "../lib/lineups";
import { useStore } from "../lib/store";
import { THEMES, getMapById } from "../data/mapsConfig";
import { panelCount } from "../lib/format";

const spawnSmokes = getLineups("mirage", "t").filter((l) => l.spawn && l.position).sort((a, b) => a.spawn - b.spawn);

export default function Home() {
  useTheme("mirage");
  useTitle();
  const { custom, learned, last } = useStore();
  const [spawn, setSpawn] = useState(1);
  const [touched, setTouched] = useState(false);
  const wide = useMedia("(min-width: 1000px)");
  const reduced = useReducedMotion();
  const geo = useGeometry("mirage");
  const current = spawnSmokes.find((l) => l.spawn === spawn);

  // Until someone picks a spawn, step through them so the idea is clear.
  useEffect(() => {
    if (touched || reduced) return;
    const timer = setInterval(() => setSpawn((s) => (s % spawnSmokes.length) + 1), 5600);
    return () => clearInterval(timer);
  }, [touched, reduced]);

  const pick = (n) => {
    setTouched(true);
    setSpawn(n);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select, dialog")) return;
      if (/^\d$/.test(e.key)) pick(e.key === "0" ? 10 : +e.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const scene = useMemo(() => {
    if (!geo) return { throws: [], labels: [], view: { kind: "overview" } };
    const starts = spawnSmokes.map((l) => ({ l, at: startPoint(geo, l) }));
    const to = landingPoint(geo, "SnipersNest");
    const active = starts.find((s) => s.l.spawn === spawn);
    return {
      throws: [{ from: active.at, to, type: "smoke" }],
      labels: [
        ...starts.map(({ l, at }) => ({
          id: `s${l.spawn}`, at, text: l.spawn === spawn ? `Spawn ${l.spawn}` : "", kind: l.spawn === spawn ? "spawn-on" : "spawn", priority: l.spawn === spawn ? 9 : 5, always: true, lift: l.spawn === spawn ? 3.4 : 0.1,
          onClick: () => pick(l.spawn),
        })),
        { id: "window", at: to, text: "Window", kind: "place", priority: 8, always: true, lift: 3.6 },
        ...["BombsiteA", "BombsiteB", "Middle", "TopofMid", "CTSpawn"].map((area) => {
          const p = geo.byArea[area];
          return { id: area, at: [p.x, p.y, p.z], text: p.name, kind: /Bombsite/.test(area) ? "site" : "place", priority: 2 };
        }),
      ],
    };
  }, [geo, spawn]);

  const pad = useMemo(() => (wide ? { left: 0.41, right: -0.01, top: 0.05 } : { top: 0.02 }), [wide]);
  const tints = useMemo(() => ({ SnipersNest: "#ffc861" }), []);
  const lastLineup = last && allLineups(custom).find((l) => l.key === last);
  const learnedCount = allLineups(custom).filter((l) => learned[l.key]).length;

  return (
    <>
      <section className="hero">
        <div className="hero-stage">
          <MapModel mapId="mirage" throws={scene.throws} labels={scene.labels} tints={tints} pad={pad} angle={0.62} wheelZoom={false} touch={false} tools={false} />
        </div>
        <div className="hero-text">
          <h1>Which spawn did you get?</h1>
          <p className="lede">Pick your Mirage T spawn. You get the instant window smoke for that exact spot, with the keys to press and the position to practise it from.</p>
          <div className="spawn-pick" role="group" aria-label="Mirage T spawn">
            {spawnSmokes.map((l) => (
              <button key={l.spawn} type="button" aria-pressed={l.spawn === spawn} onClick={() => pick(l.spawn)}>{l.spawn}</button>
            ))}
          </div>
          <div className="hero-answer" aria-live={touched ? "polite" : "off"}>
            <p><strong>Spawn {spawn}</strong> <Keys keys={current.keys} /></p>
            <div className="row">
              <Link className="btn btn-main" to={lineupPath(current)} viewTransition><Icon name="play" size={18} />Watch the throw</Link>
              <CopyButton text={`sv_cheats 1;${current.position.command}`} done="Position copied">Copy position</CopyButton>
            </div>
          </div>
        </div>
      </section>

      {lastLineup && (
        <section className="resume">
          <p>You were looking at <strong>{lastLineup.name}</strong> on {getMapById(lastLineup.map).name}. {learnedCount > 0 && `${learnedCount} learned so far.`}</p>
          <Link className="btn" to={lineupPath(lastLineup)} viewTransition>Pick up where you left off</Link>
        </section>
      )}

      <section className="block block-wide">
        <h2>Choose a map</h2>
        <MapPanels to={(m) => `/utility/${m.id}`} detail={(m) => panelCount(countReady(m.id, custom).total)} />
      </section>

      <Rotations />

      <section className="block practice-teaser">
        <div>
          <h2>Set up a practice server in one paste</h2>
          <p>Unlimited grenades, a landing preview and a rethrow key. Switch off what you don’t need, then copy it into the console or save it as a config file.</p>
          <Link className="btn btn-main" to="/practice" viewTransition>Build your config</Link>
        </div>
        <pre className="console" aria-hidden="true">{`sv_cheats 1
sv_infinite_ammo 1
sv_grenade_trajectory_prac_pipreview 1
sv_grenade_trajectory_prac_trailtime 8
bind "n" "sv_rethrow_last_grenade"
mp_restartgame 1`}</pre>
      </section>
    </>
  );
}

const RACES = [
  { map: "mirage", area: "TopofMid" },
  { map: "inferno", area: "Banana" },
  { map: "dust2", area: "LongDoors" },
  { map: "nuke", area: "Ramp" },
];

function Rotations() {
  const [index, setIndex] = useState(1);
  const [near, setNear] = useState(false);
  const stage = useRef(null);
  const race = RACES[index];
  const map = getMapById(race.map);
  const geo = useGeometry(race.map);
  const result = useMemo(() => {
    if (!geo) return null;
    const area = geo.byArea[race.area];
    const t = routeBetween(geo, "TSpawn", race.area);
    const ct = routeBetween(geo, "CTSpawn", race.area);
    return { area, t, ct, routes: [{ points: t.points, seconds: t.seconds, color: "#ffc24a" }, { points: ct.points, seconds: ct.seconds, color: "#7cc4ff" }] };
  }, [geo, race.area]);
  const labels = useMemo(
    () => (result ? [{ id: "goal", at: [result.area.x, result.area.y, result.area.z], text: result.area.name, kind: "place", priority: 5, always: true, lift: 1.6 }] : []),
    [result]
  );
  const theme = THEMES[race.map];

  // The second model is only built when you scroll towards it.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px" });
    seen.observe(stage.current);
    return () => seen.disconnect();
  }, []);

  return (
    <section className="races" style={{ "--ground": theme.ground, "--raise": theme.raise, "--line": theme.line, "--accent": theme.accent }}>
      <div className="races-text">
        <h2>Who gets there first?</h2>
        <p>Routes run on the game’s own walkable floor, so you can see how long either side needs to reach a spot with a knife out.</p>
        <div className="chips" role="group" aria-label="Example">
          {RACES.map((r, i) => (
            <button key={r.map} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
              {getMapById(r.map).name}
            </button>
          ))}
        </div>
        {result && <RaceBars t={result.t.seconds} ct={result.ct.seconds} />}
        <Link className="btn" to={`/callouts/${race.map}?mode=route`} viewTransition>Time any route on {map.name}</Link>
      </div>
      <div className="races-stage" ref={stage}>
        {near && <MapModel mapId={race.map} routes={result?.routes} labels={labels} wheelZoom={false} touch={false} tools={false} />}
      </div>
    </section>
  );
}
