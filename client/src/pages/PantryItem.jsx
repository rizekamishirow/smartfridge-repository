import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import Stepper from "../components/Stepper.jsx";
import Modal from "../components/Modal.jsx";
import { daysUntil, formatDaysLabel, statusFromDays, freshnessPct, unitRu } from "../utils/products.js";

export default function PantryItem() {
  const { id } = useParams(); // :id from the URL
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | notfound
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");
  const [expiry, setExpiry] = useState("");
  const [msg, setMsg] = useState(null); // { text, type }
  const [confirmOpen, setConfirmOpen] = useState(false);

  // GET /api/products/:id — загружаем продукт при открытии страницы
  useEffect(() => {
    api.get(`/products/${id}`)
      .then((p) => {
        setProduct(p); setName(p.name); setQty(String(p.quantity)); setExpiry(p.expiry_date);
        setStatus("ready");
      })
      .catch(() => setStatus("notfound"));
  }, [id]);

  if (status === "loading") {
    return <main className="page"><div className="container narrow"><p className="muted">Загрузка…</p></div></main>;
  }
  if (status === "notfound") {
    return (
      <main className="page"><div className="container narrow">
        <div className="panel"><h1>Продукт не найден</h1><Link className="btn btn-primary" to="/pantry">В кладовую</Link></div>
      </div></main>
    );
  }

  const days = daysUntil(expiry || product.expiry_date);
  const st = statusFromDays(days);

  async function handleSave(e) {
    e.preventDefault();
    try {
      // PUT /api/products/:id — обновляем запись
      const updated = await api.put(`/products/${product.id}`, {
        name: name.trim(),
        quantity: parseInt(qty, 10) || 1,
        unit: product.unit,
        category_id: product.category_id,
        expiry_date: expiry,
      });
      setProduct(updated);
      setMsg({ text: "Изменения сохранены.", type: "success" });
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  }

  async function handleDelete() {
    try {
      await api.del(`/products/${product.id}`); // DELETE /api/products/:id
      navigate("/pantry");
    } catch (err) {
      setConfirmOpen(false);
      setMsg({ text: err.message, type: "error" });
    }
  }

  const edit = (setter) => (v) => { setter(v); setMsg(null); };

  return (
    <main className="page">
      <div className="container narrow">
        <Link className="back-link" to="/pantry">← Кладовая</Link>
        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: ".25rem" }}>
            <h1>{name || product.name}</h1>
            <span className={`chip chip-${st}`}>{formatDaysLabel(days)}</span>
          </div>
          <div className="freshness" style={{ margin: "1rem 0 1.5rem" }}>
            <span style={{ width: freshnessPct(days) + "%" }}></span>
          </div>
          <form onSubmit={handleSave}>
            <div className="field"><label htmlFor="name">Название</label>
              <input id="name" type="text" value={name} onChange={(e) => edit(setName)(e.target.value)} required /></div>
            <div className="field"><label htmlFor="qty">Количество ({unitRu(product.unit)})</label>
              <Stepper value={qty} onChange={edit(setQty)} /></div>
            <div className="field"><label htmlFor="expiry">Срок годности</label>
              <input id="expiry" type="date" value={expiry} onChange={(e) => edit(setExpiry)(e.target.value)} required /></div>
            <p className={msg ? `form-alert is-${msg.type}` : "form-alert"}>{msg?.text}</p>
            <button className="btn btn-primary btn-block" type="submit">Сохранить изменения</button>
            <button className="btn btn-danger btn-block" type="button" onClick={() => setConfirmOpen(true)}>Удалить продукт</button>
          </form>
        </div>
      </div>
      <Modal open={confirmOpen} onCancel={() => setConfirmOpen(false)} onConfirm={handleDelete} />
    </main>
  );
}
