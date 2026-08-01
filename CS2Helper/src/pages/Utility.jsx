import MapCard from "../components/MapCard";
import { maps } from "../data/mapsConfig";

export default function Utility() {
  return (
    <div>
      <h1 className="page-title">Utility</h1>
      <p className="page-subtitle">
        <strong>Choose a map:</strong>
      </p>

      <div className="grid grid-3">
        {maps.map((map) => (
          <MapCard
            key={map.id}
            name={map.name}
            image={map.image}
            logo={map.logo}
            link={`/utility/${map.id}`}
          />
        ))}
      </div>
    </div>
  );
}
