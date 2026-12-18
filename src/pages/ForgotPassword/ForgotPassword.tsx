import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "../../layouts/LoginScreen/LoginScreen.module.css";
import extra from "./ForgotPassword.module.css";
import DecorativeBackground from "../../components/DecorativeBackground/DecorativeBackground";
import {
  requestAdminPasswordReset,
  resetAdminPassword,
  verifyAdminResetOtp,
  verifyAdminResetTwoFactor,
} from "../../services/apiTwoFactor";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import { ApiStatusError } from "../../services/apiHelper";
import { useTheme } from "../../context/ThemeContext";

import logoHca from "../../assets/images/LogoHca.png";
import illustrationAlta from "../../assets/images/Login-illustration.svg";
import illustrationHca from "../../assets/images/Login-illustration-hca.svg";
import mailIcon from "../../assets/icons/Mail.svg";
import mailOrangeIcon from "../../assets/icons/MailOrange.svg";
import lockIcon from "../../assets/icons/Lock.svg";
import lockOrangeIcon from "../../assets/icons/LockOrange.svg";
import arrowBackIos from "../../assets/icons/ArrowBackIos.svg";
import eyeIcon from "../../assets/icons/Eye.svg";
import eyeOffIcon from "../../assets/icons/EyeOff.svg";
import alertCircle from "../../assets/icons/AlertCircle.svg";

type Step = "email" | "code" | "totp" | "reset" | "done";

const MIN_PASSWORD_LENGTH = 8;
const CODE_LENGTH = 6;
const SERVER_DOWN = "Không thể kết nối máy chủ. Vui lòng thử lại sau.";

