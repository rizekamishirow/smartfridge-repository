import { useEffect, useState } from "react";
import { api } from "../api.js";

// Одна панелька-карточка позиции.
// Объявлена ВНЕ компонента List: если описать компонент внутри другого компонента, то при каждом рендере
// React получает «новый» тип и пересоздаёт все плитки заново (теряются состояние и фокус).
function Tile({ item, onToggle, onRemove }) {
  return (
    <div className={item.done ? "shop-item is-done" : "shop-item"}>
      <label className="cb"><input type="checkbox" checked={item.done} onChange={() => onToggle(item)} aria-label={item.text} /><span></span></label>
      <span className="name">{item.text}</span>
      <button className="icon-btn" type="button" aria-label={"Удалить " + item.text} onClick={() => onRemove(item.id)}>&times;</button>
    </div>
  );
}

export default function List() {
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const todo = items.filter((i) => !i.done);
  const bought = items.filter((i) => i.done);

  // GET /api/shopping
  useEffect(() => {
    api.get("/shopping").then(setItems).catch((e) => setError(e.message));
  }, []);

  async function toggle(item) {
    try {
      const updated = await api.put(`/shopping/${item.id}`, { done: !item.done }); // PUT
      setItems((list) => list.map((i) => (i.id === item.id ? updated : i)));
    } catch (e) { setError(e.message); }
  }

  async function add(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const created = await api.post("/shopping", { text: text.trim() }); // POST
      setItems((list) => [...list, created]);
      setText(""); setError("");
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    try {
      await api.del(`/shopping/${id}`); // DELETE
      setItems((list) => list.filter((i) => i.id !== id));
    } catch (e) { setError(e.message); }
  }

  async function clearBought() {
    try {
      for (const i of bought) await api.del(`/shopping/${i.id}`);
      setItems(todo);
    } catch (e) { setError(e.message); }
  }

  return (
    <main className="page">
      <div className="container">
        <div className="page-head">
          <h1>Список покупок</h1>
          <p>То, чего не хватает для ближайших рецептов.</p>
        </div>

        <form className="panel add-row" onSubmit={add}>
          <div className="field">
            <label htmlFor="item">Новая позиция</label>
            <input id="item" type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Например, молоко" required />
          </div>
          <button className="btn btn-primary" type="submit">Добавить</button>
        </form>

        {error && <p className="form-alert is-error" style={{ marginTop: "1rem" }}>{error}</p>}

        <div className="section-title"><h2>Нужно купить ({todo.length})</h2></div>
        {todo.length === 0 && <p className="muted">Список пуст — всё куплено.</p>}
        <div className="shop-grid">{todo.map((i) => <Tile key={i.id} item={i} onToggle={toggle} onRemove={remove} />)}</div>

        {bought.length > 0 && (
          <>
            <div className="section-title">
              <h2>Куплено ({bought.length})</h2>
              <button className="btn btn-secondary" type="button" onClick={clearBought}>Очистить купленное</button>
            </div>
            <div className="shop-grid">{bought.map((i) => <Tile key={i.id} item={i} onToggle={toggle} onRemove={remove} />)}</div>
          </>
        )}
      </div>
    </main>
  );
}
