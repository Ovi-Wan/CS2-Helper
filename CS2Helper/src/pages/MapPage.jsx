import { Link, Navigate, useParams } from "react-router-dom";
import Icon from "../components/Icon";
import { getMapById } from "../data/mapsConfig";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { plural } from "../lib/format";
import { countReady } from "../lib/lineups";
import { useStore } from "../lib/store";
import ctImg from "../assets/img/ct.webp";
import tImg from "../assets/img/t.webp";

export default function MapPage() {
  const { map: mapId } = useParams();
  const map = getMapById(mapId);
  const { custom } = useStore();
  useTheme(mapId);
  useTitle(map ? `${map.name} lineups` : "");

  // URL cu o hartă inexistentă (ex. typo): înapoi la lista de hărți.
  if (!map) return <Navigate to="/utility" replace />;

  const ready = countReady(mapId, custom);
  const sides = [
    { id: "t", name: "T side", img: tImg, count: ready.t },
    { id: "ct", name: "CT side", img: ctImg, count: ready.ct },
  ];

  return (
    <div className="map-page">
      <img className="map-photo" src={map.image} alt="" style={{ objectPosition: map.focus, viewTransitionName: `photo-${map.id}` }} />
      <header className="map-head">
        <img src={map.logo} alt="" />
        <h1>{map.name}</h1>
      </header>
      <div className="sides">
        {sides.map((s) => (
          <Link key={s.id} className={`side side-${s.id}`} to={`/utility/${map.id}/sides/${s.id}`} viewTransition>
            <img src={s.img} alt="" />
            <span className="side-name">{s.name}</span>
            <span className="side-count">{s.count ? plural(s.count, "lineup") : "No lineups yet"}</span>
          </Link>
        ))}
      </div>
      <nav className="map-links" aria-label={`${map.name} tools`}>
        <Link to={`/callouts/${map.id}`} viewTransition><Icon name="pin" />Callouts</Link>
        <Link to={`/callouts/${map.id}?mode=route`} viewTransition><Icon name="swap" />Time a route</Link>
        <Link to={`/callouts/${map.id}?mode=quiz`} viewTransition><Icon name="crosshair" />Quiz yourself</Link>
      </nav>
    </div>
  );
}
