import { Link } from "react-router-dom";
import { maps } from "../data/mapsConfig";

// The seven maps side by side, like the map veto screen. The one you point at opens up.
export default function MapPanels({ to, detail }) {
  return (
    <ul className="panels">
      {maps.map((map) => (
        <li key={map.id} className="panel">
          <Link to={to(map)} viewTransition>
            <img className="panel-photo" src={map.image} alt="" decoding="async" style={{ objectPosition: map.focus, viewTransitionName: `photo-${map.id}` }} />
            <img className="panel-logo" src={map.logo} alt="" />
            <span className="panel-text">
              <span className="panel-name">
                <span className="panel-wide">{map.name}</span>
                <span className="panel-slim" aria-hidden="true">{map.name}</span>
              </span>
              <span className="panel-detail">{detail(map)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
