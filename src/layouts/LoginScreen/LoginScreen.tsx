import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import styles from "./LoginScreen.module.css";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import DecorativeBackground from "../../components/DecorativeBackground/DecorativeBackground";

import logoHca from "../../assets/images/LogoHca.png";
import illustrationAlta from "../../assets/images/Login-illustration.svg";
import illustrationHca from "../../assets/images/Login-illustration-hca.svg";
import mailIcon from "../../assets/icons/Mail.svg";
import mailOrangeIcon from "../../assets/icons/MailOrange.svg";
import lockIcon from "../../assets/icons/Lock.svg";
import lockOrangeIcon from "../../assets/icons/LockOrange.svg";
import eyeIcon from "../../assets/icons/Eye.svg";
import eyeOffIcon from "../../assets/icons/EyeOff.svg";
import alertCircle from "../../assets/icons/AlertCircle.svg";
import loginApi from "../../services/apiLogin";
import { verifyTwoFactorLogin } from "../../services/apiTwoFactor";
import { ApiStatusError } from "../../services/apiHelper";
import { handleFormEnter } from "../../utils/handleFormEnter";
import { AuthLoading } from "../../components/Guard/ProtectedRoute";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const LoginScreen = () => {
  const { theme } = useTheme();
  const illustration = theme === "hca" ? illustrationHca : illustrationAlta;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [allowShowPassword, setAllowShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [twoFactorTempToken, setTwoFactorTempToken] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();

  const navigate = useNavigate();

  if (authLoading) {
    return <AuthLoading />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async (e: any) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Vui lòng nhập tên đăng nhập và mật khẩu.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const authData = await loginApi(email.trim(), password);
      if (!authData) {
        setError("Tên đăng nhập hoặc mật khẩu không chính xác.");
        return;
      }
      if (authData.requiresTwoFactor && authData.tempToken) {
        setTwoFactorTempToken(authData.tempToken);
        setOtpCode("");
        setError("");
        return;
      }
      login(authData);
      navigate("/", { replace: true });
    } catch (err) {
      if (
        err instanceof ApiStatusError &&
        [400, 401, 403, 404, 422].includes(err.status)
      ) {
        setError("Tên đăng nhập hoặc mật khẩu không chính xác.");
        return;
      }
      setError("Không thể kết nối máy chủ. Vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTwoFactor = async (e: any) => {
    e.preventDefault();
    const trimmedCode = otpCode.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setError("Vui lòng nhập đủ 6 chữ số từ ứng dụng Authenticator.");
      return;
    }
    if (!twoFactorTempToken) return;
    setError("");
    setLoading(true);
    try {
      const verified = await verifyTwoFactorLogin(twoFactorTempToken, trimmedCode);
      login({
        ...verified,
        username: verified.username || email.trim(),
      });
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiStatusError) {
        setError(err.message);
        return;
      }
      setError("Không thể xác thực mã OTP. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setTwoFactorTempToken(null);
    setOtpCode("");
    setError("");
  };
  //handleShowPassword
  const handleShowPassword = (e: any) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      setShowPassword(false);
      setAllowShowPassword(false);
      return;
    }
    if ((e.key.length === 1 || e.key === "Process") && password.length === 0) {
      setAllowShowPassword(true);
    }
  };

  return (
    <div className={styles.page}>
      <DecorativeBackground variant="auth" />
      <section className={styles.left}>
        <img
          className={styles.logo}
          src={logoHca}
          alt="Hội Tin học TP.HCM (HCA)"
        />
        <h1 className={`h1 ${styles.heading}`}>
          {twoFactorTempToken ? "Xác thực 2 bước" : "Đăng nhập"}
        </h1>
        {twoFactorTempToken ? (
          <form
            className={styles.form}
            onSubmit={handleVerifyTwoFactor}
            onKeyDown={handleFormEnter}
          >
            <div
              className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
            >
              <div className={styles.field}>
                <span className={styles.fieldIcon}>
                  <img className={styles.iconDesktop} src={lockIcon} alt="" />
                  <img className={styles.iconApp} src={lockOrangeIcon} alt="" />
                </span>
                <Input
                  className={styles.authInput}
                  name="otpCode"
                  value={otpCode}
                  onChange={(val) => setOtpCode(val.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Nhập mã 6 số Authenticator"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
              </div>
            </div>

            <div className={styles.options}>
              {error && (
                <p className={styles.error} role="alert">
                  <img src={alertCircle} alt="" className={styles.errorIcon} />
                  <span>{error}</span>
                </p>
              )}
              <button
                type="button"
                className={styles.forgot}
                onClick={handleBackToLogin}
                style={{ background: "none", border: "none", cursor: "pointer" }}
              >
                Quay lại đăng nhập
              </button>
            </div>

            <div className={styles.submitWrapper}>
              <Button
                type="submit"
                text="Xác nhận OTP"
                primary={true}
                hover={true}
                className={styles.submit}
                loading={loading}
              />
            </div>
          </form>
        ) : (
        <form
          className={styles.form}
          onSubmit={handleLogin}
          onKeyDown={handleFormEnter}
        >
          <div
            className={`${styles.fields} ${error ? styles.fieldsError : ""}`}
          >
            <div className={styles.field}>
              <span className={styles.fieldIcon}>
                <img className={styles.iconDesktop} src={mailIcon} alt="" />
                <img className={styles.iconApp} src={mailOrangeIcon} alt="" />
              </span>
              <Input
                className={styles.authInput}
                name="username"
                value={email}
                onChange={setEmail}
                placeholder="Tên đăng nhập"
                type="text"
                autoComplete="username"
              />
            </div>

            <div className={styles.field}>
              <span className={styles.fieldIcon}>
                <img className={styles.iconDesktop} src={lockIcon} alt="" />
                <img className={styles.iconApp} src={lockOrangeIcon} alt="" />
              </span>
              <Input
                className={`${styles.authInput} ${
                  showPassword ? "" : styles.masked
                }`}
                name="password"
                value={password}
                onChange={setPassword}
                onKeyDown={handleShowPassword}
                placeholder="Mật khẩu"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
              />
              {allowShowPassword && password.length > 0 && (
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  <img src={showPassword ? eyeIcon : eyeOffIcon} alt="" />
                </button>
              )}
            </div>
          </div>

          <div className={styles.options}>
            {error && (
              <p className={styles.error} role="alert">
                <img src={alertCircle} alt="" className={styles.errorIcon} />
                <span>{error}</span>
              </p>
            )}
            <Link className={styles.forgot} to="/forgot-password">
              Quên mật khẩu?
            </Link>
          </div>

          <div className={styles.submitWrapper}>
            <Button
              type="submit"
              text="Đăng nhập"
              primary={true}
              hover={true}
              className={styles.submit}
              loading={loading}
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

export default LoginScreen;
