import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CopyButton from "../components/CopyButton";
import Icon from "../components/Icon";
import LineupEditor from "../components/LineupEditor";
import { getMapById, maps } from "../data/mapsConfig";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { downloadText } from "../lib/clipboard";
import { allLineups, lineupPath, SIDES, toDataEntry, TYPES } from "../lib/lineups";
import { readShare, shareCode } from "../lib/share";
import { clearEverything, exportBackup, importBackup, toggleLearned, useStore } from "../lib/store";
import { LIMITS } from "../lib/validate";
import { plural } from "../lib/format";

export default function Library() {
  useTheme("anubis");
  useTitle("Your library");
  const { custom, learned, saved, plans } = useStore();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [badCode, setBadCode] = useState(false);
  const [sure, setSure] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const file = useRef(null);

  const all = allLineups(custom).filter((l) => l.ready);
  const savedList = all.filter((l) => saved[l.key]);
  const mine = all.filter((l) => l.mine);
  const progress = maps.map((m) => {
    const list = all.filter((l) => l.map === m.id);
    return { map: m, total: list.length, done: list.filter((l) => learned[l.key]).length };
  }).filter((p) => p.total);
  const nextUp = all.filter((l) => !learned[l.key]).sort((a, b) => Boolean(saved[b.key]) - Boolean(saved[a.key]))[0];

  const restore = async (e) => {
    const chosen = e.target.files[0];
    e.target.value = "";
    if (!chosen) return;
    try {
      if (chosen.size > LIMITS.file) throw new Error("too big");
      const added = importBackup(await chosen.text());
      setMessage(`Backup restored: ${plural(added.lineups, "lineup")} and ${plural(added.plans, "plan")}, plus your progress.`);
    } catch {
      setMessage("That file isn’t a CS2 Helper backup. Choose the .json file you downloaded from this page.");
    }
  };

  const openShared = (e) => {
    e.preventDefault();
    const share = readShare(code);
    if (share) navigate(`/shared#${shareCode(share.kind, share.item)}`);
    else setBadCode(true);
  };

  return (
    <div className="library">
      <header>
        <h1>Your library</h1>
        <p className="lede">What you’ve learned, saved and made. It lives in this browser only and is never uploaded, so download a backup before you switch computers.</p>
        <div className="row">
          <button type="button" className="btn btn-main" onClick={() => setAdding(true)}><Icon name="plus" size={18} />Add a lineup</button>
          <button type="button" className="btn" onClick={() => downloadText("cs2-helper-backup.json", exportBackup())}><Icon name="download" size={18} />Download backup</button>
          <button type="button" className="btn" onClick={() => file.current.click()}><Icon name="upload" size={18} />Restore backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={restore} />
        </div>
        <p role="status">{message}</p>
      </header>

      <section>
        <h2>Open something a friend sent</h2>
        <form className="open-shared" onSubmit={openShared}>
          <input value={code} onChange={(e) => { setCode(e.target.value); setBadCode(false); }} aria-label="Shared link" placeholder="Paste the link here" spellCheck="false" aria-invalid={badCode} />
          <button type="submit" className="btn">Open</button>
        </form>
        {badCode && <p className="error">That isn’t a lineup or plan link from this site. Copy the whole link and try again.</p>}
      </section>

      <section>
        <h2>Learned</h2>
        <ul className="progress">
          {progress.map(({ map, total, done }) => (
            <li key={map.id}>
              <img src={map.logo} alt="" />
              <span>{map.name}</span>
              <span className="progress-bar"><span style={{ "--share": done / total }} /></span>
              <span className="num">{done} of {total}</span>
            </li>
          ))}
        </ul>
        {nextUp && <p>Next one to learn: <Link to={lineupPath(nextUp)} viewTransition>{nextUp.name}, {getMapById(nextUp.map).name} {SIDES[nextUp.side]}</Link></p>}
      </section>

      <section>
        <h2>Saved</h2>
        {savedList.length ? <Rows list={savedList} learned={learned} /> : <p>Nothing saved. Press Save on any lineup to keep it here. <Link to="/utility/mirage/sides/t" viewTransition>Browse Mirage T side</Link></p>}
      </section>

      <section>
        <h2>Added by you</h2>
        {mine.length ? (
          <>
            <Rows list={mine} learned={learned} />
            <CopyButton text={mine.map((l) => toDataEntry(l.raw)).join("\n\n")} done="Code copied">Copy all as code</CopyButton>
          </>
        ) : <p>None yet. Lineups you add get a throw arc on the map model like the built-in ones.</p>}
      </section>

      <section>
        <h2>Plans</h2>
        {plans.length ? (
          <ul className="rows rows-plain">
            {plans.map((p) => (
              <li key={p.id}>
                <img src={getMapById(p.map).logo} alt="" />
                <Link to={`/plans/${p.map}?plan=${p.id}`} viewTransition>{p.name}</Link>
                <span>{getMapById(p.map).name} {SIDES[p.side]}</span>
                <span>{plural(p.steps.length, "step")}</span>
              </li>
            ))}
          </ul>
        ) : <p>No plans yet. <Link to="/plans" viewTransition>Draw your first execute</Link></p>}
      </section>

      <section>
        <h2>Your data</h2>
        <p>There is no account, no tracking and no server. YouTube is contacted only for video stills and when you press play.</p>
        <button type="button" className="btn" onBlur={() => setSure(false)} onClick={() => { if (sure) { clearEverything(); setSure(false); setMessage("Everything was erased."); } else setSure(true); }}>
          <Icon name="trash" size={18} />{sure ? "Yes, erase lineups, plans and progress" : "Erase everything"}
        </button>
      </section>

      {adding && <LineupEditor draft={{ map: undefined, side: "t" }} onClose={() => setAdding(false)} onSaved={() => setAdding(false)} />}
    </div>
  );
}

function Rows({ list, learned }) {
  return (
    <ul className="rows">
      {list.map((l) => (
        <li key={l.key}>
          <img src={TYPES[l.type].icon} alt={TYPES[l.type].label} />
          <Link to={lineupPath(l)} viewTransition>{l.name}</Link>
          <span>{getMapById(l.map).name} {SIDES[l.side]}</span>
          <button type="button" className={`btn btn-small ${learned[l.key] ? "is-on" : ""}`} aria-pressed={Boolean(learned[l.key])} onClick={() => toggleLearned(l.key)}>
            <Icon name="check" size={16} />{learned[l.key] ? "Learned" : "Mark as learned"}
          </button>
        </li>
      ))}
    </ul>
  );
}
