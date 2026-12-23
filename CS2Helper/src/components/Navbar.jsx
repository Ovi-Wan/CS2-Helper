import { Link, NavLink } from "react-router-dom";
import Icon from "./Icon";

const LINKS = [
  { to: "/utility", label: "Lineups", icon: "crosshair" },
  { to: "/callouts", label: "Callouts", icon: "pin" },
  { to: "/plans", label: "Plans", icon: "board" },
  { to: "/practice", label: "Practice", icon: "sliders" },
  { to: "/library", label: "Library", icon: "shelf" },
];

export default function Navbar({ onSearch }) {
  return (
    <header className="nav">
      <Link to="/" className="nav-logo" viewTransition>
        <svg viewBox="0 0 34 26" width="34" height="26" aria-hidden="true">
          <path d="M2 24C5 9 14 3 23 9" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 3.500" />
          <circle cx="26" cy="16" r="7" fill="var(--accent)" />
        </svg>
        CS2 Helper
      </Link>
      <nav className="nav-links" aria-label="Main">
        {LINKS.map((l) => (
          <NavLink key={l.to} to={l.to} viewTransition>
            <Icon name={l.icon} />
            <span>{l.label}</span>
          </NavLink>
        ))}
      </nav>
      <button type="button" className="nav-search" onClick={onSearch}>
        <Icon name="search" size={18} />
        <span>Search</span>
        <kbd>/</kbd>
      </button>
    </header>
  );
}
