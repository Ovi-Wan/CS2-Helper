import { useLayoutEffect } from "react";
import { THEMES } from "../data/mapsConfig";

// Repaints the whole page in a map's colours. The transition itself lives in index.css (@property).
export function useTheme(mapId) {
  useLayoutEffect(() => {
    const theme = THEMES[mapId] ?? THEMES.mirage;
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme)) root.style.setProperty(`--${key}`, value);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.ground);
  }, [mapId]);
}
