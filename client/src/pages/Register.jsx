import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Gauge from "../components/Gauge.jsx";
import { api, setToken } from "../api.js";

const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function Register() {
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [bad, setBad] = useState({});      // which fields are invalid
  const [alert, setAlert] = useState(null); // { text, type }

  function change(e) {
    setF({ ...f, [e.target.name]: e.target.value });
    setBad({ ...bad, [e.target.name]: false });
  }

  async function submit(e) {
    e.preventDefault();
    const errs = [];
    const nb = {};
    if (!f.name.trim()) { errs.push("Введите имя."); nb.name = true; }
    if (!validEmail(f.email.trim())) { errs.push("Проверьте формат email."); nb.email = true; }
    if (f.password.length < 8 || f.password.length > 72) { errs.push("Пароль: от 8 до 72 символов."); nb.password = true; }
    else if (!/[A-Za-zА-Яа-яЁё]/.test(f.password) || !/\d/.test(f.password)) { errs.push("Пароль должен содержать буквы и цифры."); nb.password = true; }
    if (f.confirm !== f.password) { errs.push("Пароли не совпадают."); nb.confirm = true; }
    setBad(nb);
    if (errs.length) { setAlert({ text: errs[0], type: "error" }); return; }
    try {
      // POST /api/auth/register -> { token, user }
      const { token } = await api.post("/auth/register", { name: f.name, email: f.email, password: f.password });
      setToken(token);
      setAlert({ text: "Аккаунт создан! Переходим в кладовую\u2026", type: "success" });
      setTimeout(() => navigate("/pantry"), 700);
    } catch (err) {
      setAlert({ text: err.message, type: "error" });
    }
  }

  const mismatch = f.confirm && f.confirm !== f.password; // live check
  const cls = (invalid) => (invalid ? "field is-invalid" : "field");

  return (
    <main className="auth-split">
      <section className="auth-panel">
        <span className="blob" style={{ width: "20rem", height: "20rem", background: "radial-gradient(circle,rgba(47,107,79,.22),transparent 70%)", bottom: "-6rem", left: "-6rem" }}></span>
        <Gauge pct="30%" num="0" label="продуктов пока" style={{ position: "relative", zIndex: 1 }} />
        <h2>Начните отслеживать продукты за минуту.</h2>
        <p>Первая запись в кладовой — и напоминания уже работают.</p>
      </section>
      <section className="auth-form-side">
        <div className="form-card">
          <h1>Создать аккаунт</h1>
          <p className="lead">Это бесплатно и быстро.</p>
          <form onSubmit={submit} noValidate>
            <div className={cls(bad.name)}><label htmlFor="name">Имя</label><input id="name" name="name" type="text" autoComplete="name" value={f.name} onChange={change} /></div>
            <div className={cls(bad.email)}><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" value={f.email} onChange={change} /></div>
            <div className={cls(bad.password)}><label htmlFor="password">Пароль</label><input id="password" name="password" type="password" autoComplete="new-password" value={f.password} onChange={change} /></div>
            <div className={cls(bad.confirm || mismatch)}><label htmlFor="confirm">Повторите пароль</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" value={f.confirm} onChange={change} /></div>
            <p className={alert ? `form-alert is-${alert.type}` : "form-alert"}>{alert?.text}</p>
            <button className="btn btn-primary btn-block" type="submit">Создать аккаунт</button>
          </form>
          <p className="switch">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
        </div>
      </section>
    </main>
  );
}
