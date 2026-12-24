import { ASSIGNEE_LABELS, type ScheduleOccurrence } from "./types";

export type CardActions = {
  onToggleDone: (item: ScheduleOccurrence) => void;
  onOpenItem: (item: ScheduleOccurrence) => void;
};

type Props = CardActions & { item: ScheduleOccurrence };

export default function ScheduleCard({ item, onToggleDone, onOpenItem }: Props) {
  return (
    <li
      className={`card ${item.assignee}${item.done ? " done" : ""}`}
      onClick={(e) => {
        // The card is inside a day, which opens its own popup on click.
        e.stopPropagation();
        onOpenItem(item);
      }}
    >
      <div className="card-title">
        {item.type === "task" && (
          <input
            type="checkbox"
            aria-label={`בוצע: ${item.title}`}
            checked={item.done}
            onClick={(e) => e.stopPropagation()}
            onChange={() => onToggleDone(item)}
          />
        )}
        {/* A real button for the keyboard; its click reaches the <li>. */}
        <button type="button" className="link">
          {item.title}
        </button>
      </div>
      <div className="card-details">
        {item.time && <time>{item.time}</time>}
        <span className="assignee">{ASSIGNEE_LABELS[item.assignee]}</span>
      </div>
    </li>
  );
}
