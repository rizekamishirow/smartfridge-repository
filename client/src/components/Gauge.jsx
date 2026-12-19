export default function Gauge({ pct, num, label, style, children }) {
  return (
    <div className="gauge" style={{ "--pct": pct, ...style }}>
      {children}
      <div className="gauge-center">
        <span className="gauge-num">{num}</span>
        <span className="gauge-label">{label}</span>
      </div>
    </div>
  );
}
