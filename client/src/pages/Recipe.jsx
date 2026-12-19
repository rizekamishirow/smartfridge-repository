import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { RECIPES, CATEGORIES } from "../data/recipes.js";
import { daysUntil, formatDaysLabel, statusFromDays } from "../utils/products.js";

// Ищем в кладовой продукт, подходящий под ингредиент (по ключевым словам в названии)
const findProduct = (ing, products) =>
  products.find((p) => ing.keys.some((k) => p.name.toLowerCase().includes(k)));

// Сопоставляем рецепт с кладовой: что есть, чего не хватает, есть ли «скоропортящееся»
function analyze(recipe, products) {
  const items = recipe.ingredients.map((ing) => ({ ...ing, product: findProduct(ing, products) }));
  const have = items.filter((i) => i.product).length;
  const missing = items.filter((i) => !i.product);
  const urgent = items.some((i) => i.product && daysUntil(i.product.expiry_date) <= 3);
  return { recipe, items, have, total: items.length, missing, urgent };
}

export default function Recipe() {
  const [products, setProducts] = useState([]);
  const [shopping, setShopping] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Все");
  const [onlyReady, setOnlyReady] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [msg, setMsg] = useState("");
  const detailRef = useRef(null);

  // Загружаем кладовую (GET /api/products) и список покупок (GET /api/shopping)
  useEffect(() => {
    Promise.all([api.get("/products"), api.get("/shopping")])
      .then(([p, s]) => { setProducts(p); setShopping(s); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Фильтры + сортировка: сначала то, что почти готово и спасает продукты с коротким сроком
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RECIPES.map((r) => analyze(r, products))
      .filter((a) => category === "Все" || a.recipe.category === category)
      .filter((a) => !q || a.recipe.title.toLowerCase().includes(q) || a.recipe.ingredients.some((i) => i.name.toLowerCase().includes(q)))
      .filter((a) => !onlyReady || a.missing.length === 0)
      .sort((a, b) => (b.have / b.total + (b.urgent ? 0.25 : 0)) - (a.have / a.total + (a.urgent ? 0.25 : 0)) || a.recipe.minutes - b.recipe.minutes);
  }, [products, search, category, onlyReady]);

  const selected = selectedId ? analyze(RECIPES.find((r) => r.id === selectedId), products) : null;

  function open(id) {
    setSelectedId(id); setMsg("");
    setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  // Добавляем недостающие ингредиенты в список покупок: POST /api/shopping для каждого
  async function addMissing(a) {
    const inList = new Set(shopping.map((s) => s.text.toLowerCase()));
    const toAdd = a.missing.filter((m) => !inList.has(m.name.toLowerCase()));
    try {
      const created = [];
      for (const m of toAdd) created.push(await api.post("/shopping", { text: m.name }));
      setShopping([...shopping, ...created]);
      setMsg(toAdd.length ? `Добавлено в список покупок: ${toAdd.length}` : "Всё недостающее уже в списке покупок.");
    } catch (e) { setMsg(e.message); }
  }

  return (
    <main className="page">
      <div className="container">
        <div className="page-head">
          <h1>Рецепты</h1>
          <p>Подбираем блюда из того, что уже лежит в кладовой, и сначала предлагаем те, что спасут продукты с коротким сроком.</p>
        </div>

        <div className="filters">
          <div className="field"><input type="text" placeholder="Искать рецепт или ингредиент…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Поиск рецептов" /></div>
          {["Все", ...CATEGORIES].map((c) => (
            <button key={c} type="button" className={category === c ? "pill is-active" : "pill"} onClick={() => setCategory(c)}>{c}</button>
          ))}
          <button type="button" className={onlyReady ? "pill is-active" : "pill"} onClick={() => setOnlyReady(!onlyReady)}>Можно готовить сейчас</button>
        </div>

        {error && <p className="form-alert is-error">{error}</p>}
        {loading && <p className="muted">Загрузка…</p>}

        {selected && (
          <section className="panel recipe-detail" ref={detailRef}>
            <div className="detail-head">
              <div>
                <h2 className="recipe-title" style={{ fontSize: "1.6rem" }}>{selected.recipe.title}</h2>
                <p className="recipe-meta"><span>{selected.recipe.category}</span><span>{selected.recipe.minutes} мин</span><span>{selected.recipe.level}</span></p>
              </div>
              <button className="btn btn-secondary" type="button" onClick={() => setSelectedId(null)}>Закрыть</button>
            </div>
            <div className="cols-2">
              <div>
                <h3 style={{ fontSize: "1.1rem", marginBottom: ".75rem" }}>Ингредиенты</h3>
                <ul className="ingredient-list">
                  {selected.items.map((i) => (
                    <li key={i.name}>
                      <span className="dot" style={{ background: i.product ? "var(--accent)" : "var(--warn)" }}></span>
                      {i.name}, {i.amount}
                      {i.product
                        ? <span className={`chip chip-${statusFromDays(daysUntil(i.product.expiry_date))}`}>{formatDaysLabel(daysUntil(i.product.expiry_date))}</span>
                        : <span className="muted"> — нужно купить</span>}
                    </li>
                  ))}
                </ul>
                {selected.recipe.staples && <p className="muted" style={{ marginTop: ".5rem" }}>Ещё понадобятся: {selected.recipe.staples}.</p>}
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem", marginBottom: ".25rem" }}>Шаги</h3>
                <ol className="step-list">{selected.recipe.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              </div>
            </div>
            {selected.missing.length > 0 && (
              <button className="btn btn-primary" type="button" onClick={() => addMissing(selected)}>
                Добавить недостающее в список покупок ({selected.missing.length})
              </button>
            )}
            {msg && <p className="form-alert is-success" style={{ marginTop: ".75rem" }}>{msg}</p>}
          </section>
        )}

        {!loading && list.length === 0 && <p className="muted">Ничего не найдено — измените фильтры.</p>}
        <div className="recipe-grid">
          {list.map((a) => (
            <article key={a.recipe.id} className={a.recipe.id === selectedId ? "recipe-card is-selected" : "recipe-card"}
              tabIndex={0} onClick={() => open(a.recipe.id)} onKeyDown={(e) => e.key === "Enter" && open(a.recipe.id)}>
              <h3>{a.recipe.title}</h3>
              <p className="recipe-meta"><span>{a.recipe.category}</span><span>{a.recipe.minutes} мин</span><span>{a.recipe.level}</span></p>
              <div className="progress" aria-hidden="true"><span style={{ width: (a.have / a.total) * 100 + "%" }}></span></div>
              <p className="recipe-meta">Есть {a.have} из {a.total} ингредиентов</p>
              <div className="badges">
                {a.missing.length === 0 ? <span className="chip chip-ok">Можно готовить</span> : <span className="chip chip-soon">Не хватает: {a.missing.length}</span>}
                {a.urgent && <span className="chip chip-warn">Спасает продукты</span>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
