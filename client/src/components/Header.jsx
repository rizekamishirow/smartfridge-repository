import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getToken, clearToken } from "../api.js";
import BrandMark from "./BrandMark.jsx";

const links = [
  ["/pantry", "Кладовая"],
  ["/recipe", "Рецепты"],
  ["/list", "Список покупок"],
  ["/insights", "Аналитика"],
  ["/profile", "Профиль"],
  ["/login", "Войти"],
];

export default function Header() {
  useLocation(); // перерисовываем шапку при каждой смене страницы (после входа / выхода)
  const loggedIn = !!getToken();
  const visibleLinks = loggedIn ? links.filter(([to]) => to !== "/login") : links;
  const [navOpen, setNavOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute("data-theme") || "light"
  );

  // Side effect: apply the theme to <html> and remember it
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("sf_theme", theme); } catch { /* ignore */ }
  }, [theme]);

  // Escape closes the mobile menu
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setNavOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="site-header">
      <div className="container">
        <Link className="brand" to="/">
          <BrandMark />
          <span className="brand-word">SmartFridge</span>
        </Link>
        <button className="nav-toggle" type="button" aria-label="Открыть меню"
          aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
          <span></span><span></span><span></span>
        </button>
        <nav className={navOpen ? "nav is-open" : "nav"} aria-label="Main" onClick={() => setNavOpen(false)}>
          {visibleLinks.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "is-active" : undefined)}>
              {label}
            </NavLink>
          ))}
          {/* Выход: стираем токен и уходим на страницу входа */}
          {loggedIn && <Link to="/login" onClick={clearToken}>Выйти</Link>}
        </nav>
        <button className="theme-toggle" type="button" aria-label="Переключить тему"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          <svg className="icon-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          <svg className="icon-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
        </button>
      </div>
    </header>
  );
}
