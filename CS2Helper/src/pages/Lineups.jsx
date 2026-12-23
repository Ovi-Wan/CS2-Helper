import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import Highlight from "../components/Highlight";
import Icon from "../components/Icon";
import LineupDetail from "../components/LineupDetail";
import LineupEditor from "../components/LineupEditor";
import MapModel from "../components/MapModel";
import SearchField from "../components/SearchField";
import { getMapById } from "../data/mapsConfig";
import { useGeometry } from "../hooks/useGeometry";
import { useMedia } from "../hooks/useMedia";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { landingPoint, startPoint } from "../lib/geometry";
import { getLineups, lineupsMatching, SIDES, TYPES } from "../lib/lineups";
import { plural } from "../lib/format";
import { setLast, toggleLearned, toggleSaved, useStore } from "../lib/store";

export default function Lineups() {
  const { map: mapId, side } = useParams();
  const map = getMapById(mapId);
  if (!map || !Object.hasOwn(SIDES, side)) return <Navigate to="/utility" replace />;
  return <Board key={`${mapId}-${side}`} map={map} side={side} />;
}

function Board({ map, side }) {
  useTheme(map.id);
  useTitle(`${map.name} ${SIDES[side]} lineups`);
  const { custom, learned, saved } = useStore();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [only, setOnly] = useState("all");
  const [draft, setDraft] = useState(null);
  const wide = useMedia("(min-width: 1000px)");
  const geo = useGeometry(map.id);
  const listRef = useRef(null);

  const lineups = useMemo(() => getLineups(map.id, side, custom), [map.id, side, custom]);
  const ready = useMemo(() => lineups.filter((l) => l.ready), [lineups]);
  const empty = useMemo(() => lineups.filter((l) => !l.ready), [lineups]);
  const shown = useMemo(
    () => lineupsMatching(ready, query).filter((l) => (type === "all" || l.type === type) && (only === "all" || (only === "saved" ? saved[l.key] : !learned[l.key]))),
    [ready, query, type, only, saved, learned]
  );
  const types = Object.keys(TYPES).filter((t) => ready.some((l) => l.type === t));

  const wanted = params.get("lineup");
  const selected = ready.find((l) => l.id === wanted) ?? (wide ? shown[0] ?? ready[0] : null) ?? null;

  const select = useCallback(
    (id) => setParams(id ? { lineup: id } : {}, { replace: true, preventScrollReset: true }),
    [setParams]
  );

  useEffect(() => {
    if (selected && wanted) setLast(selected.key);
  }, [selected, wanted]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select, dialog")) return;
      const key = e.key.toLowerCase();
      if (key === "j" || key === "k") {
        const i = shown.findIndex((l) => l.key === selected?.key);
        const next = shown[key === "j" ? Math.min(shown.length - 1, i + 1) : Math.max(0, i - 1)];
        if (next) {
          select(next.id);
          listRef.current?.querySelector(`[data-id="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: "nearest" });
        }
      } else if (key === "l" && selected) toggleLearned(selected.key);
      else if (key === "s" && selected) toggleSaved(selected.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown, selected, select]);

  const scene = useMemo(() => {
    const none = { throws: [], labels: [], view: { kind: "overview" } };
    if (!geo) return none;
    const base = ["BombsiteA", "BombsiteB", "Middle", "TSpawn", "CTSpawn"].filter((a) => geo.byArea[a] && a !== selected?.target);
    const labels = base.map((a) => {
      const p = geo.byArea[a];
      return { id: a, at: [p.x, p.y, p.z], text: p.name, kind: /Bombsite/.test(a) ? "site" : "place", priority: 1 };
    });
    // Every other exact spot on this list, as a dot you can click.
    for (const l of shown) {
      if (l.position && l.key !== selected?.key) labels.push({ id: `dot-${l.id}`, at: startPoint(geo, l), text: "", kind: "spawn", priority: 4, always: true, lift: 0.1, title: l.name, onClick: () => select(l.id) });
    }
    if (!selected) return { ...none, labels };
    const from = startPoint(geo, selected);
    const to = landingPoint(geo, selected.target);
    if (to) labels.push({ id: "to", at: to, text: geo.byArea[selected.target].name, kind: "goal", priority: 9, always: true, lift: 3 });
    if (from) labels.push({ id: "from", at: from, text: selected.spawn ? `Spawn ${selected.spawn}` : "Stand here", kind: "spawn-on", priority: 8, always: true, lift: 0.3 });
    return {
      labels,
      throws: to ? [{ from, to, type: selected.type }] : [],
      view: from && to && Math.hypot(from[0] - to[0], from[1] - to[1]) < 1300 ? { kind: "spot", points: [from, to], size: 26 } : { kind: "overview" },
    };
  }, [geo, selected, shown, select]);

  const target = selected?.target;
  const tints = useMemo(() => (target ? { [target]: TINT[map.id] } : {}), [target, map.id]);

  return (
    <div className={`board ${wide && !selected ? "board-two" : ""}`}>
      <aside className="board-list">
        <header>
          <h1><Link to={`/utility/${map.id}`} viewTransition>{map.name}</Link></h1>
          <div className="switch" role="group" aria-label="Side">
            {["t", "ct"].map((s) => (
              <Link key={s} className={`switch-${s}`} to={`/utility/${map.id}/sides/${s}`} aria-current={s === side ? "page" : undefined}>{SIDES[s]} side</Link>
            ))}
          </div>
          {ready.length > 0 && (
            <>
              <SearchField value={query} onChange={setQuery} placeholder="Search these lineups" />
              <div className="filters">
                {types.length > 1 && (
                  <div className="chips" role="group" aria-label="Grenade type">
                    <button type="button" aria-pressed={type === "all"} onClick={() => setType("all")}>All {ready.length}</button>
                    {types.map((t) => (
                      <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(type === t ? "all" : t)}>
                        <img src={TYPES[t].icon} alt="" />{TYPES[t].plural} {ready.filter((l) => l.type === t).length}
                      </button>
                    ))}
                  </div>
                )}
                <div className="chips" role="group" aria-label="Progress">
                  {[["all", "Everything"], ["todo", "Not learned"], ["saved", "Saved"]].map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={only === id} onClick={() => setOnly(id)}>{label}</button>
                  ))}
                </div>
              </div>
            </>
          )}
        </header>

        <ul className="lineups" ref={listRef}>
          {shown.map((l) => {
            const open = selected?.key === l.key;
            return (
              <li key={l.key} data-id={l.id} className={open ? "is-open" : ""}>
                <button type="button" className="lineup" aria-expanded={wide ? undefined : open} aria-current={open ? "true" : undefined} onClick={() => select(!wide && open ? null : l.id)}>
                  <img src={TYPES[l.type].icon} alt={TYPES[l.type].label} />
                  <span className="lineup-name">
                    <Highlight text={l.title} query={query} />
                    <span className="lineup-sub">{[l.variant, l.site && (l.site === "Mid" ? "Mid" : `${l.site} site`), l.mine && "Yours"].filter(Boolean).join(", ")}</span>
                  </span>
                  {saved[l.key] && <Icon name="star" size={16} filled />}
                  {learned[l.key] && <span className="lineup-done"><Icon name="check" size={16} /></span>}
                </button>
                {!wide && open && <LineupDetail lineup={l} map={map} onEdit={() => setDraft(l.raw)} geo={geo} />}
              </li>
            );
          })}
        </ul>

        {ready.length > 0 && !shown.length && (
          <div className="empty">
            <p>No lineups match those filters.</p>
            <button type="button" className="btn" onClick={() => { setQuery(""); setType("all"); setOnly("all"); }}>Show all {ready.length}</button>
          </div>
        )}

        {!ready.length && (
          <div className="empty">
            <h2>No {SIDES[side]} lineups for {map.name} yet</h2>
            <p>Add the ones you use. They stay in this browser, show up on the model, and can be copied into the project’s data files later.</p>
          </div>
        )}

        <button type="button" className={`btn ${ready.length ? "" : "btn-main"}`} onClick={() => setDraft({ map: map.id, side })}><Icon name="plus" size={18} />Add a lineup</button>

        {empty.length > 0 && (
          <details className="slots">
            <summary>{plural(empty.length, "listed lineup")} without a guide</summary>
            <ul>
              {empty.map((l) => (
                <li key={l.key}>
                  <img src={TYPES[l.type].icon} alt={TYPES[l.type].label} />
                  <span>{l.name}</span>
                  <button type="button" className="link" onClick={() => setDraft({ map: map.id, side, name: l.name, type: l.type, site: l.site })}>Write it</button>
                </li>
              ))}
            </ul>
          </details>
        )}
        {wide && ready.length > 1 && <p className="hint"><kbd>J</kbd> <kbd>K</kbd> next and previous, <kbd>L</kbd> learned, <kbd>S</kbd> save</p>}
      </aside>

      <div className="board-stage">
        <MapModel mapId={map.id} throws={scene.throws} labels={scene.labels} tints={tints} view={scene.view} touch={wide} wheelZoom={wide} tools={wide} />
      </div>

      {wide && selected && (
        <aside className="board-detail">
          <LineupDetail key={selected.key} lineup={selected} map={map} onEdit={() => setDraft(selected.raw)} geo={geo} titled />
        </aside>
      )}

      {draft && <LineupEditor draft={draft} onClose={() => setDraft(null)} onSaved={(item) => { setDraft(null); setQuery(""); setType("all"); setOnly("all"); select(item.id); }} />}
    </div>
  );
}

const TINT = { mirage: "#ffb020", inferno: "#ff7d3b", ancient: "#e6d43c", dust2: "#ff9d2e", nuke: "#f5dc1e", overpass: "#ff9a1f", anubis: "#ff9c3a" };
