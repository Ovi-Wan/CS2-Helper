import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import MapModel from "../components/MapModel";
import RaceBars from "../components/RaceBars";
import SearchField from "../components/SearchField";
import { spawnArea } from "../data/callouts";
import { getMapById } from "../data/mapsConfig";
import { useGeometry } from "../hooks/useGeometry";
import { useMedia } from "../hooks/useMedia";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { routeBetween } from "../lib/geometry";
import { saveQuizScore, useStore } from "../lib/store";

const MODES = [["explore", "Explore"], ["route", "Route"], ["quiz", "Quiz"]];
const OVERVIEW = { kind: "overview" };
const at = (p) => [p.x, p.y, p.z];

export default function CalloutMap() {
  const { map: mapId } = useParams();
  const map = getMapById(mapId);
  if (!map) return <Navigate to="/callouts" replace />;
  return <Table key={mapId} map={map} />;
}

function Table({ map }) {
  useTheme(map.id);
  useTitle(`${map.name} callouts`);
  const [params, setParams] = useSearchParams();
  const mode = MODES.some(([id]) => id === params.get("mode")) ? params.get("mode") : "explore";
  const geo = useGeometry(map.id);
  const wide = useMedia("(min-width: 1000px)");
  const [scene, setScene] = useState({});
  const picker = useRef(null);
  const hover = useRef(null);
  const onPickPlace = useCallback((area) => picker.current?.(area), []);
  const onHoverPlace = useCallback((area) => hover.current?.(area), []);
  const Panel = { explore: Explore, route: Route, quiz: Quiz }[mode];

  return (
    <div className="board board-two">
      <aside className="board-list">
        <header>
          <h1><Link to={`/utility/${map.id}`} viewTransition>{map.name}</Link></h1>
          <div className="switch" role="group" aria-label="Mode">
            {MODES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => setParams(id === "explore" ? {} : { mode: id }, { replace: true })}>{label}</button>
            ))}
          </div>
        </header>
        {geo && <Panel key={mode} geo={geo} map={map} setScene={setScene} picker={picker} hover={hover} params={params} setParams={setParams} />}
        <p className="hint board-note">Floor plan from 2023 navigation data. Newer map updates may differ slightly.</p>
      </aside>
      <div className="board-stage">
        <MapModel mapId={map.id} {...scene} onPickPlace={onPickPlace} onHoverPlace={onHoverPlace} wheelZoom={wide} touch={mode !== "quiz" || wide} />
      </div>
    </div>
  );
}

function useScene(setScene, scene) {
  useEffect(() => {
    setScene(scene);
  }, [setScene, scene]);
}

function useHandler(ref, fn) {
  useEffect(() => {
    ref.current = fn;
    return () => {
      ref.current = null;
    };
  });
}

