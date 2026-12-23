import { useEffect, useState } from "react";
import { loadGeometry } from "../lib/geometry";

export function useGeometry(mapId) {
  const [state, setState] = useState({ mapId: null, geo: null });
  useEffect(() => {
    let live = true;
    loadGeometry(mapId)
      .then((geo) => live && setState({ mapId, geo }))
      .catch(() => live && setState({ mapId, geo: null }));
    return () => {
      live = false;
    };
  }, [mapId]);
  return state.mapId === mapId ? state.geo : null;
}
