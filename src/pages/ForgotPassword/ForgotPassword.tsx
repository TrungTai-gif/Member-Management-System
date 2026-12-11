import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "../../layouts/LoginScreen/LoginScreen.module.css";
import extra from "./ForgotPassword.module.css";
import DecorativeBackground from "../../components/DecorativeBackground/DecorativeBackground";
import {
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "../../services/apiAuth";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import { ApiStatusError } from "../../services/apiHelper";

import logo from "../../assets/images/Logo.svg";
import illustration from "../../assets/images/Login-illustration.svg";
import mailIcon from "../../assets/icons/Mail.svg";
import mailOrangeIcon from "../../assets/icons/MailOrange.svg";
import lockIcon from "../../assets/icons/Lock.svg";
import lockOrangeIcon from "../../assets/icons/LockOrange.svg";
import arrowBackIos from "../../assets/icons/ArrowBackIos.svg";
import eyeIcon from "../../assets/icons/Eye.svg";
import eyeOffIcon from "../../assets/icons/EyeOff.svg";
import alertCircle from "../../assets/icons/AlertCircle.svg";

type Step = "email" | "code" | "reset" | "done";

const MIN_PASSWORD_LENGTH = 8;
const CODE_LENGTH = 6;
const SERVER_DOWN = "Không thể kết nối máy chủ. Vui lòng thử lại sau.";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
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
    if (step === "reset") {
      setStep("code");
      return;
    }
    goToLogin();
  };

  useEffect(() => {
    formRef.current?.querySelector("input")?.focus();
  }, [step]);

  const run = async (task: () => Promise<void>, next: Step) => {
    setLoading(true);
    try {
      await task();
      setStep(next);
    } catch (err) {
      setError(err instanceof ApiStatusError ? err.message : SERVER_DOWN);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (step === "email") {
      if (!email.trim()) return setError("Vui lòng nhập email");
      if (!EMAIL_REGEX.test(email.trim()))
        return setError("Email không hợp lệ");
      run(() => requestPasswordReset(email), "code");
      return;
    }

    if (step === "code") {
      if (!code.trim()) return setError("Vui lòng nhập mã xác nhận");
      if (code.trim().length < CODE_LENGTH)
        return setError(`Mã xác nhận gồm ${CODE_LENGTH} chữ số`);
      run(() => verifyResetCode(email, code), "reset");
      return;
    }

    if (step === "reset") {
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return setError(
          `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự`,
        );
      }
      if (newPassword !== confirmPassword) {
        return setError("Mật khẩu nhập lại không khớp");
      }
      run(() => resetPassword(email, code, newPassword), "done");
    }
  };

  const buttonText = {
    email: "Tiếp theo",
    code: "Tiếp theo",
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
        <img className={styles.logo} src={logo} alt="HCA - Hội Tin học TP.HCM" />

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
                  Nhập thông tin email để lấy lại mật khẩu mới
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
                      autoComplete="email"
                      value={email}
                      onChange={setEmail}
                      placeholder="Email"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === "code" && (
              <div className={extra.group}>
                <p className={extra.label}>Nhập mã xác nhận</p>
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