function Explore({ geo, map, setScene, picker, hover, params, setParams }) {
  const [query, setQuery] = useState("");
  const [hovered, setHovered] = useState(null);
  const wanted = params.get("at");
  const area = wanted && geo.byArea[wanted] ? wanted : null;
  const place = area ? geo.byArea[area] : null;

  const choose = useCallback((next) => setParams(next ? { at: next } : {}, { replace: true }), [setParams]);
  useHandler(picker, (a) => choose(a === area ? null : a));
  useHandler(hover, setHovered);

  const race = useMemo(() => {
    if (!area) return null;
    return { t: routeBetween(geo, spawnArea(map.id, "t"), area), ct: routeBetween(geo, spawnArea(map.id, "ct"), area) };
  }, [geo, map.id, area]);

  const view = useMemo(() => (place ? { kind: "spot", points: [at(place)], size: 24 } : OVERVIEW), [place]);
  const scene = useMemo(() => {
    const tints = {};
    if (hovered) tints[hovered] = "#fff3cf";
    if (area) tints[area] = "#ff9d2e";
    return {
      tints,
      view,
      labels: geo.places.map((p) => ({
        id: p.area, at: at(p), text: p.name,
        kind: p.area === area ? "goal" : /Bombsite/.test(p.area) ? "site" : "place",
        priority: p.area === area ? 9 : p.area === hovered ? 8 : /Bombsite|Spawn/.test(p.area) ? 4 : /Mid/.test(p.area) ? 3 : 1,
        always: p.area === area || p.area === hovered,
        lift: p.area === area ? 1.2 : 0.5,
        onClick: () => choose(p.area),
      })),
    };
  }, [geo, area, view, hovered, choose]);
  useScene(setScene, scene);

  const q = query.trim().toLowerCase();
  const list = [...geo.places].sort((a, b) => a.name.localeCompare(b.name)).filter((p) => !q || [p.name, ...p.aka].some((n) => n.toLowerCase().includes(q)));

  return (
    <>
      {place && (
        <section className="spot">
          <button type="button" className="spot-close" onClick={() => choose(null)} aria-label="Close"><Icon name="close" size={18} /></button>
          <h2>{place.name}</h2>
          {place.aka.length > 0 && <p>Also called {place.aka.join(" or ")}</p>}
          <p className="spot-sub">Time from spawn, knife out</p>
          <RaceBars t={race.t?.seconds} ct={race.ct?.seconds} />
          <button type="button" className="btn" onClick={() => setParams({ mode: "route", from: area }, { replace: true })}>Time a route from here</button>
        </section>
      )}
      <SearchField value={query} onChange={setQuery} placeholder="Find a callout" />
      <ul className="names">
        {list.map((p) => (
          <li key={p.area}>
            <button type="button" aria-current={p.area === area ? "true" : undefined} onClick={() => choose(p.area)} onPointerEnter={() => setHovered(p.area)} onPointerLeave={() => setHovered(null)}>
              <span>{p.name}</span>
              {p.aka.length > 0 && <span className="names-aka">{p.aka.join(", ")}</span>}
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="empty">No callout called “{query}” on {map.name}.</p>}
    </>
  );
}

function Route({ geo, map, setScene, picker, hover, params, setParams }) {
  const valid = (a) => (a && geo.byArea[a] ? a : null);
  const from = valid(params.get("from")) ?? spawnArea(map.id, "ct");
  const to = valid(params.get("to")) ?? (from === "BombsiteB" ? "BombsiteA" : "BombsiteB");
  const [next, setNext] = useState("to");

  const update = (patch) => setParams({ mode: "route", from, to, ...patch }, { replace: true });
  useHandler(picker, (a) => {
    if (!a) return;
    update({ [next]: a });
    setNext(next === "to" ? "from" : "to");
  });
  useHandler(hover, null);

  const route = useMemo(() => routeBetween(geo, from, to), [geo, from, to]);
  const steps = route ? route.through.map((i) => geo.places[i]) : [];

  const scene = useMemo(() => {
    const a = geo.byArea[from];
    const b = geo.byArea[to];
    return {
      tints: { [from]: "#fff3cf", [to]: "#ff9d2e" },
      routes: route && from !== to ? [{ points: route.points, seconds: route.seconds, color: "#ff5d2e" }] : [],
      view: OVERVIEW,
      labels: [
        { id: "from", at: at(a), text: a.name, kind: "place", priority: 9, always: true, lift: 1.3 },
        ...(from === to ? [] : [{ id: "to", at: at(b), text: b.name, kind: "goal", priority: 9, always: true, lift: 1.3 }]),
      ],
    };
  }, [geo, from, to, route]);
  useScene(setScene, scene);

  const options = [...geo.places].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.area} value={p.area}>{p.name}</option>);

  return (
    <section className="route">
      <div className="route-fields">
        <label>From<select value={from} onChange={(e) => update({ from: e.target.value })}>{options}</select></label>
        <button type="button" className="route-swap" onClick={() => update({ from: to, to: from })} aria-label="Swap start and end"><Icon name="swap" /></button>
        <label>To<select value={to} onChange={(e) => update({ to: e.target.value })}>{options}</select></label>
      </div>
      {route ? (
        <>
          <p className="route-time" aria-live="polite"><strong>{route.seconds.toFixed(1)}</strong> seconds with a knife</p>
          <p>About {(route.length / 215).toFixed(1)} seconds holding an AK-47. Straight running, no stops, corners cut tight.</p>
          <h2>You pass through</h2>
          <ol className="route-steps">{steps.map((p, i) => <li key={i}>{p.name}</li>)}</ol>
        </>
      ) : (
        <p className="empty">There is no walking route between these two. One of them needs a ladder or a drop. Try swapping them.</p>
      )}
      <p className="hint">Click the model to set the {next === "to" ? "end" : "start"} point.</p>
    </section>
  );
}

