const team = [["С", "Сергей Кондрашов", "Backend и логика"], ["В", "Валерия Змиенко", "Frontend и UX"], ["В", "Вадим Бибик", "Интеграции и данные"]];

export default function About() {
  return (
    <main className="page">
      <div className="container">
        <div className="page-head"><h1>О проекте</h1></div>
        <p className="pull-quote">Еда теряется не потому, что о ней не заботятся — а потому, что о ней забывают. SmartFridge берёт эту заботу на себя.</p>
        <div className="cols-2">
          <section className="panel">
            <h3 style={{ fontSize: "1.05rem", marginBottom: ".5rem" }}>Команда</h3>
            {team.map(([letter, name, role]) => (
              <div className="team-row" key={name}>
                <div className="avatar sm">{letter}</div>
                <div><div>{name}</div><div className="role">{role}</div></div>
              </div>
            ))}
          </section>
          <section className="panel">
            <h3 style={{ fontSize: "1.05rem", marginBottom: ".25rem" }}>Куда движемся</h3>
            <div className="roadmap">
              <div className="stage"><span className="tag">Готово</span><p>Дизайн, вёрстка и интерфейс на React</p></div>
              <div className="stage"><span className="tag">Сейчас</span><p>Бэкенд на Express и SQLite, аккаунты (JWT) и защита от атак</p></div>
              <div className="stage is-next"><span className="tag">Дальше</span><p>Уведомления о сроках, PostgreSQL, публикация в интернете</p></div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
