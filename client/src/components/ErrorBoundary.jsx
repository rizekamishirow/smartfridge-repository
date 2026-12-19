import { Component } from "react";
import { useLocation } from "react-router-dom";

// Catches render errors so the page is never blank: it shows the error text instead
class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("App crashed:", error, info.componentStack); }
  componentDidUpdate(prev) {
    // leaving the broken page resets the boundary
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="page"><div className="container narrow"><div className="panel">
        <h1>Что-то пошло не так</h1>
        <p className="muted">Сделайте скриншот этой ошибки и нажмите «Перезагрузить».</p>
        <pre style={{ whiteSpace: "pre-wrap", fontSize: ".85rem" }}>{String(this.state.error.stack || this.state.error)}</pre>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>Перезагрузить</button>
      </div></div></main>
    );
  }
}

export default function ErrorBoundary({ children }) {
  const { pathname } = useLocation();
  return <Boundary resetKey={pathname}>{children}</Boundary>;
}
