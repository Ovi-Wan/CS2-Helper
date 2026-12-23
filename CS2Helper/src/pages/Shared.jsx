import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import LineupDetail from "../components/LineupDetail";
import MapModel from "../components/MapModel";
import { getMapById } from "../data/mapsConfig";
import { useGeometry } from "../hooks/useGeometry";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { landingPoint, startPoint } from "../lib/geometry";
import { fromRaw, SIDES, TYPES } from "../lib/lineups";
import { describePlan, planScene } from "../lib/plans";
import { readShare } from "../lib/share";
import { saveCustom, savePlan } from "../lib/store";

export default function Shared() {
  const { hash } = useLocation();
  const share = useMemo(() => readShare(hash), [hash]);
  if (!share) return <BadLink />;
  return <Preview key={hash} {...share} />;
}

function BadLink() {
  useTheme("inferno");
  useTitle("Shared link");
  return (
    <section className="block block-top">
      <h1>This link doesn’t hold a lineup or plan</h1>
      <p className="lede">Part of it may be missing. Ask for it again and copy the whole link.</p>
      <div className="row"><Link className="btn btn-main" to="/">Go to the home page</Link></div>
    </section>
  );
}

// Nothing is stored until the person presses the button.
function Preview({ kind, item }) {
  const map = getMapById(item.map);
  useTheme(map.id);
  useTitle(item.name);
  const geo = useGeometry(map.id);
  const navigate = useNavigate();
  const [take, setTake] = useState(0);
  const [full, setFull] = useState(false);
  const lineup = useMemo(() => (kind === "lineup" ? fromRaw(item) : null), [kind, item]);
  const steps = useMemo(() => (geo && kind === "plan" ? describePlan(geo, item) : []), [geo, kind, item]);

  const scene = useMemo(() => {
    if (!geo) return {};
    if (kind === "plan") return { ...planScene(steps, item.side), take };
    const to = landingPoint(geo, lineup.target);
    return to ? { throws: [{ type: lineup.type, from: startPoint(geo, lineup), to, take }], labels: [{ id: "to", at: to, text: geo.byArea[lineup.target].name, kind: "goal", priority: 9, always: true, lift: 3 }] } : {};
  }, [geo, kind, item.side, lineup, steps, take]);

  const keep = () => {
    const saved = kind === "plan" ? savePlan(item) : saveCustom(item);
    if (!saved) return setFull(true);
    navigate(kind === "plan" ? `/plans/${map.id}?plan=${saved.id}` : `/utility/${map.id}/sides/${saved.side}?lineup=${saved.id}`, { replace: true });
  };

  return (
    <div className="board board-two">
      <aside className="board-list">
        <header>
          <h1>{item.name}</h1>
          <p>A {kind} someone shared for {map.name}, {SIDES[item.side]} side.</p>
          <div className="row">
            <button type="button" className="btn btn-main" onClick={keep}><Icon name="plus" size={18} />Add to my library</button>
            <button type="button" className="btn" onClick={() => setTake((n) => n + 1)}><Icon name="play" size={18} />Play</button>
          </div>
          {full && <p className="error">Your library is full. Delete something you don’t use, then try again.</p>}
        </header>
        {lineup && <LineupDetail lineup={lineup} map={map} geo={geo} preview />}
        {kind === "plan" && (
          <ol className="steps">
            {steps.map((s, i) => (
              <li key={i}>
                <span className="step-num">{i + 1}</span>
                <span className="step-text"><strong>{s.type === "run" ? "Run" : TYPES[s.type].label}</strong> {s.start} to {s.end}</span>
                <span className="num">{s.at} s</span>
              </li>
            ))}
          </ol>
        )}
      </aside>
      <div className="board-stage"><MapModel mapId={map.id} throws={scene.throws} routes={scene.routes} labels={scene.labels} /></div>
    </div>
  );
}
