import { useEffect, useMemo, useRef, useState } from "react";
import { useMatches, useNavigate, useParams } from "react-router-dom";
import type { ChangeEvent } from "react";

import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";

import type { AdminAccount as AdminAccountModel } from "../../../types/typesAdminAccount";
import type { Role } from "../../../types/typesRole";
import type { FormMode, UserRouteHandle } from "../../../routers/userRoutes";
import { getRole } from "../../../services/apiRole";
import { ApiStatusError, isAbortError } from "../../../services/apiHelper";
import {
  addAdminAccount,
  checkAdminEmail,
  getAdminAccountByUsername,
  updateAdminAccount,
} from "../../../services/apiAdminAccount";
import { toast } from "../../../utils/toast";

import { formatPhoneInput } from "../../../utils/formatCustomer";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import {
  validateAdminAccount,
  validateAdminAccountField,
  type AdminAccountFormValues as FormValues,
} from "../../../utils/validate/validateAdminAccount";
import type { Errors as FormErrors } from "../../../utils/validate/validateCommon";

import cameraWhite from "../../../assets/icons/camera-white.svg";
import cameraPlus from "../../../assets/icons/u_camera-plus.svg";
import deleteIcon from "../../../assets/icons/material-symbols_delete-outline.svg";
import noAvatar from "../../../assets/images/noAvatar.jpg";
import { formatVietnamDateTime } from "../../../utils/date";

import Input from "../../../components/Input/Input";
import Select from "../../../components/Select/Select";
import Radio from "../../../components/Radio/Radio";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import LoadingState from "../../../components/LoadingState/LoadingState";
import AdminPassword from "./AdminPassword";
import { usePermission } from "../../../hooks/usePermission";
import { useAuth } from "../../../context/AuthContext";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { adminResetTwoFactor } from "../../../services/apiTwoFactor";

import styles from "./AdminForm.module.css";

const ACCOUNT_PATH = "/settings/users/accounts";

const STATUS_OPTIONS = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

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

type AdminFormProps = {
  mode?: FormMode;
};

// Tạo giá trị ban đầu cho form từ tài khoản.
function getInitialValues(account: AdminAccountModel): FormValues {
  return {
    username: account.username ?? "",
    fullName: account.fullName ?? "",
    email: account.email ?? account.username ?? "",
    phone: account.phone ?? "",
    password: "",
    confirmPassword: "",
    roleId: account.roleId === null ? "" : String(account.roleId),
    status: account.isActive ? "active" : "inactive",
  };
}

