import React from "react";
import styles from "./DayEventPanel.module.css";
import DotLabel from "../../DotLabel/DotLabel";
import { getMeetingStatus } from "../../../utils/meeting";
import {
  meetingStatusLabel,
  meetingStatusType,
  eventTypeLabel,
} from "../../../constants/meeting";
import type { CalendarEvent } from "../../../types/typesMeeting";

type DayEventPanelProps = {
  date: Date; // Ngày đang chọn
  events: CalendarEvent[]; // Sự kiện của ngày đó
  lunarLabel?: string;
  onSelectEvent?: (event: CalendarEvent) => void; // Bấm vào item -> mở chi tiết
  showType?: boolean; // true (trang Lịch tổng): loại lịch (chữ đậm) ở trên, tên lịch ở dưới; false: tên lịch ở trên, trạng thái ở dưới
};

/** Panel bên phải lịch: danh sách sự kiện của ngày đang chọn */
const DayEventPanel: React.FC<DayEventPanelProps> = ({
  date,
  events,
  lunarLabel,
  onSelectEvent,
  showType = false,
}) => {
  return (
    <aside className={styles.panel}>
      <div className={styles.panel__head}>
        <span className={styles.panel__lunar}>{lunarLabel}</span>
        <span className={styles.panel__day}>{date.getDate()}</span>
      </div>

      <div className={styles.panel__list}>
        {events.length === 0 && (
          <p className={styles.panel__empty}>Không có lịch trong ngày</p>
        )}

        {events.map((ev) => {
          const status = getMeetingStatus(ev.start, ev.end);
          return (
            <div
              key={ev.id}
              className={`${styles.item} ${
                showType
                  ? styles[`item--${ev.type}`]
                  : styles[`item--${status}`]
              }`}
              role="button"
              tabIndex={0}
              onClick={() => onSelectEvent?.(ev)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectEvent?.(ev);
                }
              }}
            >
              {showType ? (
                <>
                  <span className={styles.item__title}>
                    {eventTypeLabel[ev.type]}
                  </span>
                  <span className={styles.item__name}>{ev.title}</span>
                </>
              ) : (
                <>
                  <span className={styles.item__title}>{ev.title}</span>
                  <DotLabel
                    size="sm"
                    text={meetingStatusLabel[status]}
                    status={meetingStatusType[status]}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};

export default DayEventPanel;
