import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";

/* Pagini principale */
import Home from "./pages/Home";
import Utility from "./pages/Utility";
import Callouts from "./pages/Callouts";

/* Pagini Utility (dinamice, pe baza :map și :side din URL) */
import MapUtility from "./pages/utility/MapUtility";
import MapSideLineups from "./pages/utility/sides/MapSideLineups";

export default function App() {
  const location = useLocation();

  return (
    <>
      <Navbar />

      <main className="page-wrapper">
        {/* key schimbat = forțează fade-in la fiecare schimbare de pagină */}
        <section key={location.pathname} className="page-shell">
          <Routes location={location}>
            {/* Pagini fără carduri */}
            <Route path="/" element={<Home />} />

            {/* Pagini cu carduri */}
            <Route path="/utility" element={<Utility />} />

            {/* Pagină Utility per hartă (alegere side) */}
            <Route path="/utility/:map" element={<MapUtility />} />

            {/* Pagină Callouts */}
            <Route path="/callouts" element={<Callouts />} />

            {/* Pagină Utility – lineups pentru un side anume (ct/t) */}
            <Route path="/utility/:map/sides/:side" element={<MapSideLineups />} />
          </Routes>
        </section>
      </main>
    </>
  );
}
