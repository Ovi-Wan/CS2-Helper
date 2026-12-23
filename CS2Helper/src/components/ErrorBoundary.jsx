import { Component } from "react";

// If a page ever fails, the rest of the site stays usable.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="block block-top">
        <h1>This page stopped working</h1>
        <p className="lede">Your saved lineups and plans are still here. Reload to try again.</p>
        <div className="row">
          <button type="button" className="btn btn-main" onClick={() => window.location.reload()}>Reload</button>
          <a className="btn" href="/">Go to the home page</a>
        </div>
      </section>
    );
  }
}
