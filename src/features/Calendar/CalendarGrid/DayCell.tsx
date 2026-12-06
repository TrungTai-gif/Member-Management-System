import React from "react";
import styles from "./DayCell.module.css";
import DotLabel from "../../DotLabel/DotLabel";
import { eventTypeStatus } from "../../../constants/meeting";
import type { CalendarEvent } from "../../../types/typesMeeting";

type DayCellProps = {
  date: Date;
  inMonth: boolean; // Ngày thuộc tháng đang xem
  isToday: boolean;
  isSelected: boolean;
  events: CalendarEvent[];
  lunarLabel?: string; // Số nhỏ góc trái (âm lịch), không bắt buộc
  darkText?: boolean; // true: chữ sau dấu chấm màu đen (trang Lịch tổng)
  onClick: (date: Date) => void;
};

// Số dòng tối đa hiện trong ô, khớp với nth-child trong DayCell.module.css
const MAX_VISIBLE_EVENTS = 2;

/** Một ô ngày trong lưới lịch */
const DayCell: React.FC<DayCellProps> = ({
  date,
  inMonth,
  isToday,
  isSelected,
  events,
  lunarLabel,
  darkText = false,
  onClick,
}) => {
  const classes = [
    styles.cell,
    !inMonth && styles["cell--out"],
    isToday && styles["cell--today"],
    isSelected && styles["cell--selected"],
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      role="button"
      tabIndex={0}
      onClick={() => onClick(date)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick(date);
        }
      }}
    >
      <div className={styles.cell__head}>
        <span className={styles.cell__lunar}>{lunarLabel}</span>
        <span className={styles.cell__day}>{date.getDate()}</span>
      </div>

      <div className={styles.cell__events}>
        {events.map((ev) => (
          <DotLabel
            key={ev.id}
            size="sm"
            text={ev.title}
            status={eventTypeStatus[ev.type]}
            className={darkText ? styles["cell__label--dark"] : ""}
          />
        ))}
      </div>

      {events.length > MAX_VISIBLE_EVENTS && (
        <span className={styles.cell__more} aria-hidden="true">
          ...
        </span>
      )}
    </div>
  );
};

export default DayCell;
