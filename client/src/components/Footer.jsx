import { Link } from "react-router-dom";
import BrandMark from "./BrandMark.jsx";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand"><BrandMark /><span className="brand-word">SmartFridge</span></div>
            <p>Небольшой трекер продуктов: меньше забытой еды, меньше отходов.</p>
          </div>
          <div>
            <h4>Разделы</h4>
            <ul>
              <li><Link to="/pantry">Кладовая</Link></li>
              <li><Link to="/recipe">Рецепты</Link></li>
              <li><Link to="/list">Покупки</Link></li>
              <li><Link to="/insights">Аналитика</Link></li>
            </ul>
          </div>
          <div>
            <h4>Проект</h4>
            <ul>
              <li><Link to="/about">О проекте</Link></li>
              <li><Link to="/profile">Профиль</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">SmartFridge — Сергей Кондрашов, Валерия Змиенко, Вадим Бибик</div>
      </div>
    </footer>
  );
}
