import React, { useMemo } from "react";
import styles from "./MeetingDetailModal.module.css";
import Modal from "../../Modal/Modal";
import Button from "../../../components/Button/Button";
import DotLabel from "../../DotLabel/DotLabel";
import AttendeeTable from "../AttendeeTable/AttendeeTable";
import {
  eventKindText,
  meetingStatusLabel,
  meetingStatusType,
} from "../../../constants/meeting";
import { formatDateTime } from "../../../utils/date";
import { getMeetingStatus } from "../../../utils/meeting";
import type { Attendee, Meeting } from "../../../types/typesMeeting";
import { usePermission } from "../../../hooks/usePermission";

type MeetingDetailModalProps = {
  open: boolean;
  meeting: Meeting | null;
  attendees: Attendee[]; // Toàn bộ danh sách khách hàng (lọc theo meeting.attendeeIds)
  onClose: () => void;
  onEdit: (meeting: Meeting) => void;
};

/** Một dòng "Nhãn: giá trị" */
const InfoRow: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className={styles.info__row}>
    <span className={styles.info__label}>{label}:</span>
    <span className={styles.info__value}>{children}</span>
  </div>
);

/** Modal "Chi tiết lịch họp" (3 trạng thái: Đang diễn ra / Chưa diễn ra / Đã kết thúc) */
const MeetingDetailModal: React.FC<MeetingDetailModalProps> = ({
  open,
  meeting,
  attendees,
  onClose,
  onEdit,
}) => {
  const { hasPermission } = usePermission();
  // Người tham dự của cuộc họp kèm trạng thái xác nhận
  const list = useMemo(() => {
    if (!meeting) return [];
    return attendees
      .filter((a) => meeting.attendeeIds.includes(a.id))
      .map((a) => ({
        ...a,
        confirm: meeting.confirms?.[a.id] ?? ("pending" as const),
      }));
  }, [meeting, attendees]);

  if (!meeting) return null;

  const text = eventKindText[meeting.type];

  const status = getMeetingStatus(meeting.start, meeting.end);
  const canEdit = status !== "ongoing" && hasPermission("11.3");

  return (
    <Modal
      open={open}
      title={text.detailTitle}
      onClose={onClose}
      className={styles.detailModal}
      footer={
        <>
          <Button text="Đóng" primary={false} onClick={onClose} />
          {canEdit && (
            <Button text="Chỉnh sửa" onClick={() => onEdit(meeting)} />
          )}
        </>
      }
    >
      <div className={styles.info}>
        <div className={styles.info__col}>
          <InfoRow label={text.host}>{meeting.host}</InfoRow>
          <InfoRow label="Tiêu đề">{meeting.title}</InfoRow>
          <InfoRow label="Nội dung">{meeting.content}</InfoRow>
        </div>
        <div className={styles.info__col}>
          <InfoRow label="Địa điểm">{meeting.location}</InfoRow>
          <InfoRow label="Thời gian bắt đầu">
            {formatDateTime(meeting.start)}
          </InfoRow>
          <InfoRow label="Thời gian kết thúc">
            {meeting.end ? formatDateTime(meeting.end) : "—"}
          </InfoRow>
          <InfoRow label="Trạng thái">
            <DotLabel
              text={meetingStatusLabel[status]}
              status={meetingStatusType[status]}
            />
          </InfoRow>
        </div>
      </div>

      <div>
        <h3 className={styles.section}>Người tham dự</h3>
        <AttendeeTable
          mode="view"
          attendees={list}
          extraEmails={meeting.extraEmails}
        />
      </div>
    </Modal>
  );
};

export default MeetingDetailModal;
