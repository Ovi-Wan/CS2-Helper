import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import CopyButton from "../components/CopyButton";
import Icon from "../components/Icon";
import MapModel from "../components/MapModel";
import { getMapById } from "../data/mapsConfig";
import { useGeometry } from "../hooks/useGeometry";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { landingPoint, startPoint } from "../lib/geometry";
import { getLineups, SIDES, TYPES } from "../lib/lineups";
import { areaName, describePlan, planScene, runRoute, suggestTime } from "../lib/plans";
import { shareLink } from "../lib/share";
import { deletePlan, savePlan, useStore } from "../lib/store";
import { LIMITS, newId } from "../lib/validate";

const TOOLS = [["run", { label: "Run" }], ...Object.entries(TYPES)];
const OVERVIEW = { kind: "overview" };

export default function Planner() {
  const { map: mapId } = useParams();
  const [params] = useSearchParams();
  const map = getMapById(mapId);
  const [freshId] = useState(() => newId("plan"));
  if (!map) return <Navigate to="/plans" replace />;
  const id = params.get("plan");
  return <Board key={`${mapId}-${id && id !== freshId ? id : "new"}`} map={map} planId={id} freshId={freshId} />;
}

function Board({ map, planId, freshId }) {
  useTheme(map.id);
  const { plans, custom } = useStore();
  const geo = useGeometry(map.id);
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  const stored = plans.find((p) => p.id === (planId ?? freshId) && p.map === map.id);
  const plan = useMemo(() => stored ?? { id: freshId, map: map.id, side: "t", name: "Untitled plan", steps: [] }, [stored, freshId, map.id]);
  const [name, setName] = useState(plan.name);
  const [tool, setTool] = useState(null);
  const [from, setFrom] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [message, setMessage] = useState("");
  const [take, setTake] = useState(0);
  const picker = useRef(null);
  useTitle(`${plan.name}, ${map.name}`);

  const steps = useMemo(() => (geo ? describePlan(geo, plan) : []), [geo, plan]);
  const full = plan.steps.length >= LIMITS.steps;

  // Every change is saved straight away. There is no save button to forget.
  const update = (patch) => {
    const saved = savePlan({ ...plan, ...patch });
    if (!saved) return setMessage("You have reached the limit of saved plans. Delete one first.");
    if (planId !== saved.id) setParams({ plan: saved.id }, { replace: true });
  };
  const addStep = (step) => {
    update({ steps: [...plan.steps, step] });
    setTake((n) => n + 1);
  };

  const pickSpot = (area, spot) => {
    if (!tool || !spot || full) return;
    setMessage("");
    if (!from) return setFrom(spot);
    if (tool === "run" && !runRoute(geo, from, spot)) return setMessage("There is no walking route between those two spots. Pick another end point.");
    addStep({ type: tool, from, to: spot, at: tool === "run" ? 0 : suggestTime(steps, from) });
    setFrom(null);
  };
  useEffect(() => {
    picker.current = pickSpot;
  });
  const onPickPlace = useCallback((area, spot) => picker.current?.(area, spot), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || e.target.closest?.("dialog")) return;
      setFrom(null);
      setTool((t) => (from ? t : null));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [from]);

  // take changes on "Play", which rebuilds the scene and starts it from zero.
  const drawn = useMemo(() => ({ ...planScene(steps, plan.side), take }), [steps, plan.side, take]);
  const labels = useMemo(() => {
    const sites = geo ? ["BombsiteA", "BombsiteB", "TSpawn", "CTSpawn", "Middle"].map((a) => geo.byArea[a]).filter(Boolean) : [];
    return [
      ...drawn.labels,
      ...sites.map((p) => ({ id: p.area, at: [p.x, p.y, p.z], text: p.name, kind: /Bombsite/.test(p.area) ? "site" : "place", priority: 1 })),
      ...(from ? [{ id: "from", at: from, text: "From here", kind: "spawn-on", priority: 10, always: true, lift: 0.8 }] : []),
    ];
  }, [drawn, geo, from]);
  const tints = useMemo(() => (tool && hovered ? { [hovered]: "#fff3cf" } : {}), [tool, hovered]);

  const ready = useMemo(() => {
    if (!geo) return [];
    return ["t", "ct"].flatMap((side) => getLineups(map.id, side, custom)).filter((l) => l.ready && startPoint(geo, l) && landingPoint(geo, l.target));
  }, [geo, map.id, custom]);

  const hint = !tool
    ? steps.length ? "Choose a tool to add another step." : "Choose a tool, then click the map twice: first where it starts, then where it ends."
    : !from ? (tool === "run" ? "Click where the player starts." : "Click where it’s thrown from.")
    : `From ${areaName(geo, from)}. Now click where ${tool === "run" ? "the player runs to" : "it lands"}.`;

  return (
    <div className="board board-two">
      <aside className="board-list">
        <header>
          <h1><Link to="/plans" viewTransition>{map.name}</Link></h1>
          <input className="plan-name" aria-label="Plan name" value={name} maxLength={LIMITS.name} onFocus={(e) => name === "Untitled plan" && e.target.select()}
            onChange={(e) => { setName(e.target.value); update({ name: e.target.value }); }} />
          <div className="switch" role="group" aria-label="Side">
            {Object.entries(SIDES).reverse().map(([id, label]) => (
              <button key={id} type="button" className={`switch-${id}`} aria-pressed={plan.side === id} onClick={() => update({ side: id })}>{label} side</button>
            ))}
          </div>
        </header>

        <div className="chips tools" role="group" aria-label="Add a step">
          {TOOLS.map(([id, t]) => (
            <button key={id} type="button" aria-pressed={tool === id} disabled={full} onClick={() => { setTool(tool === id ? null : id); setFrom(null); setMessage(""); }}>
              {t.icon ? <img src={t.icon} alt="" /> : <Icon name="run" />}{t.label}
            </button>
          ))}
        </div>
        <p className="plan-hint" aria-live="polite">{full ? `A plan holds up to ${LIMITS.steps} steps.` : message || hint}</p>

        {ready.length > 0 && !full && (
          <select aria-label="Add one of the saved lineups" value="" onChange={(e) => {
            const l = ready.find((r) => r.key === e.target.value);
            if (l) addStep({ type: l.type, from: startPoint(geo, l), to: landingPoint(geo, l.target), at: 0 });
          }}>
            <option value="">Add an existing lineup</option>
            {ready.map((l) => <option key={l.key} value={l.key}>{SIDES[l.side]}: {l.name}</option>)}
          </select>
        )}

        {steps.length > 0 && (
          <>
            <ol className="steps">
              {steps.map((s, i) => (
                <li key={i}>
                  <span className="step-num">{i + 1}</span>
                  <span className="step-text">
                    <strong>{s.type === "run" ? "Run" : TYPES[s.type].label}</strong> {s.start} to {s.end}
                    {s.route && <span className="step-sub">Arrives at {s.done.toFixed(1)} s</span>}
                  </span>
                  <label className="step-time">
                    <input type="number" min="0" max="115" step="0.5" value={s.at} aria-label={`Step ${i + 1} starts at, seconds`}
                      onChange={(e) => update({ steps: plan.steps.map((x, j) => (j === i ? { ...x, at: Number(e.target.value) || 0 } : x)) })} />
                    s
                  </label>
                  <button type="button" onClick={() => update({ steps: plan.steps.filter((_, j) => j !== i) })} aria-label={`Remove step ${i + 1}`}><Icon name="close" size={16} /></button>
                </li>
              ))}
            </ol>
            <div className="row">
              <button type="button" className="btn btn-main" onClick={() => setTake((n) => n + 1)}><Icon name="play" size={18} />Play</button>
              <CopyButton text={shareLink("plan", plan)} done="Link copied">Share</CopyButton>
            </div>
            <p className="hint">Playback runs at double speed. Changes save by themselves.</p>
          </>
        )}

        {stored && (
          <div className="row row-quiet">
            <button type="button" className="link" onClick={() => navigate(`/plans/${map.id}`)}><Icon name="plus" size={16} />New plan</button>
            <RemovePlan onRemove={() => { deletePlan(plan.id); navigate("/plans", { replace: true }); }} />
          </div>
        )}
      </aside>

      <div className={`board-stage ${tool ? "is-placing" : ""}`}>
        <MapModel mapId={map.id} throws={drawn.throws} routes={drawn.routes} labels={labels} tints={tints} view={OVERVIEW} onPickPlace={onPickPlace} onHoverPlace={tool ? setHovered : undefined} />
      </div>
    </div>
  );
}

function RemovePlan({ onRemove }) {
  const [sure, setSure] = useState(false);
  return (
    <button type="button" className="link" onClick={() => (sure ? onRemove() : setSure(true))} onBlur={() => setSure(false)}>
      <Icon name="trash" size={16} />{sure ? "Delete for good?" : "Delete plan"}
    </button>
  );
}