const ROUNDS = 10;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Quiz({ geo, map, setScene, picker, hover }) {
  const { quiz } = useStore();
  const best = quiz[map.id];
  const [game, setGame] = useState(null); // { order, index, results, answer, startedAt }
  const [hovered, setHovered] = useState(null);

  const start = () => {
    setGame({ order: shuffle(geo.places.filter((p) => p.tileCount >= 4 && !p.hidden)).slice(0, ROUNDS), index: 0, results: [], answer: null, startedAt: Date.now(), seconds: 0, record: false });
  };
  const current = game && !game.done ? game.order[game.index] : null;

  const advance = useCallback(() => {
    setGame((g) => {
      if (!g?.answer) return g;
      if (g.index + 1 < g.order.length) return { ...g, index: g.index + 1, answer: null };
      return { ...g, done: true };
    });
  }, []);

  useHandler(hover, current && !game.answer ? setHovered : null);
  useHandler(picker, (area) => {
    if (!area || !current || game.answer) return;
    const right = area === current.area;
    const results = [...game.results, right];
    const patch = { results, answer: { area, right } };
    if (results.length === game.order.length) {
      patch.seconds = Math.round((Date.now() - game.startedAt) / 1000);
      patch.record = saveQuizScore(map.id, results.filter(Boolean).length, patch.seconds);
    }
    setHovered(null);
    setGame({ ...game, ...patch });
  });

  // A right answer moves on by itself; a wrong one waits so you can look at it.
  const answered = game?.answer;
  useEffect(() => {
    if (!answered?.right) return;
    const timer = setTimeout(advance, 900);
    return () => clearTimeout(timer);
  }, [answered, advance]);

  const scene = useMemo(() => {
    const tints = {};
    const labels = [];
    if (hovered) tints[hovered] = "#fff3cf";
    if (answered && current) {
      const wrong = geo.byArea[answered.area];
      if (!answered.right) {
        tints[answered.area] = "#e2574c";
        labels.push({ id: "wrong", at: at(wrong), text: wrong.name, kind: "wrong", priority: 8, always: true, lift: 1.2 });
      }
      tints[current.area] = "#5fc46a";
      labels.push({ id: "right", at: at(current), text: current.name, kind: "right", priority: 9, always: true, lift: 1.2 });
    }
    return { tints, labels, view: OVERVIEW };
  }, [geo, hovered, answered, current]);
  useScene(setScene, scene);

  if (!game) {
    return (
      <section className="quiz">
        <h2>Ten callouts, no labels</h2>
        <p>You get a name, you click where it is on the model.</p>
        {best && <p>Your best on {map.name}: <strong>{best.score} of {ROUNDS}</strong> in {best.seconds} seconds.</p>}
        <button type="button" className="btn btn-main" onClick={start}>Start the quiz</button>
      </section>
    );
  }

  const score = game.results.filter(Boolean).length;
  const dots = (
    <ol className="quiz-dots" aria-label={`${score} right so far`}>
      {game.order.map((p, i) => <li key={p.area} className={game.results[i] == null ? (i === game.index ? "is-now" : "") : game.results[i] ? "is-right" : "is-wrong"} />)}
    </ol>
  );

  if (game.done) {
    const missed = game.order.filter((_, i) => !game.results[i]);
    return (
      <section className="quiz">
        {dots}
        <h2>{score} of {game.order.length} in {game.seconds} seconds</h2>
        {game.record && <p>That’s your best on {map.name}.</p>}
        {missed.length > 0 && <p>Look at these again: {missed.map((p) => p.name).join(", ")}.</p>}
        <button type="button" className="btn btn-main" onClick={start}>Play again</button>
      </section>
    );
  }

  return (
    <section className="quiz">
      {dots}
      <p className="quiz-ask">Where is</p>
      <h2 className="quiz-name">{current.name}?</h2>
      <div aria-live="polite">
        {answered && (answered.right ? <p>Correct.</p> : <p>That was {geo.byArea[answered.area].name}. {current.name} is marked in green.</p>)}
      </div>
      {answered && !answered.right && <button type="button" className="btn btn-main" onClick={advance}>{game.index + 1 < game.order.length ? "Next callout" : "See your score"}</button>}
    </section>
  );
}
