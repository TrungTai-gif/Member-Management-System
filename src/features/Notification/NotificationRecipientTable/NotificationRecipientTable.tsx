import React, { useMemo } from "react";
import styles from "./NotificationRecipientTable.module.css";
import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Status from "../../../components/Status/Status";
import MemberStatusTag from "../../MembershipFee/MemberStatusTag";
import { confirmLabel, confirmType } from "../../../constants/meeting";
import type { AttendeeConfirm } from "../../../types/typesMeeting";

export type NotificationRecipientRow = {
  id: string;
  code: string;
  name: string;
  email: string;
  memberType: string;
  confirm?: AttendeeConfirm;
  isDeleted?: boolean;
  isActive?: boolean;
  emailStatus?: string | null;
  emailErrorMessage?: string | null;
};

type NotificationRecipientTableProps = {
  recipients: NotificationRecipientRow[]; // Người nhận kèm confirm và trạng thái xóa/gửi email
  extraEmails: string[]; // Email ngoài danh sách (hàng "Khác")
};

/** Bảng người nhận ở trang Chi tiết thông báo: STT, Mã, Tên, Email, Loại thành viên, Xác nhận tham gia */
const NotificationRecipientTable: React.FC<NotificationRecipientTableProps> = ({
  recipients,
  extraEmails,
}) => {
  const columns = useMemo<TableColumn<NotificationRecipientRow>[]>(
    () => [
      {
        key: "index",
        title: "STT",
        width: "5%",
        render: (_v, _r, index) => index + 1,
      },
      { key: "code", title: "Mã Khách hàng", width: "12%", dataIndex: "code" },
      {
        key: "name",
        title: "Tên Khách hàng",
        width: "22%",
        render: (_v, record) => {
          const name = record.name?.trim() || "--";
          return (
            <span className={styles.nameCellWrap}>
              <span className={styles.nameText} title={name}>
                {name}
              </span>
              <MemberStatusTag
                isDeleted={record.isDeleted === true}
                isActive={record.isActive !== false}
              />
            </span>
          );
        },
      },
      {
        key: "email",
        title: "Email",
        width: "26%",
        render: (_v, record) => {
          const email = record.email?.trim() || "--";
          const isSkippedDuplicate = record.emailStatus === "SkippedDuplicate";
          const duplicateNote =
            record.emailErrorMessage?.trim() ||
            "Bỏ qua gửi email do trùng địa chỉ.";
          return (
            <div className={styles.emailCell}>
              <span className={styles.emailText} title={email}>
                {email}
              </span>
              {isSkippedDuplicate && (
                <span className={styles.skippedNote} title={duplicateNote}>
                  {duplicateNote}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "memberType",
        title: "Loại thành viên",
        width: "20%",
        dataIndex: "memberType",
      },
      {
        key: "confirm",
        title: "Xác nhận tham gia",
        width: "15%",
        render: (_v, record) => {
          const confirm = record.confirm ?? "pending";
          return (
            <Status
              text={confirmLabel[confirm]}
              status={confirmType[confirm]}
            />
          );
        },
      },
    ],
    [],
  );

  return (
    <div className={styles.wrap}>
      {/* Bề rộng cột khai báo qua prop width để hàng "Khác" bên dưới thẳng cột Email */}
      <Table<NotificationRecipientRow>
        columns={columns}
        data={recipients}
        rowKey="id"
        className={styles.table}
      />

      {extraEmails.length > 0 && (
        <div className={styles.extra}>
          <span className={styles.extraTitle}>Khác</span>
          <div className={styles.extraEmails}>
            {extraEmails.map((email) => (
              <div key={email}>{email}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationRecipientTable;
