import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Profile() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState(null); // { text, type }

  // GET /api/auth/me — данные текущего пользователя
  useEffect(() => {
    api.get("/auth/me")
      .then((u) => { setName(u.name); setEmail(u.email); })
      .catch((e) => setMsg({ text: e.message, type: "error" }));
  }, []);

  async function save(e) {
    e.preventDefault();
    try {
      const u = await api.put("/auth/me", { name }); // PUT /api/auth/me — меняется только имя
      setName(u.name);
      setMsg({ text: "Изменения сохранены.", type: "success" });
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  }

  return (
    <main className="page">
      <div className="container narrow">
        <section className="panel">
          <div className="profile-head">
            <div className="avatar">{(name || "?").charAt(0).toUpperCase()}</div>
            <div><h1 style={{ fontSize: "1.5rem" }}>{name || "Профиль"}</h1><p className="muted">{email}</p></div>
          </div>
          <form onSubmit={save}>
            <div className="field"><label htmlFor="name">Имя</label>
              <input id="name" type="text" value={name} onChange={(e) => { setName(e.target.value); setMsg(null); }} required /></div>
            <div className="field"><label htmlFor="email">Email</label>
              <input id="email" type="email" value={email} readOnly />
              <p className="field-hint">Email — ваш уникальный ключ для входа, поэтому изменить его нельзя.</p></div>
            <p className={msg ? `form-alert is-${msg.type}` : "form-alert"}>{msg?.text}</p>
            <button className="btn btn-primary" type="submit">Сохранить изменения</button>
          </form>
        </section>
      </div>
    </main>
  );
}
