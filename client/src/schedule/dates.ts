// Dates are YYYY-MM-DD strings, as in the API. They are calculated in UTC, so
// daylight saving time cannot move them to another day.
export const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

export function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

// The Sunday on or before the date.
export function weekStartOf(date: string): string {
  return addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
}

export function formatDay(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${day}.${month}`;
}

// For example: יום שלישי, 22.12.2026
export function formatFullDate(date: string): string {
  const dayName = DAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return `${dayName === "שבת" ? "שבת" : `יום ${dayName}`}, ${formatDay(date)}.${date.slice(0, 4)}`;
}

export function formatWeek(weekStart: string): string {
  const end = addDays(weekStart, 6);
  return `${formatDay(weekStart)}.${weekStart.slice(0, 4)} – ${formatDay(end)}.${end.slice(0, 4)}`;
}
