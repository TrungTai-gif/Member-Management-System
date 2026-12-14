import { useCallback, useEffect, useId, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Modal from "../Modal/Modal";
import {
  checkInEventQr,
  extractQrCheckInErrorMessage,
} from "../../services/apiActivity";
import { formatDateTime } from "../../pages/Activity/helpers";
import styles from "./EventQrCheckInModal.module.css";

type ResultTone = "success" | "warning" | "error";

type CheckInResultState = {
  id: number;
  tone: ResultTone;
  title: string;
  message: string;
  scannedToken?: string;
  participantName?: string;
  memberTypeLabel?: string;
  checkedInAt?: string;
  checkedInBy?: string;
};

type CheckInHistoryItem = {
  id: number;
  tone: ResultTone;
  primaryText: string;
  statusLabel: string;
  timeLabel: string;
};

const MAX_HISTORY_ITEMS = 4;
const QR_TOKEN_REGEX = /^HCA[A-Z0-9]{29}$/;

const normalizeQrToken = (raw: string): string =>
  raw.replace(/[\r\n]+/g, "").trim().toUpperCase();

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

const formatShortTimeNow = (): string => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
};

const playScanTone = (tone: ResultTone): void => {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const beep = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone === "error" ? "sawtooth" : "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startOffset + duration,
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    if (tone === "success") {
      beep(880, 0, 0.11);
    } else if (tone === "warning") {
      beep(660, 0, 0.08);
      beep(660, 0.12, 0.08);
    } else {
      beep(280, 0, 0.18);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 450);
  } catch {
    // Bỏ qua nếu trình duyệt chặn audio hoặc môi trường test không hỗ trợ.
  }
};

