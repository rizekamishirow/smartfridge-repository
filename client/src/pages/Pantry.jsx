import { useState } from "react";
import { Link } from "react-router-dom";
import useProducts from "../hooks/useProducts.js";
import ProductCard from "../components/ProductCard.jsx";
import Modal from "../components/Modal.jsx";
import { daysUntil } from "../utils/products.js";

export default function Pantry() {
  const { products, loading, error, remove } = useProducts();
  const [search, setSearch] = useState("");
  const [pendingId, setPendingId] = useState(null); // id waiting for delete confirmation
  const [actionError, setActionError] = useState("");

  const q = search.trim().toLowerCase();
  const shown = products.filter((p) => p.name.toLowerCase().includes(q)); // derived data
  const expiring = products.filter((p) => { const d = daysUntil(p.expiry_date); return d >= 0 && d <= 7; }).length; // то же условие, что в /api/stats: от 0 до 7 дней, просроченные не считаются

  const confirmDelete = async () => {
    try {
      await remove(pendingId);
      setActionError("");
    } catch (e) {
      setActionError(e.message);
    }
    setPendingId(null);
  };

  return (
    <main className="page">
      <div className="container">
        <div className="toolbar">
          <div>
            <h1>Кладовая</h1>
            <p className="muted">
              {q ? `Показано ${shown.length} из ${products.length}` : `${products.length} продуктов \u00B7 ${expiring} истекают на этой неделе`}
            </p>
          </div>
          <Link className="btn btn-primary" to="/pantry/add">Добавить продукт</Link>
        </div>
        <div className="field" style={{ maxWidth: "20rem", marginBottom: "1.25rem" }}>
          <input type="text" placeholder="Искать продукт…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {(error || actionError) && <p className="form-alert is-error">{error || actionError}</p>}
        {loading && <p className="muted">Загрузка…</p>}
        {!loading && !error && products.length === 0 && <p className="muted">Кладовая пуста — добавьте первый продукт.</p>}
        <div className="product-grid">
          {shown.map((p) => <ProductCard key={p.id} product={p} onDelete={setPendingId} />)}
        </div>
      </div>
      <Modal open={pendingId !== null} onCancel={() => setPendingId(null)} onConfirm={confirmDelete} />
    </main>
  );
}
