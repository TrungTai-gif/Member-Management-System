import React, { useCallback, useEffect, useState } from "react";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Pagination from "../../components/Pagination/Pagination";
import Status from "../../components/Status/Status";
import { getPaymentHistory, updatePayment } from "../../services/apiPayment";
import type { PaymentHistoryItem } from "../../services/generated";
import { formatMembershipFeeAmount } from "../../utils/membershipFee";
import { toast } from "../../utils/toast";
import MemberStatusTag from "./MemberStatusTag";
import MembershipFeeDialog from "./MembershipFeeDialog";

type Props = {
  open: boolean;
  onClose: () => void;
  onUpdated?: () => void;
};

const HISTORY_PAGE_SIZE = 10;

const toDateInput = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const formatDisplayDate = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
};

const MembershipFeeHistoryModal: React.FC<Props> = ({
  open,
  onClose,
  onUpdated,
}) => {
  const [items, setItems] = useState<PaymentHistoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [sumAmount, setSumAmount] = useState(0);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState<PaymentHistoryItem | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editNote, setEditNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadHistory = useCallback(async (targetPage: number) => {
    setLoading(true);
    try {
      const res = await getPaymentHistory({
        pageNumber: targetPage,
        pageSize: HISTORY_PAGE_SIZE,
      });
      setItems(Array.isArray(res.items) ? res.items : []);
      setTotalCount(Number(res.totalCount ?? 0));
      setSumAmount(Number(res.sum ?? 0));
      setAdvanceAmount(Number(res.totalAdvanceAmount ?? 0));
    } catch {
      toast.error("Không thể tải lịch sử giao dịch hội phí.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setPage(1);
      void loadHistory(1);
      setEditingItem(null);
    }
  }, [open, loadHistory]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    void loadHistory(nextPage);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem?.id || !editDate) {
      toast.error("Vui lòng chọn ngày đóng hợp lệ.");
      return;
    }
    setSaving(true);
    try {
      await updatePayment(editingItem.id, {
        paymentDate: new Date(editDate).toISOString(),
        paymentNote: editNote.trim(),
      });
      toast.success("Đã cập nhật giao dịch hội phí.");
      setEditingItem(null);
      await loadHistory(page);
      onUpdated?.();
    } catch {
      toast.error("Cập nhật giao dịch thất bại.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <MembershipFeeDialog
      open={open}
      title="Lịch sử giao dịch hội phí"
      variant="detail"
      onClose={onClose}
      footer={<Button text="Đóng" primary={false} onClick={onClose} />}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: "8px 12px",
            fontSize: 13,
          }}
        >
          <span>
            Tổng giao dịch: <strong>{totalCount}</strong>
          </span>
          <span>
            Tổng tiền đã thu:{" "}
            <strong style={{ color: "#15803d" }}>
              {formatMembershipFeeAmount(sumAmount)} VNĐ
            </strong>
          </span>
          <span>
            Tiền đóng trước:{" "}
            <strong style={{ color: "#ea580c" }}>
              {formatMembershipFeeAmount(advanceAmount)} VNĐ
            </strong>
          </span>
        </div>

        {editingItem && (
          <form
            onSubmit={handleSaveEdit}
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <strong style={{ fontSize: 13 }}>
              Sửa giao dịch #{editingItem.id} — {editingItem.fullName} (Năm{" "}
              {editingItem.year})
            </strong>
            <Input
              label="Ngày đóng"
              type="date"
              value={editDate}
              onChange={setEditDate}
            />
            <Input
              label="Ghi chú"
              value={editNote}
              onChange={setEditNote}
              placeholder="Nội dung thanh toán"
            />
            <div style={{ display: "flex", gap: 8 }}>
              <Button type="submit" text="Lưu thay đổi" primary loading={saving} />
              <Button
                type="button"
                text="Hủy"
                primary={false}
                onClick={() => setEditingItem(null)}
              />
            </div>
          </form>
        )}

        {loading ? (
          <LoadingState variant="inline" text="Đang tải lịch sử..." />
        ) : items.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: 13 }}>
            Chưa có giao dịch hội phí nào.
          </p>
        ) : (
          <>
            <div style={{ overflowX: "auto", maxHeight: 310, border: "1px solid #e2e8f0", borderRadius: 8 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px" }}>Hội viên</th>
                    <th style={{ padding: "8px 10px" }}>Năm</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Số tiền</th>
                    <th style={{ padding: "8px 10px" }}>Ngày đóng</th>
                    <th style={{ padding: "8px 10px" }}>Người nhận</th>
                    <th style={{ padding: "8px 10px" }}>Ghi chú</th>
                    <th style={{ padding: "8px 10px" }}>Sửa</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} style={{ borderTop: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px 10px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <strong>{item.fullName || item.loginCode}</strong>
                          <MemberStatusTag
                            isDeleted={item.isDeleted === true}
                            isActive={item.isActive !== false}
                          />
                        </span>
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        {item.year}{" "}
                        {item.isAdvancePayment && (
                          <Status text="Đóng trước" status="warning" />
                        )}
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right" }}>
                        {formatMembershipFeeAmount(Number(item.paymentAmount ?? 0))}đ
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        {formatDisplayDate(item.paymentDate)}
                      </td>
                      <td
                        style={{ padding: "8px 10px" }}
                        title={item.receivedByUserName || undefined}
                      >
                        {item.receivedByUserName?.startsWith("VIETQR_") ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "2px 8px",
                              borderRadius: 999,
                              background: "#eff6ff",
                              color: "#1d4ed8",
                              border: "1px solid #bfdbfe",
                              fontSize: 12,
                              fontWeight: 500,
                            }}
                          >
                            {item.receivedBy || "VietQR"}
                          </span>
                        ) : (
                          item.receivedBy || "—"
                        )}
                      </td>
                      <td style={{ padding: "8px 10px" }}>{item.paymentNote || "—"}</td>
                      <td style={{ padding: "8px 10px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setEditDate(toDateInput(item.paymentDate));
                            setEditNote(item.paymentNote ?? "");
                          }}
                          style={{
                            background: "none",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "3px 8px",
                            cursor: "pointer",
                            fontSize: 12,
                          }}
                        >
                          Sửa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              total={totalCount}
              currentPage={page}
              pageSize={HISTORY_PAGE_SIZE}
              onChange={handlePageChange}
            />
          </>
        )}
      </div>
    </MembershipFeeDialog>
  );
};

export default MembershipFeeHistoryModal;
