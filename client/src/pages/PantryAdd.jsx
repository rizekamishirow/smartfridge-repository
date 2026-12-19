import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Stepper from "../components/Stepper.jsx";
import { UNIT_RU } from "../utils/products.js";

const PRESETS = [["Завтра", 1], ["Через 3 дня", 3], ["Через неделю", 7], ["Через месяц", 30]]; // быстрый выбор срока годности
const isoIn = (days) => { // дата через N дней в формате ГГГГ-ММ-ДД по местному времени
  const d = new Date(); d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const UNITS = ["pcs", "g", "kg", "l", "pack"]; // значения для базы; на экране — русские названия

export default function PantryAdd() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("pcs");
  const [categoryId, setCategoryId] = useState("");
  const [expiry, setExpiry] = useState("");
  const [alert, setAlert] = useState(null); // { text, type }

  // Категории берём с сервера: GET /api/categories
  useEffect(() => {
    api.get("/categories")
      .then((list) => { setCategories(list); if (list[0]) setCategoryId(String(list[0].id)); })
      .catch((e) => setAlert({ text: e.message, type: "error" }));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !expiry) {
      setAlert({ text: "Заполните название и срок годности.", type: "error" });
      return;
    }
    try {
      // POST /api/products — создаём запись в базе данных
      await api.post("/products", {
        name: name.trim(),
        quantity: parseInt(qty, 10) || 1,
        unit,
        category_id: categoryId ? Number(categoryId) : null,
        expiry_date: expiry,
      });
      setAlert({ text: "Продукт добавлен, открываем кладовую\u2026", type: "success" });
      setTimeout(() => navigate("/pantry"), 500);
    } catch (err) {
      setAlert({ text: err.message, type: "error" });
    }
  }

  return (
    <main className="page">
      <div className="container narrow">
        <Link className="back-link" to="/pantry">← Кладовая</Link>
        <div className="panel">
          <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7l9-4 9 4-9 4-9-4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></svg>
          <h1 style={{ marginTop: "1rem" }}>Добавить продукт</h1>
          <p className="lead muted" style={{ marginBottom: "1.5rem" }}>Название, количество и срок годности — этого достаточно.</p>
          <form onSubmit={handleSubmit} noValidate>
            <div className="field"><label htmlFor="name">Название</label>
              <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required /></div>
            <div className="field"><label htmlFor="qty">Количество</label><Stepper value={qty} onChange={setQty} /></div>
            <div className="field"><label htmlFor="unit">Единица</label>
              <select id="unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
                {UNITS.map((u) => <option key={u} value={u}>{UNIT_RU[u]}</option>)}
              </select></div>
            <div className="field"><label htmlFor="category">Категория</label>
              <select id="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
            <div className="field"><label htmlFor="expiry">Срок годности</label>
              <input id="expiry" type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} required />
              <div className="date-presets" role="group" aria-label="Быстрый выбор срока годности">
                {PRESETS.map(([label, d]) => (
                  <button key={d} type="button" className={expiry === isoIn(d) ? "is-on" : undefined} onClick={() => setExpiry(isoIn(d))}>{label}</button>
                ))}
              </div></div>
            <p className={alert ? `form-alert is-${alert.type}` : "form-alert"}>{alert?.text}</p>
            <button className="btn btn-primary btn-block" type="submit">Сохранить продукт</button>
            <Link className="btn btn-secondary btn-block" to="/pantry">Отмена</Link>
          </form>
        </div>
      </div>
    </main>
  );
}
