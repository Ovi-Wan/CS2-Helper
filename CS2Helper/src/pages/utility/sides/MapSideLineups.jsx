import { useState, useMemo } from "react";
import { useParams, Navigate } from "react-router-dom";
import SearchBar from "../../../components/SearchBar";
import { highlightText } from "../../../utils/highlightText.jsx";
import { getMapById, lineupsData } from "../../../data/mapsConfig";

import tImg from "../../../assets/agents/t.png";
import smokeImg from "../../../assets/nades/smoke.png";
import mollyImg from "../../../assets/nades/molly.png";
import flashImg from "../../../assets/nades/flash.png";
import heGrenadeImg from "../../../assets/nades/HeGrenade.png";
import leftClickImg from "../../../assets/emoji/left-click.png";

import "./Utility.css";

const SIDE_LABEL = { ct: "CT", t: "T" };

// Icon + label pentru fiecare tip de utility posibil.
// Dacă apare un tip nou (ex. "decoy") în datele unei hărți, adaugi o linie aici
// și filtrul apare automat, fără să atingi componenta.
const TYPE_META = {
  smoke: { label: "Smokes", icon: smokeImg },
  molly: { label: "Molotovs", icon: mollyImg },
  flash: { label: "Flashbangs", icon: flashImg },
  heGrenade: { label: "HE Grenades", icon: heGrenadeImg },
};

export default function MapSideLineups() {
  const { map: mapId, side } = useParams();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const map = getMapById(mapId);

  // Fallback la [] ca hook-urile de mai jos să ruleze mereu în aceeași ordine,
  // indiferent dacă URL-ul e valid sau nu (regulă obligatorie React Hooks).
  const lineups = useMemo(() => {
    return (map && lineupsData[mapId]?.[side]) || [];
  }, [map, mapId, side]);

  // Tipurile de filtru se calculează din datele hărții curente, nu sunt hardcodate.
  // Așa apare automat "HE Grenades" doar pentru hărțile care chiar au așa ceva.
  const filterOptions = useMemo(() => {
    const typesPresent = [...new Set(lineups.map((item) => item.type))];

    const dynamicOptions = typesPresent
      .filter((type) => TYPE_META[type])
      .map((type) => ({
        id: type,
        label: TYPE_META[type].label,
        icon: TYPE_META[type].icon,
        count: lineups.filter((item) => item.type === type).length,
      }));

    return [{ id: "all", label: "All", icon: tImg, count: lineups.length }, ...dynamicOptions];
  }, [lineups]);

  const filtered = useMemo(() => {
    return lineups.filter((item) => {
      const name = item.name || "";
      const description = item.description || "";

      const matchesText =
        name.toLowerCase().includes(search.toLowerCase()) ||
        description.toLowerCase().includes(search.toLowerCase());

      const matchesType = typeFilter === "all" ? true : item.type === typeFilter;

      return matchesText && matchesType;
    });
  }, [lineups, search, typeFilter]);

  // URL invalid (hartă sau side inexistent) -> redirect în loc de pagină ruptă.
  // Verificarea vine după hook-uri, ca useMemo să fie apelat mereu, la fel de multe ori.
  if (!map || !lineupsData[mapId]?.[side]) {
    return <Navigate to="/utility" replace />;
  }

  return (
    <div>
      <div className="title-search-row">
        <h1 className="page-title">
          {map.name} – {SIDE_LABEL[side]} Utility
        </h1>

        <div className="search-inline">
          <SearchBar value={search} onChange={setSearch} placeholder="Search..." />
        </div>
      </div>

      <div className="layout-container">
        <div className="vertical-filter-list">
          {filterOptions.map((option) => (
            <button
              key={option.id}
              className={`filter-list-item ${typeFilter === option.id ? "active" : ""}`}
              onClick={() => setTypeFilter(option.id)}
            >
              <img src={option.icon} alt={option.label} className="filter-icon" />
              <span className="filter-label">{option.label}</span>
              <span className="filter-count">{option.count}</span>
            </button>
          ))}
        </div>

        <div className="lineups-content">
          {filtered.length === 0 && (
            <p className="page-subtitle">No lineups found for your search.</p>
          )}

          {filtered.map((item) => (
            <div key={item.id} className="lineup-card">
              <div className="lineup-card-header">
                <h3 className="lineup-card-title">{highlightText(item.name, search)}</h3>
                <div className="tag-row">
                  <span className={`tag tag-${item.type}`}>{item.type}</span>
                  <span className="tag tag-site">{item.site} site</span>
                </div>
              </div>

              <div className="lineup-card-body">
                {/* Video afișat doar dacă lineup-ul chiar are unul */}
                {item.videoUrl && (
                  <div className="lineup-video-wrapper">
                    <iframe
                      className="lineup-video-player"
                      src={item.videoUrl}
                      title={`Tutorial video for ${item.name}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  </div>
                )}

                <div className="lineup-description-wrapper">
                  {/* Action (ex: "+ W + Jumpthrow") afișat doar dacă există */}
                  {item.action && (
                    <div className="action-row">
                      <img src={leftClickImg} alt="Left Click" className="action-icon" />
                      <span className="action-text">{item.action}</span>
                    </div>
                  )}

                  <p className="lineup-description-text">
                    {item.description
                      ? highlightText(item.description, search)
                      : "No description available for this lineup."}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

