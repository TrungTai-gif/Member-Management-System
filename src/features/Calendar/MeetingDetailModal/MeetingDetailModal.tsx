import React, { useMemo } from "react";
import styles from "./MeetingDetailModal.module.css";
import Modal from "../../Modal/Modal";
import MobileFormHero from "../../../components/MobileForm/MobileFormHero";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import DotLabel from "../../DotLabel/DotLabel";
import AttendeeTable from "../AttendeeTable/AttendeeTable";
import MemberStatusTag from "../../MembershipFee/MemberStatusTag";
import {
  confirmLabel,
  confirmType,
  eventKindText,
  filterFields,
  meetingStatusLabel,
  meetingStatusType,
} from "../../../constants/meeting";
import { formatDateTime } from "../../../utils/date";
import { getMeetingStatus } from "../../../utils/meeting";
import { mapRecipientLabels } from "../../../utils/notificationRecipients";
import { useAttendeeFilterOptions } from "../../../hooks/useAttendeeFilterOptions";
import { useIsMobile } from "../../../hooks/useIsMobile";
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
  const isMobile = useIsMobile();
  const { hasPermission } = usePermission();
  const { options: filterOptions } = useAttendeeFilterOptions();
  // Người tham dự của cuộc họp kèm trạng thái xác nhận
  const list = useMemo(() => {
    if (!meeting) return [];
    return meeting.attendeeIds.map((id) => {
      const fromDirectory = attendees.find((x) => x.id === id);
      const fromDetail = meeting.participantDetails?.[id];
      const a: Attendee = {
        id,
        code: fromDirectory?.code || fromDetail?.code || id,
        name: fromDirectory?.name || fromDetail?.name || "",
        email: fromDirectory?.email || fromDetail?.email || "",
        memberType: fromDirectory?.memberType || fromDetail?.memberType || "",
        field: fromDirectory?.field || "",
        market: fromDirectory?.market || "",
        targetCustomer: fromDirectory?.targetCustomer || "",
        scale: fromDirectory?.scale || "",
        isDeleted: fromDetail?.isDeleted === true,
        isActive: fromDetail?.isActive !== false,
      };
      const row = {
        ...a,
        confirm: meeting.confirms?.[id] ?? ("pending" as const),
      };
      for (const { key } of filterFields) {
        // danh mục API chưa tải xong thì dùng danh mục mặc định
        const catalog = filterOptions[key].filter((o) => o.value !== "");
        row[key] = mapRecipientLabels(
          a[key],
          key,
          catalog.length > 0 ? catalog : undefined,
        );
      }
      return row;
    });
  }, [meeting, attendees, filterOptions]);

  if (!meeting) return null;

  const text = eventKindText[meeting.type];

  const status = getMeetingStatus(meeting.start, meeting.end);
  const canEdit = status !== "ongoing" && hasPermission("11.3");

  return (
    <Modal
      open={open}
      title={text.detailTitle}
      mobileSheet={isMobile}
      onClose={onClose}
      className={isMobile ? styles.mobileDetailModal : styles.detailModal}
      footer={
        <>
          <Button text="Đóng" primary={false} onClick={onClose} />
          {canEdit && (
            <Button text="Chỉnh sửa" onClick={() => onEdit(meeting)} />
          )}
        </>
      }
    >
      {isMobile ? (
        <div className={styles.mobileBody}>
          <MobileFormHero
            name={meeting.title}
            subtitle={[
              `${formatDateTime(meeting.start)}${meeting.end ? ` – ${formatDateTime(meeting.end)}` : ""}`,
              meeting.location,
            ]
              .filter(Boolean)
              .join(" · ")}
            status={{
              type:
                meetingStatusType[status] === "success"
                  ? "success"
                  : meetingStatusType[status] === "error"
                    ? "error"
                    : "warning",
              text: meetingStatusLabel[status],
            }}
          />

          <div className={styles.mobileCard}>
            <div className={styles.mobileKv}>
              <span className={styles.mobileK}>{text.host}</span>
              <span className={styles.mobileV}>{meeting.host || "-"}</span>
            </div>
            <div className={styles.mobileKv}>
              <span className={styles.mobileK}>Nội dung</span>
              <span className={styles.mobileV}>{meeting.content || "-"}</span>
            </div>
            <div className={styles.mobileKv}>
              <span className={styles.mobileK}>Địa điểm</span>
              <span className={styles.mobileV}>{meeting.location || "-"}</span>
            </div>
          </div>

          <h3 className={styles.mobileSectionTitle}>
            Người tham dự ({list.length})
          </h3>

          {list.length === 0 && !meeting.extraEmails?.length ? (
            <div className={styles.mobileEmpty}>Chưa có người tham dự.</div>
          ) : (
            <div className={styles.mobileCard}>
              {list.map((person) => (
                <div key={person.id} className={styles.mobileAttendeeRow}>
                  <div className={styles.mobileAttendeeInfo}>
                    <div className={styles.mobileAttendeeName}>
                      <span>{person.name || person.code}</span>
                      <MemberStatusTag
                        isDeleted={person.isDeleted === true}
                        isActive={person.isActive !== false}
                      />
                    </div>
                    <div className={styles.mobileAttendeeSub}>
                      {[person.code, person.memberType]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <Status
                    status={confirmType[person.confirm]}
                    text={confirmLabel[person.confirm]}
                  />
                </div>
              ))}

              {meeting.extraEmails?.map((email, idx) => (
                <div
                  key={`${email}-${idx}`}
                  className={styles.mobileAttendeeRow}
                >
                  <div className={styles.mobileAttendeeInfo}>
                    <div className={styles.mobileAttendeeName}>
                      Email ngoài hệ thống
                    </div>
                    <div className={styles.mobileAttendeeSub}>{email}</div>
                  </div>
                  <span className={styles.mobileGuestChip}>Khách mời</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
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
        </>
      )}
    </Modal>
  );
};

export default MeetingDetailModal;
