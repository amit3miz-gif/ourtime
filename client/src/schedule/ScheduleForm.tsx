import { useState, type FormEvent } from "react";

import {
  ASSIGNEE_LABELS,
  REPEAT_LABELS,
  TYPE_LABELS,
  type ScheduleFields,
  type ScheduleOccurrence,
} from "./types";

type Props = {
  // The item being edited, or null when the form adds a new one.
  editing: ScheduleOccurrence | null;
  // The date a new item starts with.
  defaultDate: string;
  // Resolves to an error message, or null when there is nothing to show.
  onSave: (fields: ScheduleFields) => Promise<string | null>;
  onCancel: () => void;
};

function initialFields(editing: ScheduleOccurrence | null, defaultDate: string): ScheduleFields {
  if (!editing) return { title: "", date: defaultDate, type: "event", assignee: "both", repeat: "none" };
  const { title, startDate, time, type, assignee, repeat } = editing;
  // The first day of the series, not the clicked day, so that saving does not move the series.
  return { title, date: startDate, time, type, assignee, repeat };
}

function options(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

export default function ScheduleForm({ editing, defaultDate, onSave, onCancel }: Props) {
  const [fields, setFields] = useState(() => initialFields(editing, defaultDate));
  const [error, setError] = useState("");

  const change = (part: Partial<ScheduleFields>) => setFields((current) => ({ ...current, ...part }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setError((await onSave(fields)) ?? "");
  }

  return (
    <form className="schedule-form" onSubmit={submit}>
      {editing && editing.repeat !== "none" && (
        <p className="note">זה פריט חוזר: השינוי יחול על כל הסדרה, והתאריך הוא היום הראשון שלה.</p>
      )}
      <label>
        כותרת
        <input required value={fields.title} onChange={(e) => change({ title: e.target.value })} />
      </label>
      <div className="fields">
        <label>
          תאריך
          <input type="date" required value={fields.date} onChange={(e) => change({ date: e.target.value })} />
        </label>
        <label>
          שעה (לא חובה)
          <input
            type="time"
            value={fields.time ?? ""}
            onChange={(e) => change({ time: e.target.value || undefined })}
          />
        </label>
        <label>
          סוג
          <select
            value={fields.type}
            onChange={(e) => change({ type: e.target.value as ScheduleFields["type"] })}
          >
            {options(TYPE_LABELS)}
          </select>
        </label>
        <label>
          אחראי
          <select
            value={fields.assignee}
            onChange={(e) => change({ assignee: e.target.value as ScheduleFields["assignee"] })}
          >
            {options(ASSIGNEE_LABELS)}
          </select>
        </label>
        <label>
          חזרה
          <select
            value={fields.repeat}
            onChange={(e) => change({ repeat: e.target.value as ScheduleFields["repeat"] })}
          >
            {options(REPEAT_LABELS)}
          </select>
        </label>
      </div>
      <div className="actions">
        <button type="submit">{editing ? "שמירה" : "הוספה ללו״ז"}</button>
        <button type="button" className="secondary" onClick={onCancel}>
          ביטול
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
