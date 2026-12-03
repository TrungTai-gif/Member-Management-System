import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import styles from "./Calendar.module.css";
import Filter from "../../components/Filter/Filter";
import DotLabel from "../../features/DotLabel/DotLabel";
import CalendarGrid from "../../features/Calendar/CalendarGrid/CalendarGrid";
import DayEventPanel from "../../features/Calendar/DayEventPanel/DayEventPanel";
import MeetingDetailModal from "../../features/Calendar/MeetingDetailModal/MeetingDetailModal";
import {
  calendarRoutes,
  eventKindText,
  eventTypeLabel,
  eventTypeStatus,
  monthOptions,
} from "../../constants/meeting";
import { getAttendees, getMeetings } from "../../services/apiMeeting";
import { getErrorMessage } from "../../utils/errorMessage";
import { getYearOptions, isDayInRange } from "../../utils/date";
import { getLunarLabel } from "../../utils/lunarDate";
import { cacheMeeting, meetingToEvent } from "../../utils/meeting";
import type { Attendee, EventType, Meeting } from "../../types/typesMeeting";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";
import { toast } from "../../utils/toast";

type CalendarProps = {
  type?: EventType; // meeting: chỉ lịch họp, event: chỉ lịch sự kiện, bỏ trống: hiện cả hai
};

const ALL_TYPES: EventType[] = ["meeting", "event"];
const yearOptions = getYearOptions();

// Trang Lịch: lịch tháng + panel theo ngày + modal chi tiết (dùng chung cho 3 route).
const Calendar: React.FC<CalendarProps> = ({ type }) => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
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

  // Đổi tab: bỏ ngày / lịch đang chọn
  useEffect(() => {
    setSelectedDate(null);
    setDetailId(null);
  }, [type]);

  // Tải danh sách người tham dự một lần (dùng cho modal chi tiết)
  useEffect(() => {
    const controller = new AbortController();
    getAttendees(controller.signal)
      .then(setAttendees)
      .catch((err) => {
        if (err.name !== "AbortError")
          toast.error(
            getErrorMessage(
              err,
              "Không thể tải danh sách người tham dự. Vui lòng thử lại!",
            ),
          );
      });
    return () => controller.abort();
  }, []);

  // Tải lịch từ API mỗi khi đổi tab, tháng hoặc năm
  useEffect(() => {
    const controller = new AbortController();
    getMeetings(Number(month), Number(year), type, controller.signal)
      .then(setItems)
      .catch((err) => {
        if (err.name === "AbortError") return;
        setItems([]);
        toast.error(
          getErrorMessage(err, "Không thể tải danh sách lịch. Vui lòng thử lại!"),
        );
      });
    return () => controller.abort();
  }, [type, month, year]);

  // Đăng ký nút "Thêm" ở cột nút bên phải của layout, gỡ khi rời trang
  useEffect(() => {
    const actions: PageAction[] = hasPermission("11.4")
      ? (type ? [type] : ALL_TYPES).map((t) => ({
          type: "add" as const,
          text: eventKindText[t].add,
          onClick: () => navigate(calendarRoutes[t].create),
        }))
      : [];
    setActions(actions);
    return () => setActions([]);
  }, [type, navigate, setActions, hasPermission]);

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
            options={monthOptions}
            value={month}
            onChange={setMonth}
          />
          <Filter
            label="Năm"
            options={yearOptions}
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
            <div className={styles["calendar__hint-panel"]}>
              <p className={styles["calendar__hint-text"]}>
                Chạm vào một ngày trên lịch để xem chi tiết sự kiện
              </p>
            </div>
          )}
        </div>

        {/* Chú thích màu (chỉ hiện loại đang xem) */}
        <div className={styles["calendar__legend"]}>
          {visibleTypes.map((t) => (
            <DotLabel
              key={t}
              size="sm"
              text={eventTypeLabel[t]}
              status={eventTypeStatus[t]}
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
        onEdit={(m) => {
          cacheMeeting(m); // trang Edit đọc lại từ đây
          navigate(calendarRoutes[m.type].edit(m.id));
        }}
      />
    </div>
  );
};

export default Calendar;
