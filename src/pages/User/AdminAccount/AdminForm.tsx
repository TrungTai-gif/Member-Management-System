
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
import {
  checkRequired,
  checkEmail,
  checkPhone,
  checkPassword,
  validateEmail,
  validatePhone,
  validatePassword,
  type Errors,
} from "../../../utils/validate/validateCommon";

import cameraWhite from "../../../assets/icons/camera-white.svg";
import deleteIcon from "../../../assets/icons/material-symbols_delete-outline.svg";

import Input from "../../../components/Input/Input";
import Select from "../../../components/Select/Select";
import Radio from "../../../components/Radio/Radio";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import AdminPassword from "./AdminPassword";
import { usePermission } from "../../../hooks/usePermission";

import styles from "./AdminForm.module.css";

const ACCOUNT_PATH = "/settings/users/accounts";

const STATUS_OPTIONS = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

type FormValues = {
  username: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  roleId: string;
  status: string;
};

type FormErrors = Errors;

const INITIAL_VALUES: FormValues = {
  username: "",
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  roleId: "",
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
    roleId: account.roleId === null ? "" : String(account.roleId),
    status: account.isActive ? "active" : "inactive",
  };
}

function AdminForm() {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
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

  // Tao danh sach vai tro theo ID.
  const roleOptions = roles.map((item) => ({
    label: item.name,
    value: String(item.id),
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

        if (field === "username" || field === "fullName") {
          if (value.trim()) {
            delete next[field];
          } else if (creating) {
            next[field] =
              field === "username"
                ? "Vui lòng nhập tên đăng nhập."
                : "Vui lòng nhập tên người dùng.";
          }
        }

        if (field === "email") {
          if (!value.trim()) {
            next.email = "Vui lòng nhập email người dùng.";
          } else {
            const error = validateEmail(value);

            if (error) next.email = error;
            else delete next.email;
          }
        }

        if (field === "phone") {
          if (!value.trim()) {
            next.phone = "Vui lòng nhập số điện thoại.";
          } else {
            const error = validatePhone(value);

            if (error) next.phone = error;
            else delete next.phone;
          }
        }

        if (field === "password" || field === "confirmPassword") {
          if (!nextValues.password.trim()) {
            next.password = creating
              ? "Vui lòng nhập mật khẩu."
              : "Vui lòng nhập mật khẩu mới.";
          } else {
            const error = validatePassword(nextValues.password, 8);

            if (error) next.password = error;
            else delete next.password;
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

        if (field === "roleId" && value) {
          delete next.roleId;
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
      checkRequired(
        nextErrors,
        "username",
        values.username,
        "Vui lòng nhập tên đăng nhập."
      );

      checkRequired(
        nextErrors,
        "fullName",
        values.fullName,
        "Vui lòng nhập tên người dùng."
      );
    }

    checkRequired(
      nextErrors,
      "email",
      values.email,
      "Vui lòng nhập email người dùng."
    );

    checkRequired(
      nextErrors,
      "phone",
      values.phone,
      "Vui lòng nhập số điện thoại."
    );

    checkRequired(
      nextErrors,
      "password",
      values.password,
      creating ? "Vui lòng nhập mật khẩu." : "Vui lòng nhập mật khẩu mới."
    );

    checkRequired(
      nextErrors,
      "confirmPassword",
      values.confirmPassword,
      creating
        ? "Vui lòng xác nhận mật khẩu."
        : "Vui lòng nhập lại mật khẩu mới."
    );

    checkRequired(
      nextErrors,
      "roleId",
      values.roleId,
      "Vui lòng chọn vai trò."
    );

    checkRequired(
      nextErrors,
      "status",
      values.status,
      "Vui lòng chọn trạng thái."
    );

    if (!nextErrors.email) {
      checkEmail(nextErrors, "email", values.email);
    }

    if (!nextErrors.phone) {
      checkPhone(nextErrors, "phone", values.phone);
    }

    if (!nextErrors.password) {
      checkPassword(nextErrors, "password", values.password, 8);
    }

    if (
      !nextErrors.confirmPassword &&
      values.password !== values.confirmPassword
    ) {
      nextErrors.confirmPassword = creating
        ? "Mật khẩu xác nhận không khớp."
        : "Mật khẩu nhập lại không khớp.";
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
      error = !values.email.trim()
        ? "Vui lòng nhập email người dùng."
        : validateEmail(values.email) ?? "";
    } else if (field === "phone") {
      error = !values.phone.trim()
        ? "Vui lòng nhập số điện thoại."
        : validatePhone(values.phone) ?? "";
    } else if (field === "password") {
      error = !values.password.trim()
        ? creating
          ? "Vui lòng nhập mật khẩu."
          : "Vui lòng nhập mật khẩu mới."
        : validatePassword(values.password, 8) ?? "";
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
        next[field] = error;
      } else {
        delete next[field];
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
        roleId: Number(values.roleId),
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
              roleId: Number(values.roleId),
              isActive: values.status === "active",
              avatar,
            }
          : item
      )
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
                  value={values.roleId}
                  onChange={(value) =>
                    updateField("roleId", String(value ?? ""))
                  }
                  placeholder="Chọn vai trò"
                  className={styles.roleSelect}
                />
              ) : (
                <Input
                  label="Vai trò"
                  value={
                    roles.find(
                      (item) => item.id === Number(values.roleId)
                    )?.name ?? "-"
                  }
                  onChange={() => {}}
                  readOnly
                  position="left"
                />
              )}

              {editing && errors.roleId && (
                <span className={styles.roleError} role="alert">
                  {errors.roleId}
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
                    <span className={styles.statusError} role="alert">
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
            {hasPermission("14.3") && (
              <Button text="Chỉnh sửa" hover onClick={handleEdit} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AdminForm;
