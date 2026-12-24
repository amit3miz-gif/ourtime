import { ASSIGNEE_LABELS, REPEAT_LABELS, type ScheduleOccurrence } from "./types";

export type CardActions = {
  onToggleDone: (item: ScheduleOccurrence) => void;
  onEdit: (item: ScheduleOccurrence) => void;
  onDelete: (item: ScheduleOccurrence) => void;
};

type Props = CardActions & { item: ScheduleOccurrence };

export default function ScheduleCard({ item, onToggleDone, onEdit, onDelete }: Props) {
  return (
    <li className={`card ${item.assignee}${item.done ? " done" : ""}`}>
      {item.type === "task" ? (
        <label className="card-title">
          <input type="checkbox" checked={item.done} onChange={() => onToggleDone(item)} />
          <span>{item.title}</span>
        </label>
      ) : (
        <div className="card-title">{item.title}</div>
      )}
      <div className="card-details">
        {item.time && <time>{item.time}</time>}
        <span className="assignee">{ASSIGNEE_LABELS[item.assignee]}</span>
        {item.repeat !== "none" && <small>{REPEAT_LABELS[item.repeat]}</small>}
      </div>
      <div className="actions">
        <button
          type="button"
          className="secondary"
          aria-label={`עריכה: ${item.title}`}
          onClick={() => onEdit(item)}
        >
          עריכה
        </button>
        <button
          type="button"
          className="danger"
          aria-label={`מחיקה: ${item.title}`}
          onClick={() => onDelete(item)}
        >
          מחיקה
        </button>
      </div>
    </li>
  );
}
