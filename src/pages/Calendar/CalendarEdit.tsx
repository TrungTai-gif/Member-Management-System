import React, { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import styles from "./CalendarForm.module.css";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import MeetingForm from "../../features/Calendar/MeetingForm/MeetingForm";
import { CALENDAR_ROUTES, EVENT_KIND_TEXT } from "../../data/constantsMeeting";
import {
  cancelMeeting,
  getAttendees,
  getMeetingById,
  updateMeeting,
} from "../../services/meetingService";
import { formFromMeeting, getMeetingStatus } from "../../utils/meeting";
import type {
  Attendee,
  Meeting,
  MeetingFormValues,
} from "../../types/typesMeeting";

/** Trang Chỉnh sửa lịch họp / lịch sự kiện (loại lấy theo dữ liệu của lịch) */
const CalendarEdit: React.FC = () => {
  const navigate = useNavigate();
  const { id = "" } = useParams();

  const [item, setItem] = useState<Meeting | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Tải lịch + danh sách khách hàng
  useEffect(() => {
    Promise.all([getMeetingById(id), getAttendees()]).then(([m, a]) => {
      setItem(m);
      setAttendees(a);
      setLoading(false);
    });
  }, [id]);

  if (loading) return null;
  if (!item) return <p>Không tìm thấy lịch</p>;

  const listRoute = CALENDAR_ROUTES[item.type].list;

  if (getMeetingStatus(item.start, item.end) === "ongoing") {
    return <Navigate to={listRoute} replace />;
  }

  const handleSubmit = async (values: MeetingFormValues) => {
    await updateMeeting(id, values);
    navigate(listRoute);
  };

  // Hủy lịch: xác nhận rồi xóa
  const handleCancelMeeting = async () => {
    await cancelMeeting(id);
    setConfirmOpen(false);
    navigate(listRoute);
  };

  return (
    <div className={styles.page}>
      <div className={styles["page__card"]}>
        <MeetingForm
          mode="edit"
          kind={item.type}
          attendees={attendees}
          initialValues={formFromMeeting(item)}
          onSubmit={handleSubmit}
          onCancel={() => navigate(listRoute)}
          onCancelMeeting={() => setConfirmOpen(true)}
        />
      </div>

      <ConfirmModal
        open={confirmOpen}
        type="danger"
        message={EVENT_KIND_TEXT[item.type].cancelConfirm}
        onConfirm={handleCancelMeeting}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default CalendarEdit;
