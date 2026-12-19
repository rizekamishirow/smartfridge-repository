export default function Stepper({ value, onChange }) {
  const n = parseInt(value, 10) || 1;
  return (
    <div className="stepper">
      <button type="button" className="stepper-btn" aria-label="Уменьшить" onClick={() => onChange(Math.max(1, n - 1))}>&minus;</button>
      <input id="qty" name="qty" type="number" min="1" value={value} onChange={(e) => onChange(e.target.value)} required />
      <button type="button" className="stepper-btn" aria-label="Увеличить" onClick={() => onChange(n + 1)}>+</button>
    </div>
  );
}