const ForgotPassword = () => {
  const { theme } = useTheme();
  const illustration = theme === "hca" ? illustrationHca : illustrationAlta;
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [expiresInMinutes, setExpiresInMinutes] = useState(10);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const goToLogin = () => navigate("/login");

  const handleBack = () => {
    setError("");
    if (step === "code") {
      setStep("email");
      return;
    }
    if (step === "totp") {
      setStep("code");
      return;
    }
    if (step === "reset") {
      setStep(requiresTwoFactor ? "totp" : "code");
      return;
    }
    goToLogin();
  };

  useEffect(() => {
    formRef.current?.querySelector("input")?.focus();
  }, [step]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await requestAdminPasswordReset(email);
      setRequiresTwoFactor(Boolean(res.requiresTwoFactor));
      setMaskedEmail(res.maskedEmail ?? "");
      setExpiresInMinutes(Number(res.expiresInMinutes ?? 10));
      setResendCooldown(60);
    } catch (err) {
      setError(err instanceof ApiStatusError ? err.message : SERVER_DOWN);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (step === "email") {
      if (!email.trim()) {
        setError("Vui lòng nhập email hoặc tên đăng nhập");
        return;
      }
      setLoading(true);
      try {
        const res = await requestAdminPasswordReset(email);
        setRequiresTwoFactor(Boolean(res.requiresTwoFactor));
        setMaskedEmail(res.maskedEmail ?? "");
        setExpiresInMinutes(Number(res.expiresInMinutes ?? 10));
        setCode("");
        setTotpCode("");
        setResetToken("");
        setResendCooldown(60);
        setStep("code");
      } catch (err) {
        setError(err instanceof ApiStatusError ? err.message : SERVER_DOWN);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (step === "code") {
      const trimmedCode = code.trim();
      if (!trimmedCode) {
        setError("Vui lòng nhập mã xác nhận");
        return;
      }
      if (!/^\d{6}$/.test(trimmedCode)) {
        setError(`Mã xác nhận gồm ${CODE_LENGTH} chữ số`);
        return;
      }
      setLoading(true);
      try {
        const res = await verifyAdminResetOtp(email, trimmedCode);
        const nextRequires2fa =
          res.requiresTwoFactor !== undefined
            ? Boolean(res.requiresTwoFactor)
            : requiresTwoFactor;
        setRequiresTwoFactor(nextRequires2fa);
        if (res.resetToken) {
          setResetToken(res.resetToken);
        }
        setStep(nextRequires2fa ? "totp" : "reset");
      } catch (err) {
        setError(err instanceof ApiStatusError ? err.message : SERVER_DOWN);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (step === "totp") {
      const trimmedTotp = totpCode.trim();
      if (!/^\d{6}$/.test(trimmedTotp)) {
        setError("Vui lòng nhập đủ 6 chữ số từ ứng dụng Authenticator");
        return;
      }
      setLoading(true);
      try {
        const res = await verifyAdminResetTwoFactor({
          userNameOrEmail: email,
          otp: code,
          resetToken: resetToken || undefined,
          totpCode: trimmedTotp,
        });
        if (res.resetToken) {
          setResetToken(res.resetToken);
        }
        setStep("reset");
      } catch (err) {
        setError(err instanceof ApiStatusError ? err.message : SERVER_DOWN);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (step === "reset") {
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        setError(`Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự`);
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("Mật khẩu nhập lại không khớp");
        return;
      }
      setLoading(true);
      try {
        await resetAdminPassword({
          userNameOrEmail: email,
          otp: code || undefined,
          resetToken: resetToken || undefined,
          newPassword,
        });
        setStep("done");
      } catch (err) {
        setError(err instanceof ApiStatusError ? err.message : SERVER_DOWN);
      } finally {
        setLoading(false);
      }
    }
  };

  const buttonText = {
    email: "Tiếp theo",
    code: "Tiếp theo",
    totp: "Tiếp theo",
    reset: "Lưu",
    done: "",
  }[step];

  return (
    <div className={styles.page}>
      <DecorativeBackground variant="auth" />

      <button
        type="button"
        className={extra.backBtn}
        onClick={handleBack}
        aria-label="Back"
      >
        <img className={extra.backIcon} src={arrowBackIos} alt="" />
        <span className={extra.backLabel}>Back</span>
      </button>

      <section className={styles.left}>
        <img
          className={styles.logo}
          src={logoHca}
          alt="Hội Tin học TP.HCM (HCA)"
        />

        <h1 className={`h1 ${styles.heading}`}>Quên mật khẩu</h1>

        {step === "done" && (
          <>
            <p className={extra.description}>
              Mật khẩu của bạn đã được đặt lại.
              <br />
              Vui lòng đăng nhập bằng mật khẩu mới.
            </p>
            <div className={styles.form}>
              <button
                type="button"
                className={extra.primaryBtn}
                onClick={goToLogin}
              >
                Quay lại đăng nhập
              </button>
            </div>
          </>
        )}

        {step !== "done" && (
          <form className={styles.form} onSubmit={handleSubmit} ref={formRef}>
            {step === "email" && (
              <div className={extra.group}>
                <p className={extra.label}>
                  Nhập email hoặc tên đăng nhập để lấy lại mật khẩu
                </p>
                <div
                  className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
                >
                  <div className={styles.field}>
                    <span className={styles.fieldIcon}>
                      <img
                        className={styles.iconDesktop}
                        src={mailIcon}
                        alt=""
                      />
                      <img
                        className={styles.iconApp}
                        src={mailOrangeIcon}
                        alt=""
                      />
                    </span>
                    <Input
                      className={styles.authInput}
                      name="email"
                      autoComplete="username"
                      value={email}
                      onChange={setEmail}
                      placeholder="Email hoặc tên đăng nhập"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === "code" && (
              <div className={extra.group}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  <p className={extra.label} style={{ margin: 0 }}>
                    Mã OTP gửi tới {maskedEmail || "email"} (hiệu lực{" "}
                    {expiresInMinutes} phút)
                  </p>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || loading}
                    onClick={handleResendOtp}
                    style={{
                      background: "none",
                      border: "none",
                      color: resendCooldown > 0 ? "#94a3b8" : "#ff7506",
                      cursor: resendCooldown > 0 ? "not-allowed" : "pointer",
                      fontSize: 12.5,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {resendCooldown > 0
                      ? `Gửi lại OTP (${resendCooldown}s)`
                      : "Gửi lại OTP"}
                  </button>
                </div>
                <div
                  className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
                >
                  <div className={styles.field}>
                    <span className={`${styles.fieldIcon} ${extra.codeIcon}`}>
                      <img src={lockIcon} alt="" />
                    </span>
                    <Input
                      className={styles.authInput}
                      name="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={code}
                      onChange={(v) =>
                        setCode(v.replace(/\D/g, "").slice(0, CODE_LENGTH))
                      }
                      placeholder="Mã xác nhận"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === "totp" && (
              <div className={extra.group}>
                <p className={extra.label}>
                  Nhập mã 6 số từ ứng dụng Authenticator (2FA)
                </p>
                <div
                  className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
                >
                  <div className={styles.field}>
                    <span className={`${styles.fieldIcon} ${extra.codeIcon}`}>
                      <img src={lockIcon} alt="" />
                    </span>
                    <Input
                      className={styles.authInput}
                      name="totpCode"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={totpCode}
                      onChange={(v) =>
                        setTotpCode(v.replace(/\D/g, "").slice(0, CODE_LENGTH))
                      }
                      placeholder="Nhập mã 6 số Authenticator"
                    />
                  </div>
                </div>
                <p style={{ fontSize: 12.5, color: "#64748b", marginTop: 8 }}>
                  Tài khoản đang bật 2FA. Sau khi đổi mật khẩu, 2FA vẫn được giữ
                  nguyên. Nếu mất ứng dụng Authenticator, vui lòng liên hệ Quản
                  trị viên để Reset 2FA.
                </p>
              </div>
            )}

            {step === "reset" && (
              <>
                <div className={extra.group}>
                  <p className={extra.label}>Mật khẩu mới</p>
                  <div
                    className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
                  >
                    <div className={styles.field}>
                      <span className={styles.fieldIcon}>
                        <img
                          className={styles.iconDesktop}
                          src={lockIcon}
                          alt=""
                        />
                        <img
                          className={styles.iconApp}
                          src={lockOrangeIcon}
                          alt=""
                        />
                      </span>
                      <Input
                        className={`${styles.authInput} ${
                          showNewPassword ? "" : styles.masked
                        }`}
                        name="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={setNewPassword}
                        placeholder="Mật khẩu mới"
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={
                          showNewPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                        }
                      >
                        <img
                          src={showNewPassword ? eyeIcon : eyeOffIcon}
                          alt=""
                        />
                      </button>
                    </div>
                  </div>
                </div>

                <div className={extra.group}>
                  <p className={extra.label}>Xác nhận mật khẩu mới</p>
                  <div
                    className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
                  >
                    <div className={styles.field}>
                      <span className={styles.fieldIcon}>
                        <img
                          className={styles.iconDesktop}
                          src={lockIcon}
                          alt=""
                        />
                        <img
                          className={styles.iconApp}
                          src={lockOrangeIcon}
                          alt=""
                        />
                      </span>
                      <Input
                        className={`${styles.authInput} ${
                          showConfirmPassword ? "" : styles.masked
                        }`}
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        placeholder="Nhập lại mật khẩu mới"
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={
                          showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                        }
                      >
                        <img
                          src={showConfirmPassword ? eyeIcon : eyeOffIcon}
                          alt=""
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className={extra.errorSlot}>
              {error && (
                <p className={extra.error} role="alert">
                  <img src={alertCircle} alt="" className={styles.errorIcon} />
                  <span>{error}</span>
                </p>
              )}
            </div>

            <div className={extra.actions}>
              <Button
                type="submit"
                text={buttonText}
                primary={true}
                hover={true}
                loading={loading}
                className={extra.actionBtn}
              />
            </div>

            <div className={extra.backToLoginWrap}>
              <Link className={extra.backToLogin} to="/login">
                Quay lại đăng nhập
              </Link>
            </div>
          </form>
        )}
      </section>

      <section className={styles.right}>
        <img className={styles.illustration} src={illustration} alt="" />
      </section>

      <footer className={styles.copyright}>
        Copyright <span className={styles.copyIcon}>©</span> 2020 Alta Software
      </footer>
    </div>
  );
};

export default ForgotPassword;
