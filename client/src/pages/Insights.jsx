import { useEffect, useState } from "react";
import { api } from "../api.js";
import { formatDaysLabel } from "../utils/products.js";

// "2026-12-05" -> "сб"
const weekday = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("ru-RU", { weekday: "short" });

export default function Insights() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  // GET /api/stats — все цифры считает сервер по данным из базы
  useEffect(() => {
    api.get("/stats").then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <main className="page"><div className="container"><p className="form-alert is-error">{error}</p></div></main>;
  if (!stats) return <main className="page"><div className="container"><p className="muted">Загрузка…</p></div></main>;

  const peak = Math.max(1, ...stats.perDay.map((d) => d.count));

  return (
    <main className="page">
      <div className="container">
        <div className="page-head"><h1>Аналитика</h1><p>Сколько продуктов отслеживается и что скоро нужно съесть.</p></div>
        <div className="stat-row">
          <div className="stat"><b>{stats.total}</b><span>продуктов под учётом</span></div>
          <div className="stat"><b>{stats.expiringWeek}</b><span>истекают на этой неделе</span></div>
          <div className="stat"><b>{stats.expired}</b><span>с истёкшим сроком</span></div>
        </div>
        <div className="cols-2">
          <section className="panel chart-card">
            <h3 style={{ fontSize: "1.05rem" }}>Сколько продуктов истекает в ближайшие 7 дней</h3>
            <div className="bars">
              {stats.perDay.map((d) => (
                <div key={d.date} className={d.count === peak && d.count > 0 ? "bar-col is-peak" : "bar-col"}>
                  <div className="bar" style={{ height: Math.max(4, (d.count / peak) * 100) + "%" }} title={d.count + " шт."}></div>
                  <span className="day">{weekday(d.date)}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <h3 style={{ fontSize: "1.05rem", marginBottom: ".5rem" }}>Требует внимания</h3>
            {stats.attention.length === 0 && <p className="muted">Всё свежее — ничего срочного.</p>}
            {stats.attention.map((p) => (
              <div className="plain-row" key={p.id}>
                <span>{p.name}</span>
                <span className="chip chip-warn">{formatDaysLabel(p.days)}</span>
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
