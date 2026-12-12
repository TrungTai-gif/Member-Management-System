import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import Button from "../../components/Button/Button";
import type { MemberCsvImportResult } from "../../services/generated";
import styles from "./CsvImportResultModal.module.css";

type Props = {
  result: MemberCsvImportResult | null;
  title?: string;
  onClose: () => void;
};

const getStatusInfo = (status?: string | null) => {
  if (status === "WaitingPayment") {
    return { label: "Chờ đóng phí", className: styles.statusWaiting };
  }
  if (status === "Completed") {
    return { label: "Đã kích hoạt", className: styles.statusCompleted };
  }
  return { label: status || "—", className: styles.statusNeutral };
};

const CsvImportResultModal: React.FC<Props> = ({
  result,
  title = "Kết quả nhập file CSV",
  onClose,
}) => {
  useEffect(() => {
    if (!result) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [result, onClose]);

  if (!result) return null;

  const items = Array.isArray(result.items) ? result.items : [];
  const errors = Array.isArray(result.errors) ? result.errors : [];

  return createPortal(
    <div
      className={styles.overlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={styles.dialog}
      >
        <h2 className={`h1 ${styles.title}`}>{title}</h2>

        <div className={styles.summaryGrid}>
          <span className={styles.summaryItem}>
            <span>Tổng dòng:</span>
            <strong>{result.totalRows ?? 0}</strong>
          </span>
          <span className={styles.summaryItem}>
            <span>Chờ đóng phí (VietQR):</span>
            <strong className={styles.waitingValue}>
              {result.waitingPaymentCount ?? 0}
            </strong>
          </span>
          <span className={styles.summaryItem}>
            <span>Hoàn tất:</span>
            <strong className={styles.completedValue}>
              {result.completedCount ?? 0}
            </strong>
          </span>
          <span className={styles.summaryItem}>
            <span>Bỏ qua:</span>
            <strong>{result.skippedCount ?? 0}</strong>
          </span>
        </div>

        {items.length > 0 && (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Dòng</th>
                    <th>Tên / Mã ĐK</th>
                    <th>Trạng thái</th>
                    <th>Mã VietQR / Số tiền</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => {
                    const statusInfo = getStatusInfo(item.status);
                    return (
                      <tr key={`${item.rowNumber}-${idx}`}>
                        <td>{item.rowNumber ?? idx + 1}</td>
                        <td>
                          <strong>{item.name || item.loginCode || "—"}</strong>
                          {item.registrationCode && (
                            <div className={styles.subText}>
                              {item.registrationCode}
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                        </td>
                        <td>
                          {item.qrOrderCode ? (
                            <div>
                              <strong>{item.qrOrderCode}</strong>
                              {item.amountDue !== undefined && (
                                <div className={styles.amountText}>
                                  {Number(item.amountDue).toLocaleString(
                                    "vi-VN",
                                  )}{" "}
                                  đ
                                </div>
                              )}
                            </div>
                          ) : (
                            item.loginCode || "—"
                          )}
                        </td>
                        <td>
                          {item.email || "—"}
                          {item.emailSent === true && (
                            <div className={styles.emailSentTag}>
                              Đã gửi mail QR
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={styles.mobileCards}>
              {items.map((item, idx) => {
                const statusInfo = getStatusInfo(item.status);
                const rowNo = item.rowNumber ?? idx + 1;
                return (
                  <div
                    key={`mobile-${rowNo}-${idx}`}
                    className={styles.mobileCard}
                  >
                    <div className={styles.mobileCardHeader}>
                      <div className={styles.mobileCardTitle}>
                        <span className={styles.mobileRowBadge}>
                          Dòng {rowNo}
                        </span>
                        <span className={styles.mobileMemberName}>
                          {item.name || item.loginCode || "—"}
                        </span>
                        {item.registrationCode && (
                          <span className={styles.subText}>
                            {item.registrationCode}
                          </span>
                        )}
                      </div>
                      <span
                        className={`${styles.statusBadge} ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className={styles.mobileCardMeta}>
                      <div className={styles.mobileField}>
                        <span className={styles.mobileFieldLabel}>
                          {item.qrOrderCode ? "Mã VietQR" : "Mã KH"}
                        </span>
                        <span className={styles.mobileFieldValue}>
                          <strong>
                            {item.qrOrderCode || item.loginCode || "—"}
                          </strong>
                        </span>
                      </div>

                      {item.amountDue !== undefined && (
                        <div className={styles.mobileField}>
                          <span className={styles.mobileFieldLabel}>
                            Số tiền
                          </span>
                          <span
                            className={`${styles.mobileFieldValue} ${styles.waitingValue}`}
                          >
                            <strong>
                              {Number(item.amountDue).toLocaleString("vi-VN")} đ
                            </strong>
                          </span>
                        </div>
                      )}

                      <div className={styles.mobileField}>
                        <span className={styles.mobileFieldLabel}>Email</span>
                        <span className={styles.mobileFieldValue}>
                          {item.email || "—"}
                          {item.emailSent === true && (
                            <span className={styles.emailSentTag}>
                              {" "}
                              · Đã gửi mail QR
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {errors.length > 0 && (
          <div className={styles.errorBox}>
            <strong>Lỗi / Dòng bỏ qua:</strong>
            <ul className={styles.errorList}>
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.footer}>
          <Button
            text="Đóng"
            primary={false}
            className={styles.closeBtn}
            onClick={onClose}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CsvImportResultModal;
