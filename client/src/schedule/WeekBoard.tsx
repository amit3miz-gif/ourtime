import { addDays, DAY_NAMES, formatDay, today } from "./dates";
import ScheduleCard, { type CardActions } from "./ScheduleCard";
import type { ScheduleOccurrence } from "./types";

type Props = CardActions & { weekStart: string; items: ScheduleOccurrence[] };

export default function WeekBoard({ weekStart, items, ...actions }: Props) {
  return (
    <div className="board">
      {DAY_NAMES.map((name, index) => {
        const date = addDays(weekStart, index);
        return (
          <section key={date} className={date === today() ? "day today" : "day"}>
            <h3>
              {name} <span>{formatDay(date)}</span>
            </h3>
            {/* The server already sorts each day by time. */}
            <ul>
              {items
                .filter((item) => item.date === date)
                .map((item) => (
                  <ScheduleCard key={item.id} item={item} {...actions} />
                ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
