import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Modal from "../Modal/Modal";
import { useIsMobile } from "../../hooks/useIsMobile";
import {
  checkInEventQr,
  extractQrCheckInErrorMessage,
} from "../../services/apiActivity";
import { formatDateTime } from "../../pages/Activity/helpers";
import styles from "./EventQrCheckInModal.module.css";

type ResultTone = "success" | "warning" | "error";

type CheckInPopupState = {
  tone: ResultTone;
  title: string;
  message: string;
  participantName?: string;
  memberTypeLabel?: string;
  checkedInAt?: string;
  checkedInBy?: string;
};

export type EventQrCheckInModalProps = {
  open: boolean;
  eventId: string | number;
  eventTitle?: string;
  onClose: () => void;
  onCheckedIn?: () => void;
};

type ScannerInstance = {
  stop: () => Promise<void>;
  clear: () => void;
};

const formatCheckedInTime = (raw?: string | null): string => {
  if (!raw) return "";
  const formatted = formatDateTime(raw);
  if (formatted) return formatted;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime())
    ? raw
    : parsed.toLocaleString("vi-VN");
};

const EventQrCheckInModal = ({
  open,
  eventId,
  eventTitle,
  onClose,
  onCheckedIn,
}: EventQrCheckInModalProps) => {
  const isMobile = useIsMobile();
  const readerId = useId().replace(/:/g, "");
  const usbWrapRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<ScannerInstance | null>(null);
  const lastScanRef = useRef<{ token: string; at: number }>({
    token: "",
    at: 0,
  });
  const submittingRef = useRef(false);

  const [qrToken, setQrToken] = useState("");
  const [usbError, setUsbError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [popup, setPopup] = useState<CheckInPopupState | null>(null);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    setCameraActive(false);
    if (!instance) return;
    try {
      await instance.stop();
    } catch {
      // Bỏ qua nếu camera đã dừng trước đó.
    }
    try {
      instance.clear();
    } catch {
      // Bỏ qua lỗi dọn DOM container.
    }
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setPopup(null);
      setQrToken("");
      setUsbError("");
      setCameraError("");
      return;
    }
    const timer =
      typeof window !== "undefined" &&
      !window.matchMedia?.("(max-width: 767.98px)").matches
        ? window.setTimeout(() => {
            usbWrapRef.current?.querySelector<HTMLInputElement>("input")?.focus();
          }, 30)
        : undefined;
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      stopCamera();
    };
  }, [open, stopCamera]);

  const handleCloseResult = useCallback(() => {
    setPopup(null);
  }, []);

  const handleCloseModal = useCallback(() => {
    if (submitting) return;
    if (popup) {
      handleCloseResult();
      return;
    }
    onClose();
  }, [handleCloseResult, onClose, popup, submitting]);

  const handleSubmitQrToken = useCallback(
    async (rawToken: string, fromCamera = false) => {
      const token = rawToken.trim();
      if (!token) {
        if (!fromCamera) setUsbError("Vui lòng quét hoặc nhập mã QR.");
        return;
      }
      if (submittingRef.current) return;

      const now = Date.now();
      if (
        fromCamera &&
        lastScanRef.current.token === token &&
        now - lastScanRef.current.at < 2500
      ) {
        return;
      }
      lastScanRef.current = { token, at: now };

      setUsbError("");
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const res = await checkInEventQr(Number(eventId), token);
        const alreadyCheckedIn = Boolean(res.alreadyCheckedIn);
        if (alreadyCheckedIn) {
          setPopup({
            tone: "warning",
            title: "Đã điểm danh trước đó",
            message:
              res.message?.trim() || "Người tham dự đã được điểm danh trước đó.",
            participantName: res.participantName ?? undefined,
            memberTypeLabel: res.memberTypeLabel ?? undefined,
            checkedInAt: formatCheckedInTime(res.checkedInAt),
            checkedInBy: res.checkedInBy ?? undefined,
          });
        } else {
          setPopup({
            tone: "success",
            title: "Điểm danh thành công",
            message: res.message?.trim() || "Điểm danh tham dự thành công.",
            participantName: res.participantName ?? "-",
            memberTypeLabel: res.memberTypeLabel ?? "-",
            checkedInAt: formatCheckedInTime(res.checkedInAt) || "-",
            checkedInBy: res.checkedInBy ?? "-",
          });
          onCheckedIn?.();
        }
        setQrToken("");
      } catch (error) {
        setPopup({
          tone: "error",
          title: "Điểm danh thất bại",
          message: extractQrCheckInErrorMessage(
            error,
            "Mã QR không hợp lệ hoặc không có quyền điểm danh.",
          ),
        });
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [eventId, onCheckedIn],
  );

  const startCamera = useCallback(async () => {
    if (cameraActive) {
      await stopCamera();
      return;
    }
    setCameraError("");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode(readerId);
      scannerRef.current = scanner;
      setCameraActive(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void handleSubmitQrToken(decodedText, true);
        },
        () => undefined,
      );
    } catch (error) {
      await stopCamera();
      setCameraError(
        extractQrCheckInErrorMessage(
          error,
          "Không thể truy cập camera. Vui lòng cấp quyền camera hoặc dùng máy quét USB.",
        ),
      );
    }
  }, [cameraActive, handleSubmitQrToken, readerId, stopCamera]);

  return (
    <>
      <Modal
        open={open}
        title="Quét QR Điểm danh"
        onClose={handleCloseModal}
        mobileSheet={isMobile}
        className={styles["qr-modal"]}
        footer={
          <Button
            text="Đóng"
            primary={false}
            hover
            disabled={submitting}
            onClick={onClose}
          />
        }
      >
        {eventTitle && (
          <p className={styles["event-subtitle"]}>
            Hoạt động: <strong>{eventTitle}</strong>
          </p>
        )}

        <div className={styles["section-card"]}>
          <div className={styles["section-bar"]}>
            <h2 className={styles["section-title"]}>Quét bằng camera</h2>
            <Button
              text={cameraActive ? "Tắt camera" : "Bật camera"}
              primary={!cameraActive}
              hover
              type="button"
              className={styles["action-btn"]}
              onClick={() => void startCamera()}
            />
          </div>
          <div id={readerId} className={styles["qr-reader"]} />
          {cameraError && (
            <p className={styles["camera-error"]} role="alert">
              {cameraError}
            </p>
          )}
        </div>

        <div className={styles["section-card"]}>
          <div className={styles["usb-row"]}>
            <div ref={usbWrapRef} className={styles["usb-input-wrap"]}>
              <Input
                label="Mã QR / Máy quét USB"
                name="qrToken"
                position="top"
                value={qrToken}
                placeholder="Đưa mã QR vào máy quét USB hoặc nhập mã..."
                onChange={(val) => {
                  setQrToken(val);
                  if (usbError) setUsbError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleSubmitQrToken(qrToken, false);
                  }
                }}
                error={usbError}
              />
            </div>
            <Button
              text="Điểm danh"
              primary
              hover
              type="button"
              loading={submitting}
              className={`${styles["action-btn"]} ${styles["usb-submit-btn"]}`}
              onClick={() => void handleSubmitQrToken(qrToken, false)}
            />
          </div>
          <p className={styles.hint}>
            Máy quét USB sẽ tự động điền vào ô này và nhấn Enter để điểm danh ngay.
          </p>
        </div>
      </Modal>

      {open &&
        popup &&
        createPortal(
          <div className={styles["popup-backdrop"]} onClick={handleCloseResult}>
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="qr-result-title"
              data-testid="qr-checkin-result-popup"
              data-tone={popup.tone}
              className={`${styles["result-popup"]} ${styles[popup.tone]}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div id="qr-result-title" className={styles["result-header"]}>
                {popup.title}
              </div>
              <div className={styles["result-body"]}>
                <p className={styles["result-message"]}>{popup.message}</p>

                {(popup.participantName ||
                  popup.memberTypeLabel ||
                  popup.checkedInAt ||
                  popup.checkedInBy) && (
                  <div className={styles["result-meta"]}>
                    {popup.participantName && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Họ và tên
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {popup.participantName}
                        </span>
                      </div>
                    )}
                    {popup.memberTypeLabel && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Đối tượng
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {popup.memberTypeLabel}
                        </span>
                      </div>
                    )}
                    {popup.checkedInAt && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Thời gian
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {popup.checkedInAt}
                        </span>
                      </div>
                    )}
                    {popup.checkedInBy && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Người điểm danh
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {popup.checkedInBy}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className={styles["result-actions"]}>
                  <Button
                    text="Quét tiếp"
                    primary
                    hover
                    type="button"
                    className={styles["action-btn"]}
                    onClick={handleCloseResult}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default EventQrCheckInModal;
