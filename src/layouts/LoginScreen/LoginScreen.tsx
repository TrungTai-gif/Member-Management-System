import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./LoginScreen.module.css";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";

import logo from "../../assets/images/Logo.svg";
import illustration from "../../assets/images/Login-illustration.svg";
import mailIcon from "../../assets/icons/Mail.svg";
import lockIcon from "../../assets/icons/Lock.svg";
import eyeIcon from "../../assets/icons/Eye.svg";
import eyeOffIcon from "../../assets/icons/EyeOff.svg";
import alertCircle from "../../assets/icons/AlertCircle.svg";
import loginApi from "../../services/apiLogin";
import { handleFormEnter } from "../../utils/handleFormEnter";
import Checkbox from "../../components/Checkbox/Checkbox";
import { useAuth } from "../../context/AuthContext";

const emailRegex =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const LoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [allowShowPassword, setAllowShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const navigate = useNavigate();

  const handleLogin = async (e: any) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Vui lòng nhập email và mật khẩu");
      return;
    }
    if (!emailRegex.test(email.trim())) {
      setError("Địa chỉ email không đúng định dạng.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      // await new Promise((resolve) => setTimeout(resolve, 2000));
      const authData = await loginApi(email, password);
      // console.log(accessToken);
      if (!authData || !authData.token) {
        setError("Email hoặc mật khẩu không chính xác.");
        return;
      }
      login(authData);
      navigate("/", { replace: true });
    } catch (err) {
      setError("Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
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
      <section className={styles.left}>
        <img className={styles.logo} src={logo} alt="Logo" />
        <h1 className="h1">Đăng nhập</h1>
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
                <img src={mailIcon} alt="" />
              </span>
              <Input
                className={styles.authInput}
                value={email}
                onChange={setEmail}
                placeholder="Email"
                type="email"
              />
            </div>

            <div className={styles.field}>
              <span className={styles.fieldIcon}>
                <img src={lockIcon} alt="" />
              </span>
              <Input
                className={`${styles.authInput} ${
                  showPassword ? "" : styles.masked
                }`}
                value={password}
                onChange={setPassword}
                onKeyDown={handleShowPassword}
                placeholder="Mật khẩu"
                type={showPassword ? "text" : "password"}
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

          {error && (
            <p className={styles.error} role="alert">
              <img src={alertCircle} alt="" className={styles.errorIcon} />
              <span>{error}</span>
            </p>
          )}

          <div className={styles.options}>
            {/* <label className={styles.remember}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Ghi nhớ mật khẩu</span>
            </label> */}
            <Checkbox
              className={styles.checkbox}
              label="Ghi nhớ mật khẩu"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <Link className={styles.forgot} to="/forgot-password">
              Quên mật khẩu?
            </Link>
          </div>

          <div className={styles.submitWrapper}>
            <Button
              type="submit"
              text={loading ? "Đang đăng nhập..." : "Đăng nhập"}
              primary={true}
              hover={true}
              className={styles.submit}
              disabled={loading}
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
