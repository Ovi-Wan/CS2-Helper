import { useMemo, useState } from "react";
import CopyButton from "../components/CopyButton";
import Icon from "../components/Icon";
import { BINDS, GROUPS, MAP_FILES } from "../data/practice";
import { maps } from "../data/mapsConfig";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { downloadText } from "../lib/clipboard";

export default function Practice() {
  const [map, setMap] = useState("mirage");
  useTheme(map);
  useTitle("Practice config");
  const [on, setOn] = useState(() => Object.fromEntries([...GROUPS.flatMap((g) => g.options), ...BINDS].map((o) => [o.id, o.on])));
  const [keys, setKeys] = useState(() => Object.fromEntries(BINDS.map((b) => [b.id, b.key])));

  const lines = useMemo(
    () => [
      "sv_cheats 1",
      "mp_warmup_end",
      ...GROUPS.flatMap((g) => g.options.filter((o) => on[o.id]).flatMap((o) => o.lines)),
      ...BINDS.filter((b) => on[b.id] && keys[b.id]).map((b) => `bind "${keys[b.id]}" "${b.command}"`),
      "mp_restartgame 1",
    ],
    [on, keys]
  );
  const toggle = (id) => setOn((s) => ({ ...s, [id]: !s[id] }));

  return (
    <div className="practice">
      <section>
        <h1>Practice config</h1>
        <p className="lede">Choose what you want on the server. The commands update as you go.</p>
        {GROUPS.map((g) => (
          <fieldset key={g.title}>
            <legend>{g.title}</legend>
            {g.options.map((o) => <Toggle key={o.id} checked={on[o.id]} onChange={() => toggle(o.id)}>{o.label}</Toggle>)}
          </fieldset>
        ))}
        <fieldset>
          <legend>Keys</legend>
          {BINDS.map((b) => (
            <div key={b.id} className="bind">
              <Toggle checked={on[b.id]} onChange={() => toggle(b.id)}>{b.label}</Toggle>
              <input
                aria-label={`Key for ${b.label.toLowerCase()}`} value={keys[b.id].toUpperCase()} maxLength={1} disabled={!on[b.id]} onFocus={(e) => e.target.select()}
                onChange={(e) => setKeys((k) => ({ ...k, [b.id]: e.target.value.replace(/[^a-z0-9]/gi, "").slice(-1).toLowerCase() }))}
              />
            </div>
          ))}
        </fieldset>
      </section>

      <section className="practice-out">
        <pre className="console" tabIndex="0" aria-label="Your config">{lines.map((l) => <span key={l}>{l}{"\n"}</span>)}</pre>
        <div className="row">
          <CopyButton className="btn btn-main" text={lines.join("; ")} done="Config copied">Copy for the console</CopyButton>
          <button type="button" className="btn" onClick={() => downloadText("practice.cfg", `${lines.join("\n")}\n`)}><Icon name="download" size={18} />Download practice.cfg</button>
        </div>
        <h2>How to use it</h2>
        <ol className="how">
          <li>
            Load the map from the console.
            <div className="map-command">
              <select value={map} onChange={(e) => setMap(e.target.value)} aria-label="Map">
                {maps.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <CopyButton text={`map ${MAP_FILES[map]}`} done="Command copied">map {MAP_FILES[map]}</CopyButton>
            </div>
          </li>
          <li>Paste the copied config and press Enter. Or put practice.cfg in the game’s <code>csgo/cfg</code> folder and type <code>exec practice</code>.</li>
          <li>Open a lineup here, press “Copy position” and paste it to stand in the exact spot.</li>
        </ol>
        <p className="hint">Binds stay after you leave the server. Set those keys back in the game’s settings if you use them for something else.</p>
      </section>
    </div>
  );
}

function Toggle({ checked, onChange, children }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="toggle-track" aria-hidden="true" />
      <span>{children}</span>
    </label>
  );
}
