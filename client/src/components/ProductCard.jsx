import { useState } from "react";
import { Link } from "react-router-dom";
import { daysUntil, formatDaysLabel, statusFromDays, freshnessPct, qtyLabel } from "../utils/products.js";

export default function ProductCard({ product, onDelete }) {
  const [hovered, setHovered] = useState(false);
  const days = daysUntil(product.expiry_date);
  const status = statusFromDays(days);

  return (
    <article className={`product-card is-${status}${hovered ? " is-hovered" : ""}`}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <h3><Link to={`/pantry/${product.id}`}>{product.name}</Link></h3>
      <p className="qty">{qtyLabel(product)}</p>
      <div className="freshness"><span style={{ width: freshnessPct(days) + "%" }}></span></div>
      <div className="card-row">
        <span className={`chip chip-${status}`}>{formatDaysLabel(days)}</span>
        <button className="icon-btn" aria-label={"Удалить " + product.name} onClick={() => onDelete(product.id)}>&times;</button>
      </div>
    </article>
  );
}
