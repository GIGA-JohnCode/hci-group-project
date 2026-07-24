export function getCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month - 1, 1).getDay();
  const total = new Date(year, month, 0).getDate();
  const out: (number | null)[] = Array(firstDay).fill(null);
  for (let d = 1; d <= total; d++) out.push(d);
  return out;
}
