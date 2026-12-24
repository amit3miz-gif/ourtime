import { formatFullDate } from "./dates";
import { ASSIGNEE_LABELS, REPEAT_LABELS, TYPE_LABELS, type ScheduleOccurrence } from "./types";

type Props = {
  item: ScheduleOccurrence;
  onToggleDone: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ItemDetails({ item, onToggleDone, onEdit, onDelete }: Props) {
  return (
    <>
      <dl className="details">
        <dt>תאריך</dt>
        <dd>{formatFullDate(item.date)}</dd>
        <dt>שעה</dt>
        <dd>{item.time ?? "ללא שעה"}</dd>
        <dt>סוג</dt>
        <dd>{TYPE_LABELS[item.type]}</dd>
        <dt>אחראי</dt>
        <dd>
          <span className={`assignee ${item.assignee}`}>{ASSIGNEE_LABELS[item.assignee]}</span>
        </dd>
        <dt>חזרה</dt>
        <dd>
          {REPEAT_LABELS[item.repeat]}
          {item.repeat !== "none" && `, החל מ${formatFullDate(item.startDate)}`}
        </dd>
        {item.type === "task" && (
          <>
            <dt>בוצע</dt>
            <dd>
              <label>
                <input type="checkbox" checked={item.done} onChange={onToggleDone} /> {item.done ? "כן" : "עוד לא"}
              </label>
            </dd>
          </>
        )}
      </dl>
      <div className="actions">
        <button type="button" onClick={onEdit}>
          עריכה
        </button>
        <button type="button" className="danger" onClick={onDelete}>
          מחיקה
        </button>
      </div>
    </>
  );
}
