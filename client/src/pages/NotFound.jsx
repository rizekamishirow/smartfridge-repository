import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="notfound">
      <div className="container">
        <div>
          <p className="code">404</p>
          <h1>Такой страницы нет</h1>
          <p>Возможно, адрес изменился или продукт уже съеден. Вернитесь на главную и начните заново.</p>
          <div className="actions"><Link className="btn btn-primary" to="/">На главную</Link></div>
        </div>
        <div className="shelf-art">
          <div className="shelf-row"><span className="jar" style={{ left: "6%" }}></span><span className="jar" style={{ left: "40%" }}></span></div>
          <div className="shelf-row"><span className="jar" style={{ left: "20%" }}></span></div>
          <div className="shelf-row"><span className="jar" style={{ left: "55%" }}></span><span className="jar" style={{ left: "78%" }}></span></div>
        </div>
      </div>
    </main>
  );
}
