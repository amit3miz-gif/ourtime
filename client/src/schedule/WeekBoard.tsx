import { addDays, DAY_NAMES, formatDay, today } from "./dates";
import ScheduleCard, { type CardActions } from "./ScheduleCard";
import type { ScheduleOccurrence } from "./types";

type Props = CardActions & {
  weekStart: string;
  items: ScheduleOccurrence[];
  onOpenDay: (date: string) => void;
};

export default function WeekBoard({ weekStart, items, onOpenDay, ...cardActions }: Props) {
  return (
    <div className="board">
      {DAY_NAMES.map((name, index) => {
        const date = addDays(weekStart, index);
        return (
          <section
            key={date}
            className={date === today() ? "day today" : "day"}
            onClick={() => onOpenDay(date)}
          >
            <h3>
              {/* A real button for the keyboard; its click reaches the <section>. */}
              <button type="button" className="link">
                {name} <span>{formatDay(date)}</span>
              </button>
            </h3>
            {/* The server already sorts each day by time. */}
            <ul className="cards">
              {items
                .filter((item) => item.date === date)
                .map((item) => (
                  <ScheduleCard key={item.id} item={item} {...cardActions} />
                ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
