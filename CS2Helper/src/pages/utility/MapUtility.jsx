import { useParams, Navigate } from "react-router-dom";
import SideCard from "../../components/SideCard";
import { getMapById } from "../../data/mapsConfig";

import ctImg from "../../assets/agents/ct.png";
import tImg from "../../assets/agents/t.png";

export default function MapUtility() {
  const { map: mapId } = useParams();
  const map = getMapById(mapId);

  // Dacă cineva accesează un URL cu o hartă inexistentă (ex. typo),
  // îl trimitem înapoi la lista de hărți în loc să afișăm o pagină goală/crash.
  if (!map) {
    return <Navigate to="/utility" replace />;
  }

  return (
    <div>
      <h1 className="page-title">{map.name} – Utility</h1>
      <p className="page-subtitle">
        <strong>Choose a side:</strong>
      </p>

      <div className="grid grid-2">
        <SideCard
          title="CT-SIDE"
          image={ctImg}
          link={`/utility/${map.id}/sides/ct`}
        />

        <SideCard
          title="T-SIDE"
          image={tImg}
          link={`/utility/${map.id}/sides/t`}
        />
      </div>
    </div>
  );
}
