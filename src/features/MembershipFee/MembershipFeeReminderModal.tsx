import React, { useCallback, useEffect, useState } from "react";
import Button from "../../components/Button/Button";
import LoadingState from "../../components/LoadingState/LoadingState";
import Status from "../../components/Status/Status";
import {
  getDueMembers,
  getFeeReminderLogs,
  sendFeeReminders,
} from "../../services/apiPayment";
import type {
  DueMemberFeeSummary,
  MembershipFeeReminderLog,
} from "../../services/generated";
import { formatMembershipFeeAmount } from "../../utils/membershipFee";
import { toast } from "../../utils/toast";
import MembershipFeeDialog from "./MembershipFeeDialog";

type Props = {
  open: boolean;
  onClose: () => void;
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
};

const MembershipFeeReminderModal: React.FC<Props> = ({ open, onClose }) => {
  const [tab, setTab] = useState<"due" | "logs">("due");
  const [dueMembers, setDueMembers] = useState<DueMemberFeeSummary[]>([]);
  const [logs, setLogs] = useState<MembershipFeeReminderLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dueList, logList] = await Promise.all([
        getDueMembers(),
        getFeeReminderLogs(1, 50),
      ]);
      setDueMembers(dueList);
      setLogs(logList);
    } catch {
      toast.error("Không thể tải dữ liệu nhắc hội phí.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadData();
    }
  }, [open, loadData]);

  const handleSendNow = async () => {
    if (sending) return;
    setSending(true);
    try {
      const res = await sendFeeReminders(false);
      toast.success(
        `Đã gửi ${res.sentCount ?? 0} email, bỏ qua trùng ${res.skippedDuplicateCount ?? 0}, lỗi ${res.failedCount ?? 0}.`,
      );
      await loadData();
      setTab("logs");
    } catch {
      toast.error("Gửi nhắc hội phí thất bại.");
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  return (
    <MembershipFeeDialog
      open={open}
      title="Nhắc đóng hội phí tự động"
      variant="detail"
      onClose={onClose}
      footer={
        <>
          <Button text="Đóng" primary={false} onClick={onClose} />
          <Button
            text="Gửi nhắc hội phí ngay"
            primary
            loading={sending}
            disabled={loading || dueMembers.length === 0}
            onClick={handleSendNow}
          />
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <Button
            text={`Hội viên tới hạn (${dueMembers.length})`}
            primary={tab === "due"}
            onClick={() => setTab("due")}
          />
          <Button
            text={`Lịch sử gửi (${logs.length})`}
            primary={tab === "logs"}
            onClick={() => setTab("logs")}
          />
        </div>

        {loading ? (
          <LoadingState variant="inline" text="Đang tải dữ liệu..." />
        ) : tab === "due" ? (
          dueMembers.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 13 }}>
              Không có hội viên nào đang tới hạn đóng hội phí.
            </p>
          ) : (
            <div style={{ overflowX: "auto", maxHeight: 320, border: "1px solid #e2e8f0", borderRadius: 8 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px" }}>Mã</th>
                    <th style={{ padding: "8px 10px" }}>Hội viên</th>
                    <th style={{ padding: "8px 10px" }}>Email</th>
                    <th style={{ padding: "8px 10px" }}>Năm thiếu</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Còn thiếu</th>
                  </tr>
                </thead>
                <tbody>
                  {dueMembers.map((m) => (
                    <tr key={m.loginCode} style={{ borderTop: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px 10px" }}>{m.loginCode}</td>
                      <td style={{ padding: "8px 10px" }}>
                        {m.organisationName || m.fullName}
                      </td>
                      <td style={{ padding: "8px 10px" }}>{m.email || "—"}</td>
                      <td style={{ padding: "8px 10px" }}>
                        {m.unpaidYears?.map((y: { year?: number }) => y.year).join(", ") || "—"}
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 600 }}>
                        {formatMembershipFeeAmount(Number(m.totalRemaining ?? 0))}đ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : logs.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>
            Chưa có lịch sử gửi nhắc hội phí.
          </p>
        ) : (
          <div style={{ overflowX: "auto", maxHeight: 320, border: "1px solid #e2e8f0", borderRadius: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                  <th style={{ padding: "8px 10px" }}>Mã</th>
                  <th style={{ padding: "8px 10px" }}>Email</th>
                  <th style={{ padding: "8px 10px" }}>Số tiền</th>
                  <th style={{ padding: "8px 10px" }}>Trạng thái</th>
                  <th style={{ padding: "8px 10px" }}>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderTop: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "8px 10px" }}>{log.loginCode}</td>
                    <td style={{ padding: "8px 10px" }}>{log.email}</td>
                    <td style={{ padding: "8px 10px" }}>
                      {formatMembershipFeeAmount(Number(log.amountDue ?? 0))}đ
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <Status
                        text={
                          log.status === "Sent"
                            ? "Đã gửi"
                            : log.status === "Failed"
                              ? "Thất bại"
                              : "Chờ gửi"
                        }
                        status={
                          log.status === "Sent"
                            ? "success"
                            : log.status === "Failed"
                              ? "error"
                              : "warning"
                        }
                      />
                    </td>
                    <td style={{ padding: "8px 10px" }} title={log.errorMessage || undefined}>
                      {formatDateTime(log.sentAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </MembershipFeeDialog>
  );
};

export default MembershipFeeReminderModal;
