import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, setToken } from "../api.js";
import Gauge from "../components/Gauge.jsx";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      // POST /api/auth/login -> { token, user }
      const { token } = await api.post("/auth/login", { email, password });
      setToken(token);
      navigate("/pantry");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <main className="auth-split">
      <section className="auth-panel">
        <span className="blob" style={{ width: "20rem", height: "20rem", background: "radial-gradient(circle,rgba(201,138,43,.18),transparent 70%)", top: "-6rem", right: "-6rem" }}></span>
        <Gauge pct="78%" num="12" label="в кладовой" style={{ position: "relative", zIndex: 1 }} />
        <h2>С возвращением. Посмотрим, что в холодильнике.</h2>
        <p>Вход займёт меньше минуты.</p>
      </section>
      <section className="auth-form-side">
        <div className="form-card">
          <h1>Вход</h1>
          <p className="lead">Рады видеть снова.</p>
          <form onSubmit={submit}>
            <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} required /></div>
            <div className="field"><label htmlFor="password">Пароль</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} required /></div>
            <p className={error ? "form-alert is-error" : "form-alert"}>{error}</p>
            <button className="btn btn-primary btn-block" type="submit">Войти</button>
          </form>
          <p className="switch">Ещё нет аккаунта? <Link to="/register">Создать</Link></p>
        </div>
      </section>
    </main>
  );
}