const EventQrCheckInModal = ({
  open,
  eventId,
  eventTitle,
  onClose,
  onCheckedIn,
}: EventQrCheckInModalProps) => {
  const readerId = useId().replace(/:/g, "");
  const usbWrapRef = useRef<HTMLDivElement>(null);
  const usbInputRef = useRef<HTMLInputElement>(null);
  const focusTimerRef = useRef<number | undefined>(undefined);
  const scannerRef = useRef<ScannerInstance | null>(null);
  const lastScanRef = useRef<{ token: string; at: number }>({
    token: "",
    at: 0,
  });
  const submittingRef = useRef(false);
  const scanCounterRef = useRef(0);

  const [usbError, setUsbError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [latestResult, setLatestResult] = useState<CheckInResultState | null>(
    null,
  );
  const [history, setHistory] = useState<CheckInHistoryItem[]>([]);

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

  const clearUsbInput = useCallback(() => {
    const input =
      usbInputRef.current ??
      usbWrapRef.current?.querySelector<HTMLInputElement>("input");
    if (input) {
      input.value = "";
    }
  }, []);

  const scheduleFocusUsbInput = useCallback(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(max-width: 767.98px)").matches
    ) {
      return;
    }
    if (focusTimerRef.current !== undefined) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = undefined;
      (
        usbInputRef.current ??
        usbWrapRef.current?.querySelector<HTMLInputElement>("input")
      )?.focus();
    }, 30);
  }, []);

  useEffect(() => {
    if (!open) {
      if (focusTimerRef.current !== undefined) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = undefined;
      }
      stopCamera();
      setLatestResult(null);
      setHistory([]);
      clearUsbInput();
      setUsbError("");
      setCameraError("");
      return;
    }
    scheduleFocusUsbInput();
    return () => {
      if (focusTimerRef.current !== undefined) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = undefined;
      }
      stopCamera();
    };
  }, [clearUsbInput, open, scheduleFocusUsbInput, stopCamera]);

  const handleCloseModal = useCallback(() => {
    if (submitting) return;
    onClose();
  }, [onClose, submitting]);

  const handleDismissResult = useCallback(() => {
    setLatestResult(null);
    scheduleFocusUsbInput();
  }, [scheduleFocusUsbInput]);

  const appendHistory = useCallback((item: CheckInHistoryItem) => {
    setHistory((prev) => [item, ...prev].slice(0, MAX_HISTORY_ITEMS));
  }, []);

  const handleSubmitQrToken = useCallback(
    async (rawToken: string, fromCamera = false) => {
      const token = normalizeQrToken(rawToken);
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
      const resultId = ++scanCounterRef.current;

      try {
        const res = await checkInEventQr(Number(eventId), token);
        const alreadyCheckedIn = Boolean(res.alreadyCheckedIn);
        const checkedInAtLabel = formatCheckedInTime(res.checkedInAt);

        if (alreadyCheckedIn) {
          setLatestResult({
            id: resultId,
            tone: "warning",
            title: "Đã điểm danh trước đó",
            message:
              res.message?.trim() || "Người tham dự đã được điểm danh trước đó.",
            participantName: res.participantName ?? undefined,
            memberTypeLabel: res.memberTypeLabel ?? undefined,
            checkedInAt: checkedInAtLabel || undefined,
            checkedInBy: res.checkedInBy ?? undefined,
          });
          appendHistory({
            id: resultId,
            tone: "warning",
            primaryText: res.participantName?.trim() || token,
            statusLabel: "Đã ĐD",
            timeLabel: formatShortTimeNow(),
          });
          playScanTone("warning");
        } else {
          setLatestResult({
            id: resultId,
            tone: "success",
            title: "Điểm danh thành công",
            message: res.message?.trim() || "Điểm danh tham dự thành công.",
            participantName: res.participantName ?? "-",
            memberTypeLabel: res.memberTypeLabel ?? "-",
            checkedInAt: checkedInAtLabel || "-",
            checkedInBy: res.checkedInBy ?? "-",
          });
          appendHistory({
            id: resultId,
            tone: "success",
            primaryText: res.participantName?.trim() || token,
            statusLabel: "Thành công",
            timeLabel: formatShortTimeNow(),
          });
          playScanTone("success");
          onCheckedIn?.();
        }
      } catch (error) {
        const errMessage = extractQrCheckInErrorMessage(
          error,
          "Mã QR không hợp lệ hoặc không có quyền điểm danh.",
        );
        setLatestResult({
          id: resultId,
          tone: "error",
          title: "Điểm danh thất bại",
          message: errMessage,
          scannedToken: token,
        });
        appendHistory({
          id: resultId,
          tone: "error",
          primaryText: token,
          statusLabel: "Thất bại",
          timeLabel: formatShortTimeNow(),
        });
        playScanTone("error");
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
        clearUsbInput();
        if (!fromCamera) {
          scheduleFocusUsbInput();
        }
      }
    },
    [
      appendHistory,
      clearUsbInput,
      eventId,
      onCheckedIn,
      scheduleFocusUsbInput,
    ],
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
        {
          fps: 10,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const size = Math.max(
              120,
              Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72),
            );
            return { width: size, height: size };
          },
        },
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
    <Modal
      open={open}
      title="Quét QR Điểm danh"
      onClose={handleCloseModal}
      overlayClassName={styles["qr-overlay"]}
      className={styles["qr-modal"]}
    >
      {eventTitle && (
        <p className={styles["event-subtitle"]}>
          Hoạt động: <strong>{eventTitle}</strong>
        </p>
      )}

      <div className={styles["qr-workspace"]}>
        <div className={styles["scanner-col"]}>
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
            <div
              className={`${styles["camera-stage"]} ${
                cameraActive ? styles["camera-stage-active"] : ""
              }`}
            >
              <div id={readerId} className={styles["qr-reader"]} />
              {!cameraActive && (
                <div className={styles["camera-placeholder"]}>
                  <svg
                    className={styles["camera-off-icon"]}
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 2l20 20M10.5 6h3.2l1.6 2H19a2 2 0 0 1 2 2v7.3M17.2 19H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1.2"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9.9 10.6A3.5 3.5 0 0 0 14.4 15"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className={styles["camera-placeholder-title"]}>
                    Camera đang tắt
                  </span>
                  <span className={styles["camera-placeholder-sub"]}>
                    Nhấn Bật camera để quét mã QR
                  </span>
                </div>
              )}
            </div>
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
                  inputRef={usbInputRef}
                  label="Mã QR / Máy quét USB"
                  name="qrToken"
                  position="top"
                  className={styles["usb-input"]}
                  defaultValue=""
                  placeholder="Đưa mã QR vào máy quét USB hoặc nhập mã..."
                  onChange={(val) => {
                    const hasNewline = /[\r\n]/.test(val);
                    const cleaned = hasNewline
                      ? val.replace(/[\r\n]+/g, "")
                      : val;
                    if (hasNewline && usbInputRef.current) {
                      usbInputRef.current.value = cleaned;
                    }
                    const normalized = normalizeQrToken(cleaned);
                    if (usbError) setUsbError("");
                    if (submittingRef.current) return;
                    if (
                      QR_TOKEN_REGEX.test(normalized) ||
                      (hasNewline && normalized)
                    ) {
                      void handleSubmitQrToken(normalized, false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" ||
                      e.code === "NumpadEnter" ||
                      e.keyCode === 13
                    ) {
                      e.preventDefault();
                      e.stopPropagation();
                      if (submittingRef.current) return;
                      void handleSubmitQrToken(e.currentTarget.value, false);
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
                onClick={() =>
                  void handleSubmitQrToken(
                    usbInputRef.current?.value ?? "",
                    false,
                  )
                }
              />
            </div>
            <p className={styles.hint}>
              Quét xong hệ thống tự động xóa ô nhập để quét tiếp người sau ngay,
              không cần bấm nút trung gian.
            </p>
          </div>
        </div>

        <div className={styles["result-col"]}>
          {latestResult ? (
            <div
              key={latestResult.id}
              role="status"
              aria-live="polite"
              data-testid="qr-checkin-result-card"
              data-tone={latestResult.tone}
              className={`${styles["result-card"]} ${styles[latestResult.tone]}`}
            >
              <div className={styles["result-header"]}>
                <span>{latestResult.title}</span>
                <button
                  type="button"
                  aria-label="Ẩn kết quả"
                  className={styles["result-dismiss"]}
                  onClick={handleDismissResult}
                >
                  ×
                </button>
              </div>
              <div className={styles["result-body"]}>
                <p className={styles["result-message"]}>
                  {latestResult.message}
                </p>

                {(latestResult.participantName ||
                  latestResult.memberTypeLabel ||
                  latestResult.checkedInAt ||
                  latestResult.checkedInBy ||
                  latestResult.scannedToken) && (
                  <div className={styles["result-meta"]}>
                    {latestResult.participantName && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Họ và tên
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {latestResult.participantName}
                        </span>
                      </div>
                    )}
                    {latestResult.memberTypeLabel && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Đối tượng
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {latestResult.memberTypeLabel}
                        </span>
                      </div>
                    )}
                    {latestResult.checkedInAt && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Thời gian
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {latestResult.checkedInAt}
                        </span>
                      </div>
                    )}
                    {latestResult.checkedInBy && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Người điểm danh
                        </span>
                        <span className={styles["result-meta-value"]}>
                          {latestResult.checkedInBy}
                        </span>
                      </div>
                    )}
                    {latestResult.scannedToken && (
                      <div className={styles["result-meta-row"]}>
                        <span className={styles["result-meta-label"]}>
                          Mã vừa quét
                        </span>
                        <span
                          className={`${styles["result-meta-value"]} ${styles["result-meta-token"]}`}
                        >
                          {latestResult.scannedToken}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={styles["result-empty"]}>
              <div className={styles["result-empty-title"]}>
                Sẵn sàng điểm danh
              </div>
              <p className={styles["result-empty-text"]}>
                Kết quả điểm danh sẽ hiển thị ngay tại đây sau mỗi lượt quét mà
                không che khu vực quét.
              </p>
            </div>
          )}

          {history.length > 0 && (
            <div
              className={styles["history-card"]}
              aria-label="Lịch sử quét gần đây"
            >
              <div className={styles["history-title"]}>Lượt quét gần đây</div>
              <ul className={styles["history-list"]}>
                {history.map((item) => (
                  <li key={item.id} className={styles["history-item"]}>
                    <span
                      className={`${styles["history-dot"]} ${styles[item.tone]}`}
                      aria-hidden="true"
                    />
                    <span className={styles["history-name"]}>
                      {item.primaryText}
                    </span>
                    <span
                      className={`${styles["history-badge"]} ${styles[item.tone]}`}
                    >
                      {item.statusLabel}
                    </span>
                    <span className={styles["history-time"]}>
                      {item.timeLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default EventQrCheckInModal;