// Component biểu mẫu thêm mới, xem chi tiết và chỉnh sửa tài khoản quản trị.
function AdminForm({ mode: modeProp }: AdminFormProps = {}) {
  const navigate = useNavigate();
  const goBack = useSafeBack(ACCOUNT_PATH);
  const { hasPermission } = usePermission();
  const { user: currentUser } = useAuth();
  const [showReset2FaModal, setShowReset2FaModal] = useState(false);
  const [resetting2Fa, setResetting2Fa] = useState(false);
  const { id } = useParams();
  const decodedId = id ? decodeURIComponent(id) : undefined;

  const matches = useMatches();
  const currentRoute = matches[matches.length - 1];
  const handle = currentRoute?.handle as UserRouteHandle | undefined;
  const mode: FormMode =
    modeProp ?? handle?.mode ?? (decodedId ? "view" : "create");

  const isCreate = mode === "create";
  const isView = mode === "view";
  const isEdit = mode === "edit";
  const isMobile = useIsMobile();

  const [roles, setRoles] = useState<Role[]>([]);
  const [account, setAccount] = useState<AdminAccountModel | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(!isCreate);
  const [submitting, setSubmitting] = useState(false);
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [savedValues, setSavedValues] = useState<FormValues>(INITIAL_VALUES);
  const [avatar, setAvatar] = useState("");
  const [savedAvatar, setSavedAvatar] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | undefined>();
  const [errors, setErrors] = useState<FormErrors>({});

  // Tải danh sách vai trò từ API qua AbortController.
  useEffect(() => {
    const controller = new AbortController();
    getRole(controller.signal)
      .then(setRoles)
      .catch((err) => {
        if (isAbortError(err)) return;
        console.error("Lỗi lấy danh sách vai trò:", err);
      });
    return () => controller.abort();
  }, []);

  // Tải thông tin tài khoản chi tiết từ API khi xem hoặc chỉnh sửa.
  useEffect(() => {
    if (isCreate) {
      setLoading(false);
      return;
    }
    if (!decodedId) return;

    const controller = new AbortController();
    setLoading(true);

    getAdminAccountByUsername(decodedId, controller.signal)
      .then((data) => {
        const initialAvatar = data.avatar ?? "";
        const acc: AdminAccountModel = {
          id: data.username,
          username: data.username,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          roleId: data.role,
          isActive: data.isActive,
          twoFactorEnabled: Boolean(data.twoFactorEnabled),
          lastAccess: formatVietnamDateTime(data.lastAccess),
          avatar: initialAvatar || undefined,
        };

        setAccount(acc);
        const initialValues = getInitialValues(acc);

        setValues(initialValues);
        setSavedValues(initialValues);
        setAvatar(initialAvatar);
        setSavedAvatar(initialAvatar);
        setErrors({});
      })
      .catch((err) => {
        if (isAbortError(err)) return;
        console.error("Lỗi lấy thông tin tài khoản:", err);
        toast.error("Không thể tải thông tin tài khoản");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [decodedId, isCreate]);

  // Tạo danh sách vai trò theo ID.
  const roleOptions = roles.map((item) => ({
    label: item.name,
    value: String(item.id),
  }));

  // Cập nhật trường và kiểm tra lỗi liên quan qua helper validate dùng chung.
  const updateField = (field: keyof FormValues, rawValue: string) => {
    const value = field === "phone" ? formatPhoneInput(rawValue) : rawValue;
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

    const error = validateAdminAccountField(field, value, nextValues, isCreate);
    setErrors((current) => {
      const next = { ...current };
      if (error) {
        next[field] = error;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  // Kiểm tra và đọc ảnh đại diện được chọn.
  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      setAvatarFile(undefined);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrors((current) => ({
        ...current,
        avatar: "Vui lòng chọn tệp hình ảnh hợp lệ.",
      }));
      return;
    }

    setAvatarFile(file);
    const reader = new FileReader();

    reader.onloadend = () => {
      setAvatar(reader.result as string);
      setErrors((current) => {
        const next = { ...current };
        delete next.avatar;
        return next;
      });
    };

    reader.onerror = () => {
      setErrors((current) => ({
        ...current,
        avatar: "Không thể đọc file ảnh. Vui lòng thử lại.",
      }));
    };

    reader.readAsDataURL(file);
  };

  // Xóa ảnh đại diện đã chọn.
  const handleAvatarRemove = () => {
    setAvatar("");
    setAvatarFile(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setErrors((current) => {
      const next = { ...current };
      delete next.avatar;
      return next;
    });
  };

  // Kiểm tra toàn bộ dữ liệu trước khi lưu qua helper validateAdminAccount.
  const validate = () => {
    const nextErrors = validateAdminAccount(values, isCreate);
    setErrors(nextErrors);
    return nextErrors;
  };

  const steps = useMemo(
    () => [
      { key: "account", shortLabel: "Tài khoản", label: "1. Thông tin tài khoản" },
      { key: "role", shortLabel: "Vai trò & Ảnh", label: "2. Vai trò & Ảnh đại diện" },
    ],
    [],
  );

  const getStepForField = (field: string) => {
    if (
      field === "phone" ||
      field === "roleId" ||
      field === "status" ||
      field === "avatar"
    ) {
      return 1;
    }
    return 0;
  };

  const stepper = useMobileStepForm({
    mode,
    steps,
    errors,
    getStepForField,
    validateStep: (stepIndex) => {
      const nextErrors = validateAdminAccount(values, isCreate);
      const stepErrors: FormErrors = {};
      Object.entries(nextErrors).forEach(([key, msg]) => {
        if (msg && getStepForField(key) === stepIndex) {
          stepErrors[key] = msg;
        }
      });
      setErrors((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          if (getStepForField(key) === stepIndex) delete next[key];
        });
        return { ...next, ...stepErrors };
      });
      return Object.keys(stepErrors).length === 0;
    },
  });

  const showMobileStepper = isMobile && !isView;
  const showStep = (stepIndex: number) =>
    !showMobileStepper || stepper.activeStep === stepIndex;

  // Kiểm tra một trường khi di chuyển bằng Enter qua helper validateAdminAccountField.
  const validateField = (field: string, input: HTMLInputElement) => {
    if (input.readOnly || input.disabled) return true;
    const value = values[field as keyof FormValues] ?? "";
    const error = validateAdminAccountField(field, value, values, isCreate);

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

  // Xử lý Enter và phím mũi tên theo helper dùng chung.
  const handleKeyDown = createFormKeyDown({
    validateField,
  });

  // Bắt đầu chỉnh sửa và lưu dữ liệu để có thể hủy.
  const handleEdit = () => {
    setSavedValues({ ...values });
    setSavedAvatar(avatar);
    setErrors({});
    navigate(
      `${ACCOUNT_PATH}/${encodeURIComponent(
        account?.username ?? decodedId ?? "",
      )}/edit`,
    );
  };

  // Hủy chỉnh sửa và khôi phục dữ liệu ban đầu.
  const handleCancelEdit = () => {
    setValues({ ...savedValues });
    setAvatar(savedAvatar);
    setErrors({});
    goBack(
      `${ACCOUNT_PATH}/${encodeURIComponent(
        account?.username ?? decodedId ?? "",
      )}`,
    );
  };

  const baselineValues = isCreate ? INITIAL_VALUES : savedValues;
  const baselineAvatar = isCreate ? "" : savedAvatar;
  const isDirty =
    !isView &&
    (Boolean(avatarFile) ||
      avatar !== baselineAvatar ||
      toFormSnapshot(values) !== toFormSnapshot(baselineValues));
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty,
    onConfirmCancel: () =>
      isEdit ? handleCancelEdit() : goBack(ACCOUNT_PATH),
  });

  // Lưu tài khoản mới qua API hoặc cập nhật tài khoản hiện tại.
  const handleSave = async () => {
    if (submitting) return;
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      if (isMobile) stepper.focusFirstErrorStep(nextErrors);
      return;
    }

    if (isCreate) {
      setSubmitting(true);
      try {
        await addAdminAccount({
          username: values.username.trim(),
          password: values.password.trim(),
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          roleId: Number(values.roleId),
          isActive: values.status === "active",
          avatarImage: avatarFile,
        });
        goBack(ACCOUNT_PATH);
      } catch (err) {
        console.error("Lỗi thêm tài khoản:", err);
        if (err instanceof ApiStatusError && (err.status === 400 || err.status === 409)) {
          const msg = err.message;
          const field: keyof FormErrors = /email/i.test(msg)
            ? "email"
            : "username";
          setErrors((prev) => ({ ...prev, [field]: msg }));
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!account) return;

    setSubmitting(true);
    try {
      const trimmedPassword = values.password.trim();
      const updated = await updateAdminAccount(account.username, {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        roleId: Number(values.roleId),
        isActive: values.status === "active",
        ...(trimmedPassword ? { password: trimmedPassword } : {}),
        ...(avatarFile ? { avatarImage: avatarFile } : {}),
      });

      const updatedAvatar =
        updated.avatar || (avatarFile ? avatar : savedAvatar) || "";
      const updatedAccount: AdminAccountModel = {
        id: updated.username || account.username,
        username: updated.username || account.username,
        fullName: updated.fullName || values.fullName.trim(),
        email: updated.email ?? values.email.trim(),
        phone: updated.phone ?? values.phone.trim(),
        roleId: updated.role ?? Number(values.roleId),
        isActive: updated.isActive ?? values.status === "active",
        lastAccess:
          formatVietnamDateTime(updated.lastAccess) || account.lastAccess,
        avatar: updatedAvatar || undefined,
      };

      const nextValues = {
        ...getInitialValues(updatedAccount),
        password: "",
        confirmPassword: "",
      };

      setAccount(updatedAccount);
      setValues(nextValues);
      setSavedValues(nextValues);
      setAvatar(updatedAvatar);
      setSavedAvatar(updatedAvatar);
      setAvatarFile(undefined);
      setErrors({});
      goBack(
        `${ACCOUNT_PATH}/${encodeURIComponent(updatedAccount.username)}`,
      );
    } catch (err) {
      console.error("Lỗi cập nhật tài khoản:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState text="Đang tải thông tin tài khoản..." />;
  }

  if (!isCreate && !account) {
    return (
      <div className="not-found-inner">
        <p className="not-found-message">Không tìm thấy tài khoản.</p>
        <div className="not-found-actions">
          <Button
            text="Quay lại"
            primary={false}
            hover
            onClick={() => goBack(ACCOUNT_PATH)}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={[styles.form, isView ? "mobile-view-cards" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {showMobileStepper && (
        <MobileFormStepper
          steps={stepper.enrichedSteps}
          activeStep={stepper.activeStep}
          maxReachedStep={stepper.maxReachedStep}
          mode={isCreate ? "linear" : "free"}
          onStepChange={stepper.selectStep}
        />
      )}

      <form
        noValidate
        onKeyDown={handleKeyDown}
        onSubmit={(event) => {
          event.preventDefault();
          handleSave();
        }}
      >
        <div className={styles.formGrid}>
          {/* Cột thông tin tài khoản */}
          {showStep(0) && (
          <div className={styles.formColumn}>
            <Input
              name="username"
              label="Tên đăng nhập"
              required={isCreate}
              autoComplete="off"
              value={isCreate ? values.username : (account?.username ?? "")}
              onChange={(value) => updateField("username", value)}
              placeholder={isCreate ? "Nhập tên đăng nhập" : ""}
              error={isCreate ? errors.username : undefined}
              readOnly={!isCreate}
              position="left"
            />

            <Input
              name="fullName"
              label="Tên người dùng"
              required={!isView}
              autoComplete="off"
              value={values.fullName}
              onChange={(value) => updateField("fullName", value)}
              placeholder={!isView ? "Nhập tên người dùng" : ""}
              error={!isView ? errors.fullName : undefined}
              readOnly={isView}
              position="left"
            />

            <div
              onBlur={async () => {
                if (isView) return;
                const trimmed = values.email.trim();
                if (!trimmed) return;
                if (
                  trimmed.length > 100 ||
                  /[,;\s<>]/.test(trimmed) ||
                  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
                ) {
                  setErrors((prev) => ({
                    ...prev,
                    email: "Mỗi tài khoản Admin chỉ được phép có 1 địa chỉ email hợp lệ.",
                  }));
                  return;
                }
                try {
                  const res = await checkAdminEmail(
                    trimmed,
                    isEdit ? account?.username : undefined,
                  );
                  if (res && (res.isValidFormat === false || res.available === false)) {
                    setErrors((prev) => ({
                      ...prev,
                      email: res.message || "Email không hợp lệ hoặc đã được sử dụng.",
                    }));
                  }
                } catch {
                  // Bỏ qua nếu môi trường test chưa mock /check-email
                }
              }}
            >
              <Input
                name="email"
                label="Email người dùng"
                type="email"
                required={!isView}
                autoComplete="off"
                value={values.email}
                onChange={(value) => updateField("email", value)}
                placeholder={!isView ? "Nhập email người dùng" : ""}
                error={!isView ? errors.email : undefined}
                readOnly={isView}
                position="left"
              />
            </div>

            {!isView && (
              <>
                <AdminPassword
                  id="admin-password"
                  name="password"
                  label={isCreate ? "Mật khẩu" : "Mật khẩu mới"}
                  required={isCreate}
                  value={values.password}
                  onChange={(value) => updateField("password", value)}
                  placeholder={isCreate ? "Nhập mật khẩu" : "Nhập mật khẩu mới"}
                  error={errors.password}
                />

                <AdminPassword
                  id="admin-confirm-password"
                  name="confirmPassword"
                  label={isCreate ? "Xác nhận mật khẩu" : "Nhập lại mật khẩu"}
                  required={isCreate}
                  value={values.confirmPassword}
                  onChange={(value) => updateField("confirmPassword", value)}
                  placeholder={
                    isCreate
                      ? "Vui lòng xác nhận mật khẩu"
                      : "Nhập lại mật khẩu mới"
                  }
                  error={errors.confirmPassword}
                />
              </>
            )}
          </div>
          )}

          {/* Cột thông tin bổ sung */}
          {showStep(1) && (
          <div className={styles.formColumn}>
            <Input
              name="phone"
              label="Số điện thoại"
              type="tel"
              required={!isView}
              autoComplete="off"
              value={values.phone}
              onChange={(value) => updateField("phone", value)}
              placeholder={!isView ? "Vui lòng nhập số điện thoại" : ""}
              error={!isView ? errors.phone : undefined}
              readOnly={isView}
              position="left"
            />

            <div className={styles.selectGroup}>
              {!isView ? (
                <Select
                  label="Vai trò"
                  required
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
                    roles.find((item) => item.id === Number(values.roleId))
                      ?.name ?? "-"
                  }
                  onChange={() => {}}
                  readOnly
                  position="left"
                />
              )}

              {!isView && errors.roleId && (
                <span className={styles.roleError} role="alert">
                  {errors.roleId}
                </span>
              )}
            </div>

            <div className={styles.statusGroup}>
              {!isView ? (
                <>
                  <Radio
                    label="Trạng thái"
                    required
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

            {isView && (
              <>
                <div className={styles.statusGroup}>
                  <span className={styles.formLabel}>Bảo mật 2FA</span>
                  <div
                    className={styles.statusValue}
                    style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}
                  >
                    <Status
                      status={account?.twoFactorEnabled ? "success" : "warning"}
                      text={account?.twoFactorEnabled ? "Đang bật" : "Đang tắt"}
                    />
                    {account?.twoFactorEnabled &&
                      account.username !== currentUser?.username &&
                      (hasPermission("13.3") || hasPermission("14.3")) && (
                        <button
                          type="button"
                          onClick={() => setShowReset2FaModal(true)}
                          style={{
                            background: "#fff7ed",
                            color: "#ea580c",
                            border: "1px solid #fdba74",
                            borderRadius: 8,
                            padding: "4px 12px",
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Reset 2FA
                        </button>
                      )}
                  </div>
                </div>

                <Input
                  label="Lần truy cập cuối"
                  value={account?.lastAccess || "Chưa truy cập"}
                  onChange={() => {}}
                  readOnly
                  position="left"
                />
              </>
            )}

            {/* Ảnh đại diện */}
            <div className={styles.avatarRow}>
              <span className={styles.formLabel}>Ảnh đại diện</span>

              <div className={styles.uploaderField}>
                {!isView ? (
                  <div className={styles.uploader}>
                    <input
                      ref={fileInputRef}
                      id="admin-avatar"
                      aria-label="Chọn ảnh đại diện"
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
                          src={cameraPlus}
                          alt=""
                        />
                      )}
                    </label>

                    {avatar && (
                      <button
                        type="button"
                        className={styles.uploaderRemove}
                        disabled={submitting}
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
                ) : (
                  <div className={styles.uploader}>
                    <img
                      className={styles.uploaderPreview}
                      src={avatar || noAvatar}
                      alt="Ảnh đại diện"
                    />
                  </div>
                )}

                {!isView && errors.avatar && (
                  <span className={styles.selectError} role="alert">
                    {errors.avatar}
                  </span>
                )}
              </div>
            </div>
          </div>
          )}
        </div>
      </form>

      <div className={`${styles.formActions} mobile-sticky-pill`}>
        {isCreate ? (
          showMobileStepper ? (
            <>
              <Button
                text={stepper.isFirstStep ? "Hủy" : "← Quay lại"}
                primary={false}
                hover
                disabled={submitting}
                onClick={() =>
                  stepper.isFirstStep ? requestCancel() : stepper.goPrev()
                }
              />
              {stepper.isLastStep ? (
                <Button
                  text="Thêm"
                  hover
                  loading={submitting}
                  onClick={handleSave}
                />
              ) : (
                <Button
                  text="Tiếp theo →"
                  hover
                  onClick={() => stepper.goNext()}
                />
              )}
            </>
          ) : (
            <>
              <Button
                text="Hủy"
                primary={false}
                hover
                disabled={submitting}
                onClick={requestCancel}
              />
              <Button
                text="Thêm"
                hover
                loading={submitting}
                onClick={handleSave}
              />
            </>
          )
        ) : isEdit ? (
          <>
            <Button
              text="Hủy"
              primary={false}
              hover
              disabled={submitting}
              onClick={requestCancel}
            />
            <Button
              text="Lưu"
              hover
              loading={submitting}
              onClick={handleSave}
            />
          </>
        ) : (
          <>
            <Button
              text="Đóng"
              primary={false}
              hover
              onClick={() => goBack(ACCOUNT_PATH)}
            />
            {hasPermission("14.3") && (
              <Button text="Chỉnh sửa" hover onClick={handleEdit} />
            )}
          </>
        )}
      </div>
      {cancelModal}
      <ConfirmModal
        open={showReset2FaModal}
        type="warning"
        message={`Bạn có chắc chắn muốn đặt lại 2FA cho tài khoản "${account?.username ?? ""}" không?`}
        onCancel={() => {
          if (!resetting2Fa) setShowReset2FaModal(false);
        }}
        onConfirm={async () => {
          if (!account || resetting2Fa) return;
          setResetting2Fa(true);
          try {
            await adminResetTwoFactor(account.username);
            setAccount((prev) =>
              prev ? { ...prev, twoFactorEnabled: false } : prev,
            );
            toast.success(`Đã đặt lại 2FA cho ${account.username}.`);
            setShowReset2FaModal(false);
          } catch {
            toast.error("Không thể đặt lại 2FA.");
          } finally {
            setResetting2Fa(false);
          }
        }}
        loading={resetting2Fa}
      />
    </div>
  );
}

export default AdminForm;
