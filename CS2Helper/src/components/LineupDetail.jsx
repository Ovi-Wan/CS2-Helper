import { useState } from "react";
import { toDataEntry, lineupPath } from "../lib/lineups";
import { shareLink } from "../lib/share";
import { deleteCustom, toggleLearned, toggleSaved, useStore } from "../lib/store";
import CopyButton from "./CopyButton";
import Icon from "./Icon";
import Keys from "./Keys";
import Video from "./Video";

export default function LineupDetail({ lineup: l, map, onEdit, geo, titled, preview }) {
  const { learned, saved } = useStore();
  const isLearned = Boolean(learned[l.key]);
  const isSaved = Boolean(saved[l.key]);
  const origin = l.origin && geo?.byArea[l.origin]?.name;

  return (
    <article className="detail">
      {l.videoId && <Video id={l.videoId} title={l.name} poster={map.image} />}
      {titled && <h2>{l.name}</h2>}
      {l.keys.length > 0 && <div className="detail-keys"><Keys keys={l.keys} size="lg" /></div>}
      {origin && !l.position && <p>Throw it from <strong>{origin}</strong>.</p>}
      {l.notes && <p className="detail-notes">{l.notes}</p>}
      {!l.videoId && !l.notes && !l.keys.length && <p>No video or notes for this one yet.</p>}
      {l.position && (
        <div className="position">
          <p>Paste this in the console on a practice server to stand in the right spot.</p>
          <code>sv_cheats 1;{l.position.command}</code>
          <CopyButton text={`sv_cheats 1;${l.position.command}`} done="Position copied">Copy position</CopyButton>
        </div>
      )}
      {!preview && <div className="row">
        <button type="button" className={`btn ${isLearned ? "is-on" : "btn-main"}`} aria-pressed={isLearned} onClick={() => toggleLearned(l.key)}>
          <Icon name="check" size={18} />{isLearned ? "Learned" : "Mark as learned"}
        </button>
        <button type="button" className={`btn ${isSaved ? "is-on" : ""}`} aria-pressed={isSaved} onClick={() => toggleSaved(l.key)}>
          <Icon name="star" size={18} filled={isSaved} />{isSaved ? "Saved" : "Save"}
        </button>
        <CopyButton text={l.mine ? shareLink("lineup", l.raw) : window.location.origin + lineupPath(l)} done="Link copied">Share</CopyButton>
      </div>}
      {l.mine && !preview && (
        <div className="row row-quiet">
          <button type="button" className="link" onClick={onEdit}><Icon name="edit" size={16} />Edit</button>
          <CopyButton className="link" text={toDataEntry(l.raw)} done="Code copied">Copy as code</CopyButton>
          <DeleteButton id={l.id} />
        </div>
      )}
    </article>
  );
}

function DeleteButton({ id }) {
  const [sure, setSure] = useState(false);
  return (
    <button type="button" className="link" onClick={() => (sure ? deleteCustom(id) : setSure(true))} onBlur={() => setSure(false)}>
      <Icon name="trash" size={16} />{sure ? "Delete for good?" : "Delete"}
    </button>
  );
}
