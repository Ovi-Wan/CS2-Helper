import { Link } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import { useTitle } from "../hooks/useTitle";

export default function NotFound() {
  useTheme("inferno");
  useTitle("Page not found");
  return (
    <section className="block block-top">
      <h1>This page doesn’t exist</h1>
      <p className="lede">The link may be old or mistyped.</p>
      <div className="row">
        <Link className="btn btn-main" to="/utility">Browse lineups</Link>
        <Link className="btn" to="/">Go to the home page</Link>
      </div>
    </section>
  );
}
