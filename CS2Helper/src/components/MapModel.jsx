import { useEffect, useMemo, useRef, useState } from "react";
import { THEMES } from "../data/mapsConfig";
import { useGeometry } from "../hooks/useGeometry";
import { useReducedMotion } from "../hooks/useMedia";
import FlatMap from "./FlatMap";
import Icon from "./Icon";

const NONE = [];
const NO_TINTS = {};

/**
 * Interactive 3D model of a map.
 *  tints    { AreaName: "#colour" }
 *  throws   [{ from, to, type }]          routes   [{ points, color, seconds }]
 *  view     { kind: "overview" | "top" | "spot", points }
 *  labels   [{ id, at, text, kind, priority, always, onClick }]
 */
export default function MapModel({
  mapId, tints = NO_TINTS, throws = NONE, routes = NONE, view, labels = NONE, pad,
  angle, wheelZoom = true, touch = true, tools = true, onPickPlace, onHoverPlace, children,
}) {
  const host = useRef(null);
  const scene = useRef(null);
  const labelEls = useRef(new Map());
  const [ready, setReady] = useState(null);
  const [failed, setFailed] = useState(false);
  const [flat, setFlat] = useState(false);
  const [lower, setLower] = useState(false);
  const reducedMotion = useReducedMotion();
  const geo = useGeometry(mapId);

  useEffect(() => {
    let live = true;
    let made = null;
    import("../lib/modelScene")
      .then(({ ModelScene }) => {
        if (!live) return;
        made = new ModelScene(host.current, { reducedMotion, wheelZoom, touch, angle });
        scene.current = made;
        setReady({ scene: made, map: null });
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      scene.current = null;
      made?.dispose();
    };
  }, [reducedMotion, wheelZoom, touch, angle]);

  const engine = ready?.scene;
  const padKey = JSON.stringify(pad ?? {});

  useEffect(() => {
    if (!engine || !geo || scene.current !== engine) return;
    engine.setPad(JSON.parse(padKey));
  }, [engine, geo, padKey]);

  useEffect(() => {
    if (!engine || !geo || scene.current !== engine) return;
    engine.setMap(geo, THEMES[mapId], { lower });
    engine.fly("overview", { instant: true });
    setReady({ scene: engine, map: mapId, lower });
  }, [engine, geo, mapId, lower]);

  const live = ready?.map === mapId && ready.lower === lower && geo ? engine : null;

  useEffect(() => {
    if (live && scene.current === live) live.setTints(new Map(Object.entries(tints)));
  }, [live, tints]);

  useEffect(() => {
    if (live && scene.current === live) live.setThrows(throws);
  }, [live, throws]);

  useEffect(() => {
    if (live && scene.current === live) live.setRoutes(routes);
  }, [live, routes]);

  useEffect(() => {
    if (!live || scene.current !== live) return;
    if (flat) live.fly("top");
    else if (view?.kind === "spot" && view.points?.length) live.fly("spot", { spot: live.spotFor(view.points, view.size) });
    else live.fly(view?.kind ?? "overview");
  }, [live, view, flat]);

  useEffect(() => {
    if (!engine) return;
    engine.onPickPlace = onPickPlace;
    engine.onHoverPlace = onHoverPlace;
  });

  // On the lower level, names of rooms upstairs would float in the air.
  const cutoff = lower ? geo?.cutoff : null;
  const visible = useMemo(() => (cutoff ? labels.filter((l) => l.always || l.at[2] < cutoff) : labels), [labels, cutoff]);

  useEffect(() => {
    if (!live || scene.current !== live) return;
    live.setLabels(visible.map((l) => ({ ...l, el: labelEls.current.get(l.id) })).filter((l) => l.el));
  }, [live, visible]);

  const fallbackTheme = useMemo(() => THEMES[mapId], [mapId]);

  return (
    <div className={`model ${ready?.map === mapId ? "is-ready" : ""}`} ref={host}>
      {failed && geo && (
        <FlatMap geo={geo} theme={fallbackTheme} tints={tints} throws={throws} routes={routes} onPickPlace={onPickPlace} />
      )}
      {ready?.map !== mapId && !failed && <p className="model-loading">Building the map model</p>}
      <div className="model-labels">
        {ready?.map === mapId && visible.map((l) => {
          const Tag = l.onClick ? "button" : "span";
          return (
            <Tag
              key={l.id}
              ref={(el) => {
                if (el) labelEls.current.set(l.id, el);
                else labelEls.current.delete(l.id);
              }}
              className={`tag tag-${l.kind ?? "place"}`}
              {...(l.onClick ? { type: "button", onClick: l.onClick, tabIndex: -1, title: l.title } : {})}
            >
              {l.text}
            </Tag>
          );
        })}
      </div>
      {tools && engine?.software && (
        <p className="model-slow">Running without your graphics card. Turn on “Use graphics acceleration when available” in your browser’s settings to make this smooth.</p>
      )}
      {tools && ready?.map === mapId && (
        <div className="model-tools">
          <button type="button" onClick={() => engine.nudgeZoom(0.75)} aria-label="Zoom in"><Icon name="plus" /></button>
          <button type="button" onClick={() => engine.nudgeZoom(1.33)} aria-label="Zoom out"><Icon name="minus" /></button>
          <button type="button" onClick={() => setFlat((f) => !f)} aria-pressed={flat}>
            <Icon name={flat ? "tilt" : "flat"} />
            <span>{flat ? "3D view" : "Radar view"}</span>
          </button>
          {geo?.cutoff && (
            <button type="button" onClick={() => setLower((l) => !l)} aria-pressed={lower}>{lower ? "Show upper level" : "Show lower level"}</button>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
