export const TYPE_LABELS = { event: "אירוע", task: "משימה" } as const;
export const ASSIGNEE_LABELS = { me: "אני", partner: "בן הזוג", both: "שנינו" } as const;
export const REPEAT_LABELS = { none: "לא חוזר", daily: "כל יום", weekly: "כל שבוע" } as const;

// What the form sends. For a repeating item, "date" is the first day of the series.
export type ScheduleFields = {
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  type: keyof typeof TYPE_LABELS;
  assignee: keyof typeof ASSIGNEE_LABELS;
  repeat: keyof typeof REPEAT_LABELS;
};

// One item on one day, as the server returns it. "startDate" is the date of the stored item.
export type ScheduleOccurrence = ScheduleFields & { id: string; startDate: string; done: boolean };
