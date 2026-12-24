const TYPES = ["event", "task"] as const;
const ASSIGNEES = ["me", "partner", "both"] as const;
const REPEATS = ["none", "daily", "weekly"] as const;

// A repeating item is stored once; "date" is then the first day of the series.
export type ScheduleItem = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  type: (typeof TYPES)[number];
  assignee: (typeof ASSIGNEES)[number];
  repeat: (typeof REPEATS)[number];
  doneDates: string[]; // the days on which a task was done
};

export type NewScheduleItem = Omit<ScheduleItem, "id" | "doneDates">;

// One item on one day. "date" is that day and "startDate" is the date of the stored item.
export type ScheduleOccurrence = Omit<ScheduleItem, "doneDates"> & { startDate: string; done: boolean };

export interface ScheduleStore {
  // Items that may occur between the two dates (inclusive), oldest item first.
  listBetween(from: string, to: string): Promise<ScheduleItem[]>;
  // Resolves to null when there is no item with this id, like update and setDone.
  get(id: string): Promise<ScheduleItem | null>;
  add(input: NewScheduleItem): Promise<ScheduleItem>;
  // Replaces everything except doneDates.
  update(id: string, input: NewScheduleItem): Promise<ScheduleItem | null>;
  setDone(id: string, date: string, done: boolean): Promise<ScheduleItem | null>;
  // Resolves to false when there is no item with this id.
  remove(id: string): Promise<boolean>;
}

// Used by the tests: nothing is saved after the process stops.
export function createMemoryScheduleStore(): ScheduleStore {
  const items = new Map<string, ScheduleItem>();
  let nextId = 1;

  return {
    async listBetween(from, to) {
      return [...items.values()].filter(
        (item) => item.date <= to && (item.repeat !== "none" || item.date >= from),
      );
    },
    async get(id) {
      return items.get(id) ?? null;
    },
    async add(input) {
      const item = { id: String(nextId++), ...input, doneDates: [] };
      items.set(item.id, item);
      return item;
    },
    async update(id, input) {
      const current = items.get(id);
      if (!current) return null;
      const item = { id, ...input, doneDates: current.doneDates };
      items.set(id, item);
      return item;
    },
    async setDone(id, date, done) {
      const current = items.get(id);
      if (!current) return null;
      const doneDates = current.doneDates.filter((day) => day !== date);
      if (done) doneDates.push(date);
      const item = { ...current, doneDates };
      items.set(id, item);
      return item;
    },
    async remove(id) {
      return items.delete(id);
    },
  };
}

// Dates are calculated in UTC, so daylight saving time cannot move an item to another day.
function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  const result = toUtcDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function occursOn(item: ScheduleItem, date: string): boolean {
  if (item.repeat === "none" || date <= item.date) return date === item.date;
  return item.repeat === "daily" || toUtcDate(date).getUTCDay() === toUtcDate(item.date).getUTCDay();
}

export function toOccurrence({ doneDates, ...item }: ScheduleItem, date: string): ScheduleOccurrence {
  return { ...item, date, startDate: item.date, done: item.type === "task" && doneDates.includes(date) };
}

// Sorted by day and then by time; items with no time come first in their day.
export function expandWeek(items: ScheduleItem[], weekStart: string): ScheduleOccurrence[] {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  return days.flatMap((day) =>
    items
      .filter((item) => occursOn(item, day))
      .map((item) => toOccurrence(item, day))
      .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "")),
  );
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // A day such as 2026-02-30 is either invalid or moves to another date.
  const date = toUtcDate(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isOneOf(options: readonly string[], value: unknown): boolean {
  return typeof value === "string" && options.includes(value);
}

// The validators return an error message, or null when the input is valid.
export function validateScheduleItem(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return "Body must be a JSON object";
  const { title, date, time, type, assignee, repeat, done } = body as Record<string, unknown>;
  if (typeof title !== "string" || title.trim() === "") return "title is required";
  if (!isDate(date)) return "date must be a real date in the format YYYY-MM-DD";
  if (time !== undefined && (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
    return "time must be between 00:00 and 23:59 in the format HH:MM";
  }
  if (!isOneOf(TYPES, type)) return `type must be one of: ${TYPES.join(", ")}`;
  if (!isOneOf(ASSIGNEES, assignee)) return `assignee must be one of: ${ASSIGNEES.join(", ")}`;
  if (!isOneOf(REPEATS, repeat)) return `repeat must be one of: ${REPEATS.join(", ")}`;
  if (done !== undefined) return "done is saved per date: use PUT /api/schedule/:id/done";
  return null;
}

export function validateDone(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return "Body must be a JSON object";
  const { date, done } = body as Record<string, unknown>;
  if (!isDate(date)) return "date must be a real date in the format YYYY-MM-DD";
  if (typeof done !== "boolean") return "done must be true or false";
  return null;
}

export function validateWeekStart(weekStart: unknown): string | null {
  if (!isDate(weekStart)) return "weekStart must be a real date in the format YYYY-MM-DD";
  if (toUtcDate(weekStart).getUTCDay() !== 0) return "weekStart must be a Sunday";
  return null;
}
