import React, { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Status from "../../components/Status/Status";
import { ApiStatusError, isAbortError } from "../../services/apiHelper";
import {
  confirmTwoFactor,
  disableTwoFactor,
  getTwoFactorStatus,
  setupTwoFactor,
  type TwoFactorSetupData,
  type TwoFactorStatus,
} from "../../services/apiTwoFactor";
import { toast } from "../../utils/toast";
import styles from "./TwoFactorSection.module.css";

const formatLastAccess = (iso: string | null): string => {
  if (!iso) return "Chưa truy cập";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Chưa truy cập";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};

const TwoFactorSection: React.FC = () => {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [confirmCode, setConfirmCode] = useState("");

  const [showDisable, setShowDisable] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadStatus = useCallback(async (signal?: AbortSignal) => {
    setLoadingStatus(true);
    try {
      const data = await getTwoFactorStatus(signal);
      if (!signal?.aborted) {
        setStatus(data);
      }
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      // Nếu tài khoản không phải Admin hoặc backend chưa mở 2FA thì ẩn nhẹ nhàng.
      setStatus(null);
    } finally {
      if (!signal?.aborted) {
        setLoadingStatus(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadStatus(controller.signal);
    return () => controller.abort();
  }, [loadStatus]);

  const handleStartSetup = async () => {
    setErrorMsg("");
    setSubmitting(true);
    try {
      const data = await setupTwoFactor();
      const dataUrl = await QRCode.toDataURL(data.setupUri, {
        width: 220,
        margin: 1,
      });
      setSetupData(data);
      setQrDataUrl(dataUrl);
      setConfirmCode("");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không thể khởi tạo 2FA.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = confirmCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg("Vui lòng nhập đủ 6 chữ số từ ứng dụng Authenticator.");
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      await confirmTwoFactor(code);
      toast.success("Đã bật xác thực 2 bước (Authenticator) thành công!");
      setSetupData(null);
      setQrDataUrl("");
      setConfirmCode("");
      await loadStatus();
    } catch (err) {
      const msg =
        err instanceof ApiStatusError || err instanceof Error
          ? err.message
          : "Xác nhận mã OTP thất bại.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disablePassword) {
      setErrorMsg("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    const code = disableCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg("Vui lòng nhập đủ 6 chữ số từ ứng dụng Authenticator.");
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      await disableTwoFactor(disablePassword, code);
      toast.success("Đã tắt xác thực 2 bước.");
      setShowDisable(false);
      setDisablePassword("");
      setDisableCode("");
      await loadStatus();
    } catch (err) {
      const msg =
        err instanceof ApiStatusError || err instanceof Error
          ? err.message
          : "Tắt xác thực 2 bước thất bại.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStatus || !status) {
    return null;
  }

  return (
    <div className={styles.section}>
      <div className={styles.headerRow}>
        <div className={styles.titleGroup}>
          <h3 className={styles.title}>Bảo mật 2 lớp (Authenticator 2FA)</h3>
          <p className={styles.subtitle}>
            Lần truy cập gần nhất:{" "}
            <strong>{formatLastAccess(status.lastAccess)}</strong>
          </p>
        </div>

        <div className={styles.metaRow}>
          <Status
            text={status.twoFactorEnabled ? "Đã bật 2FA" : "Chưa bật 2FA"}
            status={status.twoFactorEnabled ? "success" : "warning"}
          />

          {!status.twoFactorEnabled && !setupData && (
            <Button
              text="Bật 2FA"
              primary
              loading={submitting}
              onClick={handleStartSetup}
              className={styles.nowrapBtn}
            />
          )}

          {status.twoFactorEnabled && !showDisable && (
            <Button
              text="Tắt 2FA"
              primary={false}
              onClick={() => {
                setShowDisable(true);
                setErrorMsg("");
              }}
              className={styles.nowrapBtn}
            />
          )}
        </div>
      </div>

      {setupData && (
        <form className={styles.panel} onSubmit={handleConfirmSetup}>
          {qrDataUrl && (
            <div className={styles.qrBox}>
              <img
                src={qrDataUrl}
                alt="Mã QR Authenticator"
                className={styles.qrImage}
              />
              <span className={styles.qrCaption}>
                Quét bằng Google / MS Authenticator
              </span>
            </div>
          )}

          <div className={styles.formCol}>
            <div className={styles.secretGroup}>
              <p className={styles.subtitle}>
                Hoặc nhập thủ công mã bí mật vào ứng dụng Authenticator:
              </p>
              <div className={styles.secretCode}>{setupData.manualSetupKey}</div>
              <p className={styles.noteText}>
                Lưu ý: Nếu đã từng bật 2FA trước đây, vui lòng xóa dòng tài
                khoản cũ trong ứng dụng Authenticator trước khi quét mã mới.
              </p>
            </div>

            <div className={styles.inputWrap}>
              <Input
                label="Mã xác thực 6 số"
                position="top"
                value={confirmCode}
                onChange={(val) =>
                  setConfirmCode(val.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Nhập 6 số hiển thị trên ứng dụng"
                inputMode="numeric"
              />
            </div>

            {errorMsg && (
              <p className={styles.errorText} role="alert">
                {errorMsg}
              </p>
            )}

            <div className={styles.actions}>
              <Button
                type="submit"
                text="Xác nhận & Kích hoạt"
                primary
                loading={submitting}
                className={styles.nowrapBtn}
              />
              <Button
                type="button"
                text="Hủy"
                primary={false}
                disabled={submitting}
                className={styles.nowrapBtn}
                onClick={() => {
                  setSetupData(null);
                  setQrDataUrl("");
                  setConfirmCode("");
                  setErrorMsg("");
                }}
              />
            </div>
          </div>
        </form>
      )}

      {showDisable && (
        <form className={styles.panel} onSubmit={handleConfirmDisable}>
          <div className={styles.formCol}>
            <div className={styles.disableFields}>
              <Input
                label="Mật khẩu hiện tại"
                position="top"
                type="password"
                value={disablePassword}
                onChange={setDisablePassword}
                placeholder="Nhập mật khẩu tài khoản"
              />
              <Input
                label="Mã OTP 6 số hiện tại"
                position="top"
                value={disableCode}
                onChange={(val) =>
                  setDisableCode(val.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Nhập 6 số từ Authenticator"
                inputMode="numeric"
              />
            </div>
            {errorMsg && (
              <p className={styles.errorText} role="alert">
                {errorMsg}
              </p>
            )}
            <div className={styles.actions}>
              <Button
                type="submit"
                text="Xác nhận tắt 2FA"
                primary
                loading={submitting}
                className={styles.nowrapBtn}
              />
              <Button
                type="button"
                text="Hủy"
                primary={false}
                disabled={submitting}
                className={styles.nowrapBtn}
                onClick={() => {
                  setShowDisable(false);
                  setDisablePassword("");
                  setDisableCode("");
                  setErrorMsg("");
                }}
              />
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default TwoFactorSection;
