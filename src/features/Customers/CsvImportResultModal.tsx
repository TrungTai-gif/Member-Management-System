import React from "react";
import { createPortal } from "react-dom";
import Button from "../../components/Button/Button";
import type { MemberCsvImportResult } from "../../services/generated";

type Props = {
  result: MemberCsvImportResult | null;
  title?: string;
  onClose: () => void;
};

const CsvImportResultModal: React.FC<Props> = ({
  result,
  title = "Kết quả nhập file CSV",
  onClose,
}) => {
  if (!result) return null;

  const items = Array.isArray(result.items) ? result.items : [];
  const errors = Array.isArray(result.errors) ? result.errors : [];

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(0, 0, 0, 0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          width: "100%",
          maxWidth: 720,
          maxHeight: "86vh",
          overflow: "auto",
          background: "#ffffff",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.18)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <h2
          className="h1"
          style={{ margin: 0, fontSize: 22, color: "#803b03" }}
        >
          {title}
        </h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            padding: "10px 14px",
            borderRadius: 10,
            background: "#fcf7f4",
            border: "1px solid #ffe3cd",
            fontSize: 14,
          }}
        >
          <span>
            Tổng dòng: <strong>{result.totalRows ?? 0}</strong>
          </span>
          <span>
            Chờ đóng phí (VietQR):{" "}
            <strong style={{ color: "#bf5805" }}>
              {result.waitingPaymentCount ?? 0}
            </strong>
          </span>
          <span>
            Hoàn tất:{" "}
            <strong style={{ color: "#15803d" }}>
              {result.completedCount ?? 0}
            </strong>
          </span>
          <span>
            Bỏ qua: <strong>{result.skippedCount ?? 0}</strong>
          </span>
        </div>

        {items.length > 0 && (
          <div
            style={{
              overflowX: "auto",
              border: "1px solid #f0dfd0",
              borderRadius: 10,
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ background: "#fff2e7", textAlign: "left" }}>
                  <th style={{ padding: "8px 10px" }}>Dòng</th>
                  <th style={{ padding: "8px 10px" }}>Tên / Mã ĐK</th>
                  <th style={{ padding: "8px 10px" }}>Trạng thái</th>
                  <th style={{ padding: "8px 10px" }}>Mã VietQR / Số tiền</th>
                  <th style={{ padding: "8px 10px" }}>Email</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr
                    key={`${item.rowNumber}-${idx}`}
                    style={{ borderTop: "1px solid #f5ebe0" }}
                  >
                    <td style={{ padding: "8px 10px" }}>
                      {item.rowNumber ?? idx + 1}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <strong>{item.name || item.loginCode || "—"}</strong>
                      {item.registrationCode && (
                        <div style={{ fontSize: 12, color: "#666666" }}>
                          {item.registrationCode}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      {item.status === "WaitingPayment"
                        ? "Chờ đóng phí"
                        : item.status === "Completed"
                          ? "Đã kích hoạt"
                          : item.status || "—"}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      {item.qrOrderCode ? (
                        <div>
                          <strong>{item.qrOrderCode}</strong>
                          {item.amountDue !== undefined && (
                            <div style={{ fontSize: 12, color: "#bf5805" }}>
                              {Number(item.amountDue).toLocaleString("vi-VN")} đ
                            </div>
                          )}
                        </div>
                      ) : (
                        item.loginCode || "—"
                      )}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      {item.email || "—"}
                      {item.emailSent === true && (
                        <div style={{ fontSize: 11, color: "#15803d" }}>
                          Đã gửi mail QR
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {errors.length > 0 && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              background: "#ffe6e1",
              border: "1px solid #fd5959",
              color: "#c1393e",
              fontSize: 13,
            }}
          >
            <strong>Lỗi / Dòng bỏ qua:</strong>
            <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button text="Đóng" primary={false} onClick={onClose} />
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CsvImportResultModal;

