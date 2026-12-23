import { useEffect } from "react";

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | CS2 Helper` : "CS2 Helper: grenade lineups, callouts and routes";
  }, [title]);
}
