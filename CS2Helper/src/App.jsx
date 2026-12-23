import { useCallback, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import CommandPalette from "./components/CommandPalette";
import ErrorBoundary from "./components/ErrorBoundary";
import Navbar from "./components/Navbar";
import CalloutMap from "./pages/CalloutMap";
import Callouts from "./pages/Callouts";
import Home from "./pages/Home";
import Library from "./pages/Library";
import Lineups from "./pages/Lineups";
import MapPage from "./pages/MapPage";
import NotFound from "./pages/NotFound";
import Planner from "./pages/Planner";
import Plans from "./pages/Plans";
import Practice from "./pages/Practice";
import Shared from "./pages/Shared";
import Utility from "./pages/Utility";

export default function App() {
  const { pathname } = useLocation();
  const [searching, setSearching] = useState(false);
  const closeSearch = useCallback(() => setSearching(false), []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target.closest?.("input, textarea, select, dialog");
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Navbar onSearch={() => setSearching(true)} />
      <main id="main" tabIndex="-1">
        <ErrorBoundary key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/utility" element={<Utility />} />
          <Route path="/utility/:map" element={<MapPage />} />
          <Route path="/utility/:map/sides/:side" element={<Lineups />} />
          <Route path="/callouts" element={<Callouts />} />
          <Route path="/callouts/:map" element={<CalloutMap />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/plans/:map" element={<Planner />} />
          <Route path="/shared" element={<Shared />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/library" element={<Library />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ErrorBoundary>
      </main>
      <CommandPalette open={searching} onClose={closeSearch} />
    </>
  );
}
