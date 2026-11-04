import { useEffect, useRef, useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import type { ChangeEvent } from "react";

import type { UserPageContext } from "../User";
import type { AdminAccount as AdminAccountModel } from "../../../types/typesAdminAccount";

import { formatPhoneInput } from "../../../utils/formatCustomer";
import { createFormKeyDown } from "../../../utils/handleFormEnter";

import cameraWhite from "../../../assets/icons/camera-white.svg";
import deleteIcon from "../../../assets/icons/material-symbols_delete-outline.svg";

import Input from "../../../components/Input/Input";
import Select from "../../../components/Select/Select";
import Radio from "../../../components/Radio/Radio";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import AdminPassword from "./AdminPassword";

import styles from "./AdminForm.module.css";

const ACCOUNT_PATH = "/settings/users/accounts";

const STATUS_OPTIONS = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9,10}$/;

type FormValues = {
  username: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: string;
  status: string;
};

type FormErrors = Partial<Record<keyof FormValues | "avatar", string>>;

const INITIAL_VALUES: FormValues = {
  username: "",
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  role: "",
  status: "",
};

// Tao gia tri ban dau tu tai khoan.
function getInitialValues(account: AdminAccountModel): FormValues {
  return {
    username: account.username ?? "",
    fullName: account.fullName ?? "",
    email: account.email ?? "",
    phone: account.phone ?? "",
    password: "",
    confirmPassword: "",
    role: account.role ?? "",
    status: account.isActive ? "active" : "inactive",
  };
}

function AdminForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const { roles, accounts, setAccounts } =
    useOutletContext<UserPageContext>();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Xac dinh che do them, chi tiet hoac chinh sua.
  const creating = !id;
  const editing = creating || location.pathname.endsWith("/edit");

  // Tim tai khoan theo ID tren URL.
  const account = id
    ? accounts.find((item) => item.id === Number(id))
    : undefined;

  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [savedValues, setSavedValues] = useState<FormValues>(INITIAL_VALUES);
  const [avatar, setAvatar] = useState("");
  const [savedAvatar, setSavedAvatar] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const roleOptions = roles.map((item) => ({
    label: item.name,
    value: item.name,
  }));

  // Dong bo du lieu khi mo tai khoan can xem hoac chinh sua.
  useEffect(() => {
    if (creating || !account) return;

    const initialValues = getInitialValues(account);

    setValues(initialValues);
    setSavedValues(initialValues);
    setAvatar(account.avatar ?? "");
    setSavedAvatar(account.avatar ?? "");
    setErrors({});
  }, [account, creating]);

  // Cap nhat truong va kiem tra loi lien quan.
  const updateField = (field: keyof FormValues, rawValue: string) => {
    const value =
      field === "phone" ? formatPhoneInput(rawValue) : rawValue;

    setValues((current) => {
      const nextValues = { ...current, [field]: value };

      setErrors((currentErrors) => {
        const next = { ...currentErrors };

        if (field === "username" && value.trim()) {
          delete next.username;
        }

        if (field === "fullName" && value.trim()) {
          delete next.fullName;
        }

        if (field === "email") {
          if (!value.trim()) {
            next.email = "Vui lòng nhập email người dùng.";
          } else if (!EMAIL_REGEX.test(value.trim())) {
            next.email = "Email không đúng định dạng.";
          } else {
            delete next.email;
          }
        }

        if (field === "phone") {
          if (!value.trim()) {
            next.phone = "Vui lòng nhập số điện thoại.";
          } else if (!PHONE_REGEX.test(value)) {
            next.phone =
              "Số điện thoại phải bắt đầu bằng 0 và gồm 10 hoặc 11 chữ số.";
          } else {
            delete next.phone;
          }
        }

        if (field === "password" || field === "confirmPassword") {
          if (!nextValues.password.trim()) {
            next.password = creating
              ? "Vui lòng nhập mật khẩu."
              : "Vui lòng nhập mật khẩu mới.";
          } else if (nextValues.password.length < 8) {
            next.password = "Mật khẩu phải có ít nhất 8 ký tự.";
          } else {
            delete next.password;
          }

          if (!nextValues.confirmPassword.trim()) {
            next.confirmPassword = creating
              ? "Vui lòng xác nhận mật khẩu."
              : "Vui lòng nhập lại mật khẩu mới.";
          } else if (
            nextValues.password !== nextValues.confirmPassword
          ) {
            next.confirmPassword = creating
              ? "Mật khẩu xác nhận không khớp."
              : "Mật khẩu nhập lại không khớp.";
          } else {
            delete next.confirmPassword;
          }
        }

        if (field === "role" && value) {
          delete next.role;
        }

        if (field === "status" && value) {
          delete next.status;
        }

        return next;
      });

      return nextValues;
    });
  };

  // Kiem tra va doc anh dai dien duoc chon.
  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((current) => ({
        ...current,
        avatar: "Vui lòng chọn file hình ảnh.",
      }));
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setAvatar(String(reader.result ?? ""));

      setErrors((current) => {
        const next = { ...current };
        delete next.avatar;
        return next;
      });
    };

    reader.onerror = () => {
      setErrors((current) => ({
        ...current,
        avatar: "Không thể đọc file hình ảnh.",
      }));
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  // Xoa anh dai dien da chon.
  const handleAvatarRemove = () => {
    setAvatar("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setErrors((current) => {
      const next = { ...current };
      delete next.avatar;
      return next;
    });
  };

  // Kiem tra du lieu truoc khi luu.
  const validate = () => {
    const nextErrors: FormErrors = {};

    if (creating) {
      if (!values.username.trim()) {
        nextErrors.username = "Vui lòng nhập tên đăng nhập.";
      }

      if (!values.fullName.trim()) {
        nextErrors.fullName = "Vui lòng nhập tên người dùng.";
      }
    }

    if (!values.email.trim()) {
      nextErrors.email = "Vui lòng nhập email người dùng.";
    } else if (!EMAIL_REGEX.test(values.email.trim())) {
      nextErrors.email = "Email không đúng định dạng.";
    }

    if (!values.phone.trim()) {
      nextErrors.phone = "Vui lòng nhập số điện thoại.";
    } else if (!PHONE_REGEX.test(values.phone)) {
      nextErrors.phone =
        "Số điện thoại phải bắt đầu bằng 0 và gồm 10 hoặc 11 chữ số.";
    }

    if (!values.password.trim()) {
      nextErrors.password = creating
        ? "Vui lòng nhập mật khẩu."
        : "Vui lòng nhập mật khẩu mới.";
    } else if (values.password.length < 8) {
      nextErrors.password = "Mật khẩu phải có ít nhất 8 ký tự.";
    }

    if (!values.confirmPassword.trim()) {
      nextErrors.confirmPassword = creating
        ? "Vui lòng xác nhận mật khẩu."
        : "Vui lòng nhập lại mật khẩu mới.";
    } else if (values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = creating
        ? "Mật khẩu xác nhận không khớp."
        : "Mật khẩu nhập lại không khớp.";
    }

    if (!values.role) {
      nextErrors.role = "Vui lòng chọn vai trò.";
    }

    if (!values.status) {
      nextErrors.status = "Vui lòng chọn trạng thái.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Kiem tra mot truong khi di chuyen bang Enter.
  const validateField = (field: string, input: HTMLInputElement) => {
    if (input.readOnly || input.disabled) return true;

    let error = "";

    if (field === "username" && creating && !values.username.trim()) {
      error = "Vui lòng nhập tên đăng nhập.";
    } else if (
      field === "fullName" &&
      creating &&
      !values.fullName.trim()
    ) {
      error = "Vui lòng nhập tên người dùng.";
    } else if (field === "email") {
      if (!values.email.trim()) {
        error = "Vui lòng nhập email người dùng.";
      } else if (!EMAIL_REGEX.test(values.email.trim())) {
        error = "Email không đúng định dạng.";
      }
    } else if (field === "phone") {
      if (!values.phone.trim()) {
        error = "Vui lòng nhập số điện thoại.";
      } else if (!PHONE_REGEX.test(values.phone)) {
        error =
          "Số điện thoại phải bắt đầu bằng 0 và gồm 10 hoặc 11 chữ số.";
      }
    } else if (field === "password") {
      if (!values.password.trim()) {
        error = creating
          ? "Vui lòng nhập mật khẩu."
          : "Vui lòng nhập mật khẩu mới.";
      } else if (values.password.length < 8) {
        error = "Mật khẩu phải có ít nhất 8 ký tự.";
      }
    } else if (field === "confirmPassword") {
      if (!values.confirmPassword.trim()) {
        error = creating
          ? "Vui lòng xác nhận mật khẩu."
          : "Vui lòng nhập lại mật khẩu mới.";
      } else if (values.confirmPassword !== values.password) {
        error = creating
          ? "Mật khẩu xác nhận không khớp."
          : "Mật khẩu nhập lại không khớp.";
      }
    }

    setErrors((current) => {
      const next = { ...current };

      if (error) {
        next[field as keyof FormErrors] = error;
      } else {
        delete next[field as keyof FormErrors];
      }

      return next;
    });

    return !error;
  };

  // Xu ly Enter va phim mui ten theo helper dung chung.
  const handleKeyDown = createFormKeyDown({
    validateField,
  });

  // Bat dau chinh sua va luu du lieu de co the huy.
  const handleEdit = () => {
    setSavedValues({ ...values });
    setSavedAvatar(avatar);
    setErrors({});
    navigate(`${ACCOUNT_PATH}/${id}/edit`);
  };

  // Huy chinh sua va khoi phuc du lieu ban dau.
  const handleCancelEdit = () => {
    setValues({ ...savedValues });
    setAvatar(savedAvatar);
    setErrors({});
    navigate(`${ACCOUNT_PATH}/${id}`);
  };

  // Luu tai khoan moi hoac cap nhat tai khoan hien tai.
  const handleSave = () => {
    if (!validate()) return;

    if (creating) {
      const nextId =
        Math.max(0, ...accounts.map((item) => item.id)) + 1;

      const newAccount: AdminAccountModel = {
        id: nextId,
        username: values.username.trim(),
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone,
        role: values.role,
        isActive: values.status === "active",
        lastAccess: "",
        avatar,
      };

      setAccounts((current) => [...current, newAccount]);
      navigate(ACCOUNT_PATH);
      return;
    }

    if (!account) return;

    setAccounts((current) =>
      current.map((item) =>
        item.id === account.id
          ? {
              ...item,
              email: values.email.trim(),
              phone: values.phone,
              role: values.role,
              isActive: values.status === "active",
              avatar,
            }
          : item,
      ),
    );

    const nextValues = {
      ...values,
      password: "",
      confirmPassword: "",
    };

    setValues(nextValues);
    setSavedValues(nextValues);
    setSavedAvatar(avatar);
    setErrors({});
    navigate(`${ACCOUNT_PATH}/${id}`);
  };

  if (!creating && !account) {
    return (
      <div className={styles.notFound}>
        Không tìm thấy tài khoản.
        <Button
          text="Quay lại"
          primary={false}
          hover
          onClick={() => navigate(ACCOUNT_PATH)}
        />
      </div>
    );
  }

  return (
    <div className={styles.form}>
      <form
        noValidate
        onKeyDown={handleKeyDown}
        onSubmit={(event) => {
          event.preventDefault();
          handleSave();
        }}
      >
        <div className={styles.formGrid}>
          {/* Cot thong tin tai khoan */}
          <div className={styles.formColumn}>
            <Input
              name="username"
              label="Tên đăng nhập"
              value={creating ? values.username : account?.username ?? ""}
              onChange={(value) => updateField("username", value)}
              placeholder={creating ? "Nhập tên đăng nhập" : ""}
              error={creating ? errors.username : undefined}
              readOnly={!creating}
              position="left"
            />

            <Input
              name="fullName"
              label="Tên người dùng"
              value={creating ? values.fullName : account?.fullName ?? ""}
              onChange={(value) => updateField("fullName", value)}
              placeholder={creating ? "Nhập tên người dùng" : ""}
              error={creating ? errors.fullName : undefined}
              readOnly={!creating}
              position="left"
            />

            <Input
              name="email"
              label="Email người dùng"
              type="email"
              value={values.email}
              onChange={(value) => updateField("email", value)}
              placeholder={editing ? "Nhập email người dùng" : ""}
              error={editing ? errors.email : undefined}
              readOnly={!editing}
              position="left"
            />

            {editing && (
              <>
                <AdminPassword
                  id="admin-password"
                  name="password"
                  label={creating ? "Mật khẩu" : "Mật khẩu mới"}
                  value={values.password}
                  onChange={(value) => updateField("password", value)}
                  placeholder={
                    creating ? "Nhập mật khẩu" : "Nhập mật khẩu mới"
                  }
                  error={errors.password}
                />

                <AdminPassword
                  id="admin-confirm-password"
                  name="confirmPassword"
                  label={creating ? "Xác nhận mật khẩu" : "Nhập lại mật khẩu"}
                  value={values.confirmPassword}
                  onChange={(value) =>
                    updateField("confirmPassword", value)
                  }
                  placeholder={
                    creating
                      ? "Vui lòng xác nhận mật khẩu"
                      : "Nhập lại mật khẩu mới"
                  }
                  error={errors.confirmPassword}
                />
              </>
            )}
          </div>

          {/* Cot thong tin bo sung */}
          <div className={styles.formColumn}>
            <Input
              name="phone"
              label="Số điện thoại"
              type="tel"
              value={values.phone}
              onChange={(value) => updateField("phone", value)}
              placeholder={editing ? "Vui lòng nhập số điện thoại" : ""}
              error={editing ? errors.phone : undefined}
              readOnly={!editing}
              position="left"
            />

            <div className={styles.selectGroup}>
              {editing ? (
                <Select
                  label="Vai trò"
                  options={roleOptions}
                  value={values.role}
                  onChange={(value) =>
                    updateField("role", String(value ?? ""))
                  }
                  placeholder="Chọn vai trò"
                  className={styles.roleSelect}
                />
              ) : (
                <Input
                  label="Vai trò"
                  value={values.role || "-"}
                  onChange={() => {}}
                  readOnly
                  position="left"
                />
              )}

              {editing && errors.role && (
                <span className={styles.roleError} role="alert">
                  {errors.role}
                </span>
              )}
            </div>

            <div className={styles.statusGroup}>
              {editing ? (
                <>
                  <Radio
                    label="Trạng thái"
                    name="account-status"
                    options={STATUS_OPTIONS}
                    value={values.status}
                    onChange={(value) => updateField("status", value)}
                    className={styles.statusRadio}
                  />

                  {errors.status && (
                    <span className={styles.statusError}             role="alert">
                      {errors.status}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className={styles.formLabel}>Trạng thái</span>
                  <div className={styles.statusValue}>
                    <Status
                      status={values.status === "active" ? "success" : "error"}
                      text={
                        values.status === "active"
                          ? "Đang hoạt động"
                          : "Ngưng hoạt động"
                      }
                    />
                  </div>
                </>
              )}
            </div>

            {/* Anh dai dien */}
            <div className={styles.avatarRow}>
              <span className={styles.formLabel}>Ảnh đại diện</span>

              <div className={styles.uploaderField}>
                {editing ? (
                  <div className={styles.uploader}>
                    <input
                      ref={fileInputRef}
                      id="admin-avatar"
                      className={styles.uploaderInput}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                    />

                    <label
                      className={styles.uploaderFrame}
                      htmlFor="admin-avatar"
                    >
                      {avatar ? (
                        <>
                          <img
                            className={styles.uploaderPreview}
                            src={avatar}
                            alt="Ảnh đại diện đã chọn"
                          />
                          <span
                            className={styles.uploaderOverlay}
                            aria-hidden="true"
                          >
                            <img src={cameraWhite} alt="" />
                          </span>
                        </>
                      ) : (
                        <img
                          className={styles.uploaderIcon}
                          src={cameraWhite}
                          alt=""
                        />
                      )}
                    </label>

                    {avatar && (
                      <button
                        type="button"
                        className={styles.uploaderRemove}
                        onClick={handleAvatarRemove}
                        aria-label="Xóa ảnh đại diện"
                      >
                        <img
                          className={styles.uploaderRemoveIcon}
                          src={deleteIcon}
                          alt=""
                        />
                      </button>
                    )}
                  </div>
                ) : avatar ? (
                  <div className={styles.uploader}>
                    <img
                      className={styles.uploaderPreview}
                      src={avatar}
                      alt="Ảnh đại diện"
                    />
                  </div>
                ) : (
                  <span>-</span>
                )}

                {editing && errors.avatar && (
                  <span className={styles.selectError} role="alert">
                    {errors.avatar}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      <div className={styles.formActions}>
        {creating ? (
          <>
            <Button
              text="Hủy"
              primary={false}
              hover
              onClick={() => navigate(ACCOUNT_PATH)}
            />
            <Button text="Thêm" hover onClick={handleSave} />
          </>
        ) : editing ? (
          <>
            <Button
              text="Hủy"
              primary={false}
              hover
              onClick={handleCancelEdit}
            />
            <Button text="Lưu" hover onClick={handleSave} />
          </>
        ) : (
          <>
            <Button
              text="Đóng"
              primary={false}
              hover
              onClick={() => navigate(ACCOUNT_PATH)}
            />
            <Button text="Chỉnh sửa" hover onClick={handleEdit} />
          </>
        )}
      </div>
    </div>
  );
}

export default AdminForm;