import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import styles from "./Calendar.module.css";
import Filter from "../../components/Filter/Filter";
import DotLabel from "../../features/DotLabel/DotLabel";
import CalendarGrid from "../../features/Calendar/CalendarGrid/CalendarGrid";
import DayEventPanel from "../../features/Calendar/DayEventPanel/DayEventPanel";
import MeetingDetailModal from "../../features/Calendar/MeetingDetailModal/MeetingDetailModal";
import {
  CALENDAR_ROUTES,
  EVENT_KIND_TEXT,
  EVENT_TYPE_LABEL,
  EVENT_TYPE_STATUS,
  MONTH_OPTIONS,
} from "../../data/constantsMeeting";
import { getAttendees, getMeetings } from "../../services/meetingService";
import { getYearOptions, isDayInRange } from "../../utils/date";
import { getLunarLabel } from "../../utils/lunarDate";
import { meetingToEvent } from "../../utils/meeting";
import type { Attendee, EventType, Meeting } from "../../types/typesMeeting";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";

type CalendarProps = {
  type?: EventType; // meeting: chỉ lịch họp, event: chỉ lịch sự kiện, bỏ trống: hiện cả hai
};

const ALL_TYPES: EventType[] = ["meeting", "event"];
// Filter nhận mảng chuỗi: tháng "01".."12", năm "2021"...
const MONTH_FILTERS = MONTH_OPTIONS.map((o) => o.label);
const YEAR_FILTERS = getYearOptions().map((o) => o.label);

/** Trang Lịch: lịch tháng + panel theo ngày + modal chi tiết (dùng chung cho 3 route) */
const Calendar: React.FC<CalendarProps> = ({ type }) => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const today = new Date();

  const [month, setMonth] = useState(
    String(today.getMonth() + 1).padStart(2, "0"),
  );
  const [year, setYear] = useState(String(today.getFullYear()));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const [items, setItems] = useState<Meeting[]>([]);
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  const visibleTypes = type ? [type] : ALL_TYPES;

  // Tải dữ liệu (mock) khi vào trang hoặc khi đổi tab
  useEffect(() => {
    setSelectedDate(null);
    setDetailId(null);
    Promise.all([getMeetings(type), getAttendees()]).then(([list, a]) => {
      setItems(list);
      setAttendees(a);
    });
  }, [type]);

  // Đăng ký nút "Thêm" ở cột nút bên phải của layout, gỡ khi rời trang
  useEffect(() => {
    const types = type ? [type] : ALL_TYPES;
    setActions(
      types.map((t) => ({
        type: "add" as const,
        text: EVENT_KIND_TEXT[t].add,
        onClick: () => navigate(CALENDAR_ROUTES[t].create),
      })),
    );
    return () => setActions([]);
  }, [type, navigate, setActions]);

  const calendarEvents = useMemo(() => items.map(meetingToEvent), [items]);

  // Sự kiện của ngày đang chọn
  const dayEvents = useMemo(
    () =>
      selectedDate
        ? calendarEvents.filter((e) =>
            isDayInRange(selectedDate, e.start, e.end),
          )
        : [],
    [calendarEvents, selectedDate],
  );

  const detail = items.find((m) => m.id === detailId) ?? null;

  return (
    <div className={styles.calendar}>
      <div>
        <div className={styles["calendar__filters"]}>
          <Filter
            label="Tháng"
            filters={MONTH_FILTERS}
            value={month}
            onChange={setMonth}
          />
          <Filter
            label="Năm"
            filters={YEAR_FILTERS}
            value={year}
            onChange={setYear}
          />
        </div>

        <div className={styles["calendar__body"]}>
          <CalendarGrid
            month={Number(month)}
            year={Number(year)}
            events={calendarEvents}
            selectedDate={selectedDate}
            onSelect={setSelectedDate}
            getLunarLabel={getLunarLabel}
            darkText
          />

          {selectedDate ? (
            <DayEventPanel
              date={selectedDate}
              events={dayEvents}
              onSelectEvent={(ev) => setDetailId(ev.id)}
              lunarLabel={getLunarLabel(selectedDate)}
              showType={!type}
            />
          ) : (
            <div aria-hidden="true" />
          )}
        </div>

        {/* Chú thích màu (chỉ hiện loại đang xem) */}
        <div className={styles["calendar__legend"]}>
          {visibleTypes.map((t) => (
            <DotLabel
              key={t}
              size="sm"
              text={EVENT_TYPE_LABEL[t]}
              status={EVENT_TYPE_STATUS[t]}
              className={styles["calendar__legend-label--dark"]}
            />
          ))}
        </div>
      </div>

      <MeetingDetailModal
        open={!!detail}
        meeting={detail}
        attendees={attendees}
        onClose={() => setDetailId(null)}
        onEdit={(m) => navigate(CALENDAR_ROUTES[m.type].edit(m.id))}
      />
    </div>
  );
};

export default Calendar;
