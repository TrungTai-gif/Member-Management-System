import React, { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import styles from "./CalendarForm.module.css";
import Button from "../../components/Button/Button";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import LoadingState from "../../components/LoadingState/LoadingState";
import MeetingForm from "../../features/Calendar/MeetingForm/MeetingForm";
import { calendarRoutes, eventKindText } from "../../constants/meeting";
import { useSafeBack } from "../../hooks/useSafeBack";
import {
  cancelMeeting,
  getMeetingDetail,
  updateMeeting,
} from "../../services/apiMeeting";
import { getErrorMessage } from "../../utils/errorMessage";
import {
  cacheMeeting,
  formFromMeeting,
  getMeetingStatus,
  meetingFromForm,
} from "../../utils/meeting";
import { toast } from "../../utils/toast";
import type { Meeting, MeetingFormValues } from "../../types/typesMeeting";

/** Trang Chỉnh sửa lịch họp / lịch sự kiện (loại lấy theo dữ liệu của lịch) */
const CalendarEdit: React.FC = () => {
  const goBack = useSafeBack(calendarRoutes.meeting.list);
  const { id = "" } = useParams();

  const [item, setItem] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Tải lịch trực tiếp từ API chi tiết (danh sách người tham dự do MeetingForm tự tải qua hook)
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getMeetingDetail(id, controller.signal)
      .then((found) => {
        if (!controller.signal.aborted) setItem(found);
      })
      .catch((err) => {
        if (err.name === "AbortError" || controller.signal.aborted) return;
        setItem(null);
        toast.error(
          getErrorMessage(err, "Không thể tải thông tin lịch. Vui lòng thử lại!"),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles["page__card"]}>
          <LoadingState text="Đang tải thông tin lịch..." />
        </div>
      </div>
    );
  }
  if (!item) {
    return (
      <div className={styles.page}>
        <section className="content not-found-card">
          <h1 className="h1">Không tìm thấy lịch</h1>
          <p className="not-found-message">
            Lịch này không tồn tại hoặc đã bị xóa.
          </p>
          <div className="not-found-actions">
            <Button
              text="Quay lại"
              primary={false}
              onClick={() => goBack(calendarRoutes.meeting.list)}
            />
          </div>
        </section>
      </div>
    );
  }

  const listRoute = calendarRoutes[item.type].list;

  if (getMeetingStatus(item.start, item.end) !== "upcoming") {
    return <Navigate to={listRoute} replace />;
  }

  const handleSubmit = async (values: MeetingFormValues) => {
    try {
      await updateMeeting(id, values, item);
      cacheMeeting(meetingFromForm(values, id, item.type, item));
    } catch {
      return; // apiMeeting đã hiện toast lỗi
    }
    goBack(listRoute);
  };

  // Hủy lịch: xác nhận rồi xóa
  const handleCancelMeeting = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await cancelMeeting(id, item.title);
    } catch {
      setConfirmOpen(false); // apiMeeting đã hiện toast lỗi
      return;
    } finally {
      setDeleting(false);
    }
    setConfirmOpen(false);
    goBack(listRoute);
  };

  return (
    <div className={styles.page}>
      <div className={styles["page__card"]}>
        <MeetingForm
          mode="edit"
          kind={item.type}
          initialValues={formFromMeeting(item)}
          onSubmit={handleSubmit}
          onCancel={() => goBack(listRoute)}
          onCancelMeeting={() => setConfirmOpen(true)}
        />
      </div>

      <ConfirmModal
        open={confirmOpen}
        loading={deleting}
        type="danger"
        message={eventKindText[item.type].cancelConfirm}
        onConfirm={handleCancelMeeting}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default CalendarEdit;
