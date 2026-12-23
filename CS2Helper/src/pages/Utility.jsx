import MapPanels from "../components/MapPanels";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { panelCount } from "../lib/format";
import { countReady } from "../lib/lineups";
import { useStore } from "../lib/store";

export default function Utility() {
  useTheme("mirage");
  useTitle("Lineups");
  const { custom } = useStore();
  return (
    <section className="block block-wide block-top">
      <h1>Lineups</h1>
      <p className="lede">Choose the map you’re playing.</p>
      <MapPanels to={(m) => `/utility/${m.id}`} detail={(m) => panelCount(countReady(m.id, custom).total)} />
    </section>
  );
}
