// Вспомогательные функции для дат и статусов (данные теперь хранятся на сервере)
// Единицы в базе хранятся как pcs/g/kg..., а пользователь видит их по-русски
export const UNIT_RU = { pcs: "шт", g: "г", kg: "кг", l: "л", pack: "уп.", cups: "стак.", loaf: "буханка" };
export const unitRu = (u) => UNIT_RU[u] || u;

export function qtyLabel(p) {
  return `${p.quantity} ${unitRu(p.unit)}`;
}

export function daysUntil(dateStr) {
  // new Date("2026-12-14") трактует строку как UTC-полночь, и в поясах западнее UTC дата сдвигается на день назад.
  // Поэтому собираем локальную дату из чисел — так же, как это делает сервер (routes/stats.js).
  const [y, m, d] = dateStr.split("-").map(Number);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

export function formatDaysLabel(days) {
  if (days < 0) return "срок истёк";
  if (days === 0) return "истекает сегодня";
  // русские окончания: 1 день, 2–4 дня, 5+ дней (11–14 — «дней»)
  const last = days % 10, lastTwo = days % 100;
  if (last === 1 && lastTwo !== 11) return `остался ${days} день`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `осталось ${days} дня`;
  return `осталось ${days} дней`;
}

export const statusFromDays = (d) => (d <= 2 ? "warn" : d <= 6 ? "soon" : "ok");
export const freshnessPct = (d) => Math.min(100, Math.max(6, Math.round((d / 60) * 100)));
