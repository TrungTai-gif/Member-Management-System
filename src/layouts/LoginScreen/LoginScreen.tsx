import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./LoginScreen.module.css";
import { AuthUser, login, saveSession } from "../../services/authService";
import Button from "../../components/Button/Button";

import logo from "../../assets/images/Logo.svg";
import illustration from "../../assets/images/Login-illustration.svg";
import mailIcon from "../../assets/icons/Mail.svg";
import lockIcon from "../../assets/icons/Lock.svg";
import eyeIcon from "../../assets/icons/Eye.svg";
import eyeOffIcon from "../../assets/icons/EyeOff.svg";
import alertCircle from "../../assets/icons/AlertCircle.svg";

interface LoginScreenProps {
  onLoginSuccess?: (user: AuthUser) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginScreen = ({ onLoginSuccess }: LoginScreenProps) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Vui lòng nhập email và mật khẩu");
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError("Email không hợp lệ");
      return;
    }

    setLoading(true);
    try {
      const user = await login(email, password);
      saveSession(user, remember);
      onLoginSuccess?.(user);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.left}>
        <img className={styles.logo} src={logo} alt="Logo" />

        <h1 className={styles.title}>Đăng nhập</h1>

        <form className={styles.form} onSubmit={handleSubmit}>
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldIcon}>
                <img src={lockIcon} alt="" />
              </span>
              <input
                className={styles.input}
                type={showPassword ? "text" : "password"}
                placeholder="Mật khẩu"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                <img src={showPassword ? eyeIcon : eyeOffIcon} alt="" />
              </button>
            </label>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              <img src={alertCircle} alt="" className={styles.errorIcon} />
              <span>{error}</span>
            </p>
          )}

          <div className={styles.options}>
            <label className={styles.remember}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Ghi nhớ mật khẩu</span>
            </label>
            <Link className={styles.forgot} to="/forgot-password">
              Quên mật khẩu?
            </Link>
          </div>

          <div className={styles.submitWrapper}>
            <Button
              text={loading ? "Đang đăng nhập..." : "Đăng nhập"}
              primary={true}
              hover={true}
              className={styles.submit}
            />
          </div>
        </form>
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

export default LoginScreen;
