import React, { useMemo } from "react";
import styles from "./CalendarGrid.module.css";
import DayCell from "./DayCell";
import { weekdays, weekdaysShort } from "../../../constants/meeting";
import { getMonthMatrix, isSameDay, toDateKey } from "../../../utils/date";
import type { CalendarEvent } from "../../../types/typesMeeting";

type CalendarGridProps = {
  month: number; // 1-12
  year: number;
  events: CalendarEvent[];
  selectedDate?: Date | null;
  onSelect: (date: Date) => void;
  getLunarLabel?: (date: Date) => string; // Tuỳ chọn: số nhỏ (âm lịch) góc trái ô
  darkText?: boolean; // true: chữ sau dấu chấm màu đen
};

/** Lưới lịch tháng: tiêu đề thứ + 6 tuần x 7 ngày */
const CalendarGrid: React.FC<CalendarGridProps> = ({
  month,
  year,
  events,
  selectedDate,
  onSelect,
  getLunarLabel,
  darkText,
}) => {
  const weeks = useMemo(() => getMonthMatrix(month, year), [month, year]);

  // Trải sự kiện qua từng ngày
  const eventsByDay = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach((ev) => {
      const s = new Date(ev.start);
      const e = ev.end ? new Date(ev.end) : s;
      const cur = new Date(s.getFullYear(), s.getMonth(), s.getDate());
      const last = new Date(e.getFullYear(), e.getMonth(), e.getDate());
      if (last < cur) last.setTime(cur.getTime());
      while (cur <= last) {
        const key = toDateKey(cur);
        (map[key] = map[key] || []).push(ev);
        cur.setDate(cur.getDate() + 1);
      }
    });
    return map;
  }, [events]);

  const today = new Date();

  return (
    <div className={styles.grid}>
      <div className={styles.grid__head}>
        {weekdays.map((w, index) => (
          <div key={w} className={styles.grid__weekday}>
            <span className={styles.weekday__full}>{w}</span>
            <span className={styles.weekday__short}>
              {weekdaysShort[index]}
            </span>
          </div>
        ))}
      </div>

      <div className={styles.grid__body}>
        {weeks.flat().map((date) => (
          <DayCell
            key={date.toISOString()}
            date={date}
            inMonth={date.getMonth() === month - 1}
            isToday={isSameDay(date, today)}
            isSelected={!!selectedDate && isSameDay(date, selectedDate)}
            events={eventsByDay[toDateKey(date)] ?? []}
            lunarLabel={getLunarLabel?.(date)}
            darkText={darkText}
            onClick={onSelect}
          />
        ))}
      </div>
    </div>
  );
};

export default CalendarGrid;
