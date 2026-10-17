import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../../layouts/LoginScreen/LoginScreen.module.css";
import extra from "./ForgotPassword.module.css";
import {
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "../../services/authService";
import Button from "../../components/Button/Button";

import logo from "../../assets/images/Logo.svg";
import illustration from "../../assets/images/Login-illustration.svg";
import mailIcon from "../../assets/icons/Mail.svg";
import lockIcon from "../../assets/icons/Lock.svg";
import eyeIcon from "../../assets/icons/Eye.svg";
import eyeOffIcon from "../../assets/icons/EyeOff.svg";
import alertCircle from "../../assets/icons/AlertCircle.svg";

type Step = "email" | "code" | "reset" | "done";

const MIN_PASSWORD_LENGTH = 6;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const navigate = useNavigate();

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

  const run = async (task: () => Promise<void>, next: Step) => {
    setLoading(true);
    try {
      await task();
      setStep(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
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
    email: loading ? "Đang gửi mã..." : "Tiếp theo",
    code: loading ? "Đang kiểm tra..." : "Tiếp theo",
    reset: loading ? "Đang lưu..." : "Lưu",
    done: "",
  }[step];

  return (
    <div className={styles.page}>
      <section className={styles.left}>
        <img className={styles.logo} src={logo} alt="Logo" />

        <h1 className={styles.title}>Quên mật khẩu</h1>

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
          <form className={styles.form} onSubmit={handleSubmit}>
            {step === "email" && (
              <div className={extra.group}>
                <p className={extra.label}>
                  Nhập thông tin email để lấy lại mật khẩu mới
                </p>
                <div className={styles.fields}>
                  <label className={styles.field}>
                    <span className={styles.fieldIcon}>
                      <img src={mailIcon} alt="" />
                    </span>
                    <input
                      className={styles.input}
                      type="email"
                      placeholder="Email"
                      autoComplete="email"
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}

            {step === "code" && (
              <div className={extra.group}>
                <p className={extra.label}>Nhập mã xác nhận</p>
                <div className={styles.fields}>
                  <label className={styles.field}>
                    <span className={styles.fieldIcon}>
                      <img src={lockIcon} alt="" />
                    </span>
                    <input
                      className={styles.input}
                      type="text"
                      inputMode="numeric"
                      placeholder="Mã xác nhận"
                      autoComplete="one-time-code"
                      maxLength={6}
                      autoFocus
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.replace(/\D/g, ""))
                      }
                    />
                  </label>
                </div>
              </div>
            )}

            {step === "reset" && (
              <>
                <div className={extra.group}>
                  <p className={extra.label}>Mật khẩu mới</p>
                  <div className={styles.fields}>
                    <label className={styles.field}>
                      <span className={styles.fieldIcon}>
                        <img src={lockIcon} alt="" />
                      </span>
                      <input
                        className={styles.input}
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Mật khẩu mới"
                        autoComplete="new-password"
                        autoFocus
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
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
                    </label>
                  </div>
                </div>

                <div className={extra.group}>
                  <p className={extra.label}>Xác nhận mật khẩu mới</p>
                  <div className={styles.fields}>
                    <label className={styles.field}>
                      <span className={styles.fieldIcon}>
                        <img src={lockIcon} alt="" />
                      </span>
                      <input
                        className={styles.input}
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Nhập lại mật khẩu mới"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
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
                    </label>
                  </div>
                </div>
              </>
            )}

            {error && (
              <p className={styles.error} role="alert">
                <img src={alertCircle} alt="" className={styles.errorIcon} />
                <span>{error}</span>
              </p>
            )}

            <div className={extra.actions}>
              <Button
                text={buttonText}
                primary={true}
                hover={true}
                className={extra.actionBtn}
              />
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
