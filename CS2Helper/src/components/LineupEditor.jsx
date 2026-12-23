import { useEffect, useMemo, useRef, useState } from "react";
import { getMapById, maps } from "../data/mapsConfig";
import { useGeometry } from "../hooks/useGeometry";
import { parsePosition, SIDES, TYPES, videoIdFrom } from "../lib/lineups";
import { saveCustom } from "../lib/store";
import { LIMITS } from "../lib/validate";
import Icon from "./Icon";

const MOVES = ["W", "A", "S", "D", "CTRL", "SHIFT"];
const STYLES = ["Stand still", "Jumpthrow", "Runthrow"];
const STYLE_LABEL = { "Stand still": "Stand still", Jumpthrow: "Jump throw", Runthrow: "Run throw" };

export default function LineupEditor({ draft, onClose, onSaved }) {
  const dialog = useRef(null);
  const [form, setForm] = useState(() => {
    const parts = (draft.action ?? "").split("+").map((s) => s.trim());
    return {
      map: draft.map ?? "mirage", side: draft.side ?? "t", name: draft.name ?? "", type: draft.type ?? "smoke",
      target: draft.target ?? "", origin: draft.origin ?? "", position: draft.position ?? "",
      videoUrl: draft.videoUrl ?? "", description: draft.description ?? "",
      moves: MOVES.filter((m) => parts.includes(m)), style: STYLES.find((s) => parts.includes(s)) ?? "Stand still",
    };
  });
  const [errors, setErrors] = useState({});
  const geo = useGeometry(form.map);
  const places = useMemo(() => (geo ? [...geo.places].sort((a, b) => a.name.localeCompare(b.name)) : []), [geo]);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const set = (key) => (e) => {
    const { value } = e.target;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((all) => ({ ...all, [key]: undefined }));
  };

  const submit = (e) => {
    e.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Give it a name, for example “Window from T ramp”.";
    if (!form.target) found.target = "Choose where it lands so it can be drawn on the map.";
    const pos = form.position.trim() ? parsePosition(form.position) : null;
    if (form.position.trim() && !pos) found.position = "This needs the full output of getpos, starting with setpos.";
    const video = form.videoUrl.trim() ? videoIdFrom(form.videoUrl) : null;
    if (form.videoUrl.trim() && !video) found.videoUrl = "Paste a YouTube link, for example https://youtu.be/…";
    setErrors(found);
    if (Object.keys(found).length) {
      dialog.current.querySelector(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    const site = form.target === "BombsiteA" ? "A" : form.target === "BombsiteB" ? "B" : /Mid/.test(form.target) ? "Mid" : "";
    const saved = saveCustom({
        id: draft.id, map: form.map, side: form.side, name: form.name.trim(), type: form.type, site,
        target: form.target, origin: form.origin, position: pos?.command ?? "",
        action: [...form.moves, form.style].join(" + "),
        videoUrl: video ? `https://www.youtube.com/embed/${video}` : "", description: form.description.trim(),
      });
    if (saved) onSaved(saved);
    else setErrors({ name: "Your library is full. Delete a lineup you don’t use first." });
  };

  const field = (name) => ({ name, "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `err-${name}` : undefined });
  const error = (name) => errors[name] && <span className="error" id={`err-${name}`}>{errors[name]}</span>;

  return (
    <dialog ref={dialog} className="editor" onClose={onClose} aria-labelledby="editor-title">
      <form onSubmit={submit} noValidate>
        <header>
          <h2 id="editor-title">{draft.id ? "Edit lineup" : "Add a lineup"}</h2>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close"><Icon name="close" /></button>
        </header>

        <div className="editor-fields">
          <label className="wide">Name
            <input value={form.name} maxLength={LIMITS.name} onChange={set("name")} {...field("name")} autoFocus />
            {error("name")}
          </label>
          <fieldset className="wide">
            <legend>Grenade</legend>
            <div className="chips">
              {Object.entries(TYPES).map(([id, t]) => (
                <button key={id} type="button" aria-pressed={form.type === id} onClick={() => setForm((f) => ({ ...f, type: id }))}><img src={t.icon} alt="" />{t.label}</button>
              ))}
            </div>
          </fieldset>
          <label>Map
            <select value={form.map} onChange={(e) => setForm((f) => ({ ...f, map: e.target.value, target: "", origin: "" }))} disabled={Boolean(draft.map)}>
              {maps.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label>Side
            <select value={form.side} onChange={set("side")}>
              {Object.entries(SIDES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label>Throw from
            <select value={form.origin} onChange={set("origin")}>
              <option value="">Not set</option>
              {places.map((p) => <option key={p.area} value={p.area}>{p.name}</option>)}
            </select>
          </label>
          <label>Lands at
            <select value={form.target} onChange={set("target")} {...field("target")}>
              <option value="">Choose a callout</option>
              {places.map((p) => <option key={p.area} value={p.area}>{p.name}</option>)}
            </select>
            {error("target")}
          </label>
          <fieldset className="wide">
            <legend>Keys held while throwing</legend>
            <div className="chips">
              {MOVES.map((m) => (
                <button key={m} type="button" aria-pressed={form.moves.includes(m)}
                  onClick={() => setForm((f) => ({ ...f, moves: MOVES.filter((x) => (x === m ? !f.moves.includes(m) : f.moves.includes(x))) }))}>
                  {m === "CTRL" ? "Ctrl" : m === "SHIFT" ? "Shift" : m}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="wide">
            <legend>Throw</legend>
            <div className="chips">
              {STYLES.map((s) => (
                <button key={s} type="button" aria-pressed={form.style === s} onClick={() => setForm((f) => ({ ...f, style: s }))}>{STYLE_LABEL[s]}</button>
              ))}
            </div>
          </fieldset>
          <label className="wide">Exact position, optional
            <textarea rows="2" value={form.position} onChange={set("position")} placeholder="setpos 1376 -304 -167;setang 0 -174 0" {...field("position")} spellCheck="false" />
            {error("position") || <span className="help">Stand on the spot in {getMapById(form.map).name}, type getpos in the console and paste the result.</span>}
          </label>
          <label className="wide">YouTube link, optional
            <input value={form.videoUrl} onChange={set("videoUrl")} {...field("videoUrl")} inputMode="url" />
            {error("videoUrl")}
          </label>
          <label className="wide">Notes, optional
            <textarea rows="3" maxLength={LIMITS.notes} value={form.description} onChange={set("description")} name="description" placeholder="Where to aim and when to use it" />
          </label>
        </div>

        <footer>
          <button type="button" className="btn" onClick={() => dialog.current.close()}>Cancel</button>
          <button type="submit" className="btn btn-main">Save lineup</button>
        </footer>
      </form>
    </dialog>
  );
}
