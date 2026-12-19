import { Link } from "react-router-dom";
import Gauge from "../components/Gauge.jsx";
import { getToken } from "../api.js";

const ico = { className: "icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };

export default function Home() {
  const loggedIn = !!getToken(); // вошедшему пользователю не нужны кнопки регистрации и входа
  return (
    <main>
      <section className="hero">
        <span className="blob" style={{ width: "26rem", height: "26rem", background: "radial-gradient(circle,rgba(47,107,79,.14),transparent 70%)", top: "-9rem", left: "-11rem" }}></span>
        <span className="blob" style={{ width: "18rem", height: "18rem", background: "radial-gradient(circle,rgba(201,138,43,.18),transparent 70%)", bottom: "-6rem", right: "-4rem" }}></span>
        <div className="container">
          <div>
            <h1>Знайте, что в холодильнике, пока оно ещё свежее.</h1>
            <p className="lead">SmartFridge считает дни до конца срока годности и подсказывает рецепт, пока продукт не испортился.</p>
            <div className="actions">
              {loggedIn ? (
                <Link className="btn btn-primary" to="/pantry">Открыть кладовую</Link>
              ) : (
                <>
                  <Link className="btn btn-primary" to="/register">Создать аккаунт</Link>
                  <Link className="link" to="/login">Уже есть аккаунт</Link>
                </>
              )}
            </div>
          </div>
          <div className="gauge-wrap">
            <Gauge pct="78%" num="12" label="в кладовой">
              <span className="gauge-tag" style={{ top: "2%", left: "-2%" }}>2 сегодня</span>
              <span className="gauge-tag" style={{ bottom: "4%", right: "-8%" }}>4 на неделе</span>
            </Gauge>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><h2>Всё, что забывает кухня — помнит SmartFridge</h2></div>
          <div className="bento">
            <article className="tile tile-a">
              <svg {...ico}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></svg>
              <div className="tile-a-stats">
                <div><b>2</b><span>сегодня</span></div>
                <div><b>4</b><span>на неделе</span></div>
                <div><b>18</b><span>в порядке</span></div>
              </div>
              <div>
                <h3>Срок годности под контролем</h3>
                <p>Добавьте продукт один раз — дальше SmartFridge сам считает дни и предупреждает заранее.</p>
              </div>
            </article>
            <article className="tile tile-b">
              <svg {...ico}><path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 14 6 10z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
              <h3>Напоминания</h3><p>Видно, что портится раньше остального.</p>
            </article>
            <article className="tile tile-c">
              <svg {...ico}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16" /></svg>
              <h3>Рецепты</h3><p>Блюда из того, что нужно съесть первым.</p>
            </article>
            <article className="tile tile-d">
              <svg {...ico}><path d="M3 4h2l2.4 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6" /><circle cx="9.5" cy="20.5" r="1.3" /><circle cx="17" cy="20.5" r="1.3" /></svg>
              <h3>Список покупок</h3><p>Только то, чего правда не хватает.</p>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
}
