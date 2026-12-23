import MapPanels from "../components/MapPanels";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { knownAreas } from "../data/callouts";
import { useStore } from "../lib/store";

export default function Callouts() {
  useTheme("overpass");
  useTitle("Callouts");
  const { quiz } = useStore();
  return (
    <section className="block block-wide block-top">
      <h1>Callouts</h1>
      <p className="lede">Learn the names on a 3D model, time a rotation, then quiz yourself.</p>
      <MapPanels
        to={(m) => `/callouts/${m.id}`}
        detail={(m) => (quiz[m.id] ? `Best quiz ${quiz[m.id].score} of 10` : knownAreas(m.id).length ? "Callouts, routes, quiz" : "")}
      />
    </section>
  );
}
