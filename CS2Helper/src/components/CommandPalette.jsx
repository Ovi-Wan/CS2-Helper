import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { maps } from "../data/mapsConfig";
import { knownAreas } from "../data/callouts";
import { allLineups, lineupPath, SIDES, TYPES } from "../lib/lineups";
import { useStore } from "../lib/store";
import Highlight from "./Highlight";
import Icon from "./Icon";

const PAGES = [
  { label: "Strat planner", hint: "Page", to: "/plans" },
  { label: "Practice config builder", hint: "Page", to: "/practice" },
  { label: "Your library", hint: "Page", to: "/library" },
];

export default function CommandPalette({ open, onClose }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const list = useRef(null);
  const navigate = useNavigate();
  const { custom, plans } = useStore();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  const entries = useMemo(
    () => [
      ...maps.flatMap((m) => [
        { label: `${m.name} lineups`, hint: "Map", img: m.logo, to: `/utility/${m.id}` },
        { label: `${m.name} callouts and routes`, hint: "Map", img: m.logo, to: `/callouts/${m.id}` },
      ]),
      ...PAGES,
      ...allLineups(custom).filter((l) => l.ready).map((l) => ({
        label: l.name,
        hint: `${maps.find((m) => m.id === l.map).name} ${SIDES[l.side]}`,
        img: TYPES[l.type].icon,
        to: lineupPath(l),
        extra: `${TYPES[l.type].plural} ${l.keys.join(" ")}`,
      })),
      ...plans.map((p) => ({ label: p.name, hint: `${maps.find((m) => m.id === p.map).name} plan`, to: `/plans/${p.map}?plan=${p.id}` })),
      ...maps.flatMap((m) =>
        knownAreas(m.id).map(({ area, names }) => ({
          label: names[0], hint: `${m.name} callout`, img: m.logo, to: `/callouts/${m.id}?at=${area}`, extra: names.join(" "),
        }))
      ),
    ],
    [custom, plans]
  );

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return entries.slice(0, maps.length * 2 + PAGES.length);
    return entries
      .map((e) => {
        const label = e.label.toLowerCase();
        const all = `${label} ${e.hint} ${e.extra ?? ""}`.toLowerCase();
        if (!words.every((w) => all.includes(w))) return null;
        return { e, score: (label.startsWith(words[0]) ? 2 : 0) + (words.every((w) => label.includes(w)) ? 1 : 0) };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 40)
      .map((r) => r.e);
  }, [entries, query]);

  useEffect(() => {
    const d = dialog.current;
    if (open && !d.open) {
      d.showModal();
      input.current?.select();
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index, results]);

  const go = (entry) => {
    if (!entry) return;
    onClose();
    navigate(entry.to, { viewTransition: true });
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setIndex((i) => (results.length ? (i + step + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[index]);
    }
  };

  return (
    <dialog ref={dialog} className="palette" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()} aria-label="Search">
      <div className="palette-body">
        <div className="palette-input">
          <Icon name="search" />
          <input ref={input} value={query} placeholder="Search maps, lineups and callouts" aria-label="Search maps, lineups and callouts"
            role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={results.length ? `palette-${index}` : undefined}
            onChange={(e) => { setQuery(e.target.value); setIndex(0); }} onKeyDown={onKeyDown} autoComplete="off" spellCheck="false" />
          <button type="button" onClick={onClose} aria-label="Close search"><Icon name="close" size={18} /></button>
        </div>
        <ul id="palette-list" role="listbox" ref={list} aria-label="Results">
          {results.map((r, i) => (
            <li key={`${r.to}${r.label}`} id={`palette-${i}`} role="option" aria-selected={i === index} onClick={() => go(r)} onPointerMove={() => index !== i && setIndex(i)}>
              <span className="palette-img">{r.img ? <img src={r.img} alt="" /> : <Icon name="sliders" />}</span>
              <span className="palette-label"><Highlight text={r.label} query={query} /></span>
              <span className="palette-hint">{r.hint}</span>
            </li>
          ))}
        </ul>
        {!results.length && <p className="palette-none">Nothing matches “{query}”. Try a callout like Jungle, or a grenade type.</p>}
      </div>
    </dialog>
  );
}
