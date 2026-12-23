import { Link } from "react-router-dom";
import MapPanels from "../components/MapPanels";
import { getMapById } from "../data/mapsConfig";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";
import { plural } from "../lib/format";
import { SIDES } from "../lib/lineups";
import { useStore } from "../lib/store";

export default function Plans() {
  useTheme("ancient");
  useTitle("Plans");
  const { plans } = useStore();
  const count = (id) => plans.filter((p) => p.map === id).length;
  return (
    <section className="block block-wide block-top">
      <h1>Plans</h1>
      <p className="lede">Draw an execute on the 3D map: who runs where, which grenades fly, and when. Then play it back or send it to your team.</p>
      <MapPanels to={(m) => `/plans/${m.id}`} detail={(m) => (count(m.id) ? plural(count(m.id), "plan") : "Start a plan")} />
      {plans.length > 0 && (
        <ul className="rows rows-plain">
          {plans.map((p) => (
            <li key={p.id}>
              <img src={getMapById(p.map).logo} alt="" />
              <Link to={`/plans/${p.map}?plan=${p.id}`} viewTransition>{p.name}</Link>
              <span>{getMapById(p.map).name} {SIDES[p.side]}</span>
              <span>{plural(p.steps.length, "step")}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
