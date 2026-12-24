import { useEffect, useState } from "react";

import { NO_SERVER } from "../messages";
import Modal from "../Modal";
import { addDays, formatFullDate, formatWeek, today, weekStartOf } from "./dates";
import ItemDetails from "./ItemDetails";
import ScheduleCard from "./ScheduleCard";
import ScheduleForm from "./ScheduleForm";
import type { ScheduleFields, ScheduleOccurrence } from "./types";
import WeekBoard from "./WeekBoard";

type Popup =
  | { kind: "item"; id: string; date: string }
  | { kind: "day"; date: string }
  | { kind: "form"; editing: ScheduleOccurrence | null; defaultDate: string };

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
  const [popup, setPopup] = useState<Popup | null>(null);
  // Changing this number loads the week again.
  const [reloadCount, setReloadCount] = useState(0);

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

  // Opens a popup, or closes the open one with null.
  function show(next: Popup | null) {
    setError("");
    setPopup(next);
  }

  const openItem = (item: ScheduleOccurrence) => show({ kind: "item", id: item.id, date: item.date });
  const openNewForm = (defaultDate: string) => show({ kind: "form", editing: null, defaultDate });

  async function save(editing: ScheduleOccurrence | null, fields: ScheduleFields): Promise<string | null> {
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
    show(null);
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
      show(null);
      setReloadCount((count) => count + 1);
    } catch {
      setError(NO_SERVER);
    }
  }

  const thisWeek = weekStartOf(today());
  // Taken from the loaded items, so a change of "done" shows in the open popup too.
  const openedItem =
    popup?.kind === "item" && items.find((item) => item.id === popup.id && item.date === popup.date);
  const dayItems = popup?.kind === "day" ? items.filter((item) => item.date === popup.date) : [];
  const errorMessage = error && <p className="error">{error}</p>;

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
        <button
          type="button"
          className="add"
          onClick={() => openNewForm(weekStart === thisWeek ? today() : weekStart)}
        >
          + הוספה
        </button>
      </div>
      {!popup && errorMessage}

      <WeekBoard
        weekStart={weekStart}
        items={items}
        onToggleDone={toggleDone}
        onOpenItem={openItem}
        onOpenDay={(date) => show({ kind: "day", date })}
      />

      {openedItem && (
        <Modal title={openedItem.title} onClose={() => show(null)}>
          {errorMessage}
          <ItemDetails
            item={openedItem}
            onToggleDone={() => toggleDone(openedItem)}
            onEdit={() => show({ kind: "form", editing: openedItem, defaultDate: openedItem.startDate })}
            onDelete={() => deleteItem(openedItem)}
          />
        </Modal>
      )}
      {popup?.kind === "day" && (
        <Modal title={formatFullDate(popup.date)} onClose={() => show(null)}>
          {errorMessage}
          {dayItems.length === 0 && <p className="note">אין פריטים ביום הזה.</p>}
          <ul className="cards">
            {dayItems.map((item) => (
              <ScheduleCard key={item.id} item={item} onToggleDone={toggleDone} onOpenItem={openItem} />
            ))}
          </ul>
          <button type="button" onClick={() => openNewForm(popup.date)}>
            + הוספה ליום הזה
          </button>
        </Modal>
      )}
      {popup?.kind === "form" && (
        <Modal title={popup.editing ? "עריכת פריט" : "פריט חדש"} onClose={() => show(null)}>
          <ScheduleForm
            editing={popup.editing}
            defaultDate={popup.defaultDate}
            onSave={(fields) => save(popup.editing, fields)}
            onCancel={() => show(null)}
          />
        </Modal>
      )}
    </>
  );
}
