import { useEffect, useState } from "react";

import { NO_SERVER } from "../messages";
import { addDays, formatWeek, today, weekStartOf } from "./dates";
import ScheduleForm from "./ScheduleForm";
import type { ScheduleFields, ScheduleOccurrence } from "./types";
import WeekBoard from "./WeekBoard";

const ITEM_GONE = "הפריט כבר לא קיים. אפשר לרענן את הדף.";

function sendJson(url: string, method: string, body: unknown) {
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export default function SchedulePage() {
  const [weekStart, setWeekStart] = useState(() => weekStartOf(today()));
  const [items, setItems] = useState<ScheduleOccurrence[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<ScheduleOccurrence | null>(null);
  // Changing these numbers reloads the week, or starts the form over.
  const [reloadCount, setReloadCount] = useState(0);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    // Ignores a slow answer for a week that is no longer shown.
    let current = true;
    fetch(`/api/schedule?weekStart=${weekStart}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
      .then((loaded: ScheduleOccurrence[]) => {
        if (current) setItems(loaded);
      })
      .catch(() => {
        if (current) setError(NO_SERVER);
      });
    return () => {
      current = false;
    };
  }, [weekStart, reloadCount]);

  function showWeek(start: string) {
    setError("");
    setWeekStart(start);
  }

  function openForm(item: ScheduleOccurrence | null) {
    setEditing(item);
    setFormKey((key) => key + 1);
  }

  async function save(fields: ScheduleFields): Promise<string | null> {
    if (editing && editing.repeat !== "none") {
      if (!window.confirm("זה פריט חוזר. השינוי יחול על כל הסדרה. לשמור?")) return null;
    }
    try {
      const res = editing
        ? await sendJson(`/api/schedule/${editing.id}`, "PUT", fields)
        : await sendJson("/api/schedule", "POST", fields);
      if (res.status === 404) return ITEM_GONE;
      if (res.status === 400) return "צריך כותרת ותאריך תקין.";
      if (!res.ok) return "השמירה נכשלה. כדאי לנסות שוב.";
    } catch {
      return NO_SERVER;
    }
    openForm(null);
    setError("");
    // A change to a series affects several days, so the week is loaded again.
    setReloadCount((count) => count + 1);
    // Moves to the week of the saved item if it does not appear in this one.
    const isLater = fields.date > addDays(weekStart, 6);
    const isEarlier = fields.repeat === "none" && fields.date < weekStart;
    if (isLater || isEarlier) setWeekStart(weekStartOf(fields.date));
    return null;
  }

  async function toggleDone(item: ScheduleOccurrence) {
    setError("");
    try {
      const res = await sendJson(`/api/schedule/${item.id}/done`, "PUT", { date: item.date, done: !item.done });
      if (!res.ok) {
        setError(res.status === 404 ? ITEM_GONE : "הסימון נכשל. כדאי לנסות שוב.");
        return;
      }
      const updated: ScheduleOccurrence = await res.json();
      setItems((current) =>
        current.map((other) => (other.id === updated.id && other.date === updated.date ? updated : other)),
      );
    } catch {
      setError(NO_SERVER);
    }
  }

  async function deleteItem(item: ScheduleOccurrence) {
    const question =
      item.repeat === "none"
        ? `למחוק את "${item.title}"?`
        : `זה פריט חוזר. כל הסדרה תימחק, כולל ימים שעברו. למחוק את "${item.title}"?`;
    if (!window.confirm(question)) return;
    setError("");
    try {
      const res = await fetch(`/api/schedule/${item.id}`, { method: "DELETE" });
      // 404 means it is already gone, so the board should be loaded again too.
      if (!res.ok && res.status !== 404) {
        setError("המחיקה נכשלה. כדאי לנסות שוב.");
        return;
      }
      if (editing?.id === item.id) openForm(null);
      setReloadCount((count) => count + 1);
    } catch {
      setError(NO_SERVER);
    }
  }

  const thisWeek = weekStartOf(today());

  return (
    <>
      <div className="week-nav">
        {/* In RTL the first button is on the right, so "previous" points right. */}
        <button
          type="button"
          className="secondary"
          aria-label="השבוע הקודם"
          onClick={() => showWeek(addDays(weekStart, -7))}
        >
          →
        </button>
        <h2>{formatWeek(weekStart)}</h2>
        <button
          type="button"
          className="secondary"
          aria-label="השבוע הבא"
          onClick={() => showWeek(addDays(weekStart, 7))}
        >
          ←
        </button>
        {weekStart !== thisWeek && (
          <button type="button" className="secondary" onClick={() => showWeek(thisWeek)}>
            השבוע
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}

      <WeekBoard
        weekStart={weekStart}
        items={items}
        onToggleDone={toggleDone}
        onEdit={openForm}
        onDelete={deleteItem}
      />

      <ScheduleForm key={formKey} editing={editing} onSave={save} onCancel={() => openForm(null)} />
    </>
  );
}
