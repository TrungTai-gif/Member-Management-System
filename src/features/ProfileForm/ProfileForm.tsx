import React, { useEffect, useRef, useState } from "react";
import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import noAvatar from "../../assets/images/noAvatar.jpg";
import cameraIcon from "../../assets/icons/profile-camera.svg";
import styles from "../../pages/Profile/Profile.module.css";
import inputStyles from "../../components/Input/Input.module.css";
import { useAuth } from "../../context/AuthContext";
import { useUnsavedCancel, toFormSnapshot } from "../../hooks/useUnsavedCancel";
import { getMyProfile, updateMyProfile } from "../../services/apiAuth";
import { isAbortError } from "../../services/apiHelper";
import { toast } from "../../utils/toast";
import {
  validatePhone,
  validatePassword,
} from "../../utils/validate/validateCommon";

type ProfileData = {
  name: string;
  username: string;
  phone: string;
  email: string;
  roleId?: number | null;
  role: string;
  isActive?: boolean;
};

type ProfileFormProps = {
  isEditing: boolean;
  onCancel: () => void;
  onSave: () => void;
};

type ProfileErrors = Partial<Record<"name" | "phone" | "password", string>>;

const EMPTY_PROFILE: ProfileData = {
  name: "",
  username: "",
  phone: "",
  email: "",
  roleId: null,
  role: "",
  isActive: undefined,
};

const ProfileForm: React.FC<ProfileFormProps> = ({
  isEditing,
  onCancel,
  onSave,
}) => {
  const { user, updateUser } = useAuth();
  const [savedData, setSavedData] = useState<ProfileData>(() => ({
    ...EMPTY_PROFILE,
    name: user?.fullName ?? "",
    username: user?.username ?? "",
    email: user?.username ?? "",
    role: user?.roleName ?? "",
  }));
  const [formData, setFormData] = useState<ProfileData>(() => ({
    ...EMPTY_PROFILE,
    name: user?.fullName ?? "",
    username: user?.username ?? "",
    email: user?.username ?? "",
    role: user?.roleName ?? "",
  }));
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || noAvatar);
  const [savedAvatar, setSavedAvatar] = useState(user?.avatar || noAvatar);
  const [avatarFile, setAvatarFile] = useState<File | undefined>();
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // Tải thông tin hồ sơ người dùng đang đăng nhập qua AdminAccountService (/api/AdminAccount/byusername/{username}).
    const targetUsername = user?.username?.trim();
    if (!targetUsername) return;
    const controller = new AbortController();
    getMyProfile(targetUsername, controller.signal)
      .then((profile) => {
        if (controller.signal.aborted) return;
        const loaded: ProfileData = {
          name: profile.fullName || user?.fullName || "",
          username: profile.username || targetUsername,
          phone: profile.phone || "",
          email: profile.email || profile.username || targetUsername,
          roleId: profile.roleId ?? null,
          role: profile.roleName || user?.roleName || "",
          isActive: profile.isActive,
        };
        setSavedData(loaded);
        setFormData(loaded);
        const resolvedAvatar = profile.avatar || noAvatar;
        setAvatarUrl(resolvedAvatar);
        setSavedAvatar(resolvedAvatar);
        updateUser({
          fullName: loaded.name,
          ...(loaded.username ? { username: loaded.username } : {}),
          ...(loaded.role ? { roleName: loaded.role } : {}),
          ...(profile.avatar !== undefined ? { avatar: profile.avatar } : {}),
        });
      })
      .catch((err) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        console.error("Không thể tải hồ sơ cá nhân:", err);
        toast.error("Không thể tải hồ sơ cá nhân. Vui lòng thử lại!");
      });

    return () => controller.abort();
  }, [user?.fullName, user?.username, user?.roleName, updateUser]);

  // Cập nhật giá trị từng thông tin
  const handleChange = (field: keyof ProfileData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };
  // Hủy chỉnh sửa và khôi phục dữ liệu đã lưu
  const handleCancel = () => {
    setFormData({ ...savedData });
    setAvatarUrl(savedAvatar);
    setAvatarFile(undefined);
    setErrors({});
    setNewPassword("");
    setShowPassword(false);
    onCancel();
  };
  const isDirty =
    isEditing &&
    (Boolean(avatarFile) ||
      newPassword !== "" ||
      avatarUrl !== savedAvatar ||
      toFormSnapshot(formData) !== toFormSnapshot(savedData));
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty,
    onConfirmCancel: handleCancel,
  });
  // Lưu thông tin và ảnh đại diện qua AdminAccountService (/api/AdminAccount/{username}).
  const handleSave = async () => {
    if (submitting) return;
    const nextErrors: ProfileErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Vui lòng nhập tên người dùng.";
    }

    if (!formData.phone) {
      nextErrors.phone = "Vui lòng nhập số điện thoại.";
    } else {
      const phoneError = validatePhone(formData.phone);
      if (phoneError) nextErrors.phone = phoneError;
    }

    if (newPassword.trim()) {
      const passwordError = validatePassword(newPassword, 8);
      if (passwordError) nextErrors.password = passwordError;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const updated = await updateMyProfile({
        username: formData.username || user?.username || "",
        fullName: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        roleId: savedData.roleId,
        isActive: savedData.isActive,
        ...(newPassword.trim() ? { newPassword } : {}),
        ...(avatarFile ? { avatarImage: avatarFile } : {}),
      });
      const nextData: ProfileData = {
        ...formData,
        name: updated.fullName || formData.name.trim(),
        phone: updated.phone ?? formData.phone.trim(),
      };
      setSavedData(nextData);
      setFormData(nextData);
      const resolvedAvatar =
        updated.avatar || (avatarFile ? avatarUrl : savedAvatar) || noAvatar;
      setAvatarUrl(resolvedAvatar);
      setSavedAvatar(resolvedAvatar);
      setAvatarFile(undefined);
      setNewPassword("");
      setShowPassword(false);
      updateUser({
        fullName: nextData.name,
        avatar:
          updated.avatar ??
          (resolvedAvatar !== noAvatar ? resolvedAvatar : null),
      });
      onSave();
    } catch (err) {
      console.error("Cập nhật hồ sơ thất bại:", err);
    } finally {
      setSubmitting(false);
    }
  };
  // Thay đổi ảnh đại diện
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file || !file.type.startsWith("image/")) {
      return;
    }

    setAvatarFile(file);
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  return (
    <div
      className={[
        styles["profile-form"],
        "mobile-form-surface",
        !isEditing ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles["profile-form-avatar"]}>
        <div className={styles["profile-form-avatar-wrap"]}>
          <button
            type="button"
            className={styles["profile-avatar-preview-trigger"]}
            aria-label="Xem ảnh đại diện"
            onClick={() => avatarDialogRef.current?.showModal()}
          >
            <img
              src={avatarUrl}
              alt="Ảnh đại diện"
              className={styles["profile-form-avatar-image"]}
            />
          </button>

          <button
            type="button"
            className={styles["profile-form-camera"]}
            aria-label="Thay đổi ảnh đại diện"
            disabled={!isEditing || submitting}
            onClick={() => fileInputRef.current?.click()}
          >
            <img src={cameraIcon} alt="" />
          </button>

          <input
            id="profile-avatar-upload"
            name="avatar"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleAvatarChange}
          />
        </div>

        <span className={styles["profile-form-avatar-name"]}>
          {formData.name}
        </span>
      </div>

      <div className={styles["profile-form-fields"]}>
        <div className={styles["profile-form-field"]}>
          <Input
            label="Tên người dùng"
            name="fullName"
            autoComplete="name"
            position="top"
            value={formData.name}
            onChange={(value) => {
              handleChange("name", value);
              setErrors((current) => ({ ...current, name: undefined }));
            }}
            error={errors.name}
            required={isEditing}
            readOnly={!isEditing}
          />
        </div>

        <div className={styles["profile-form-field"]}>
          <Input
            label="Tên đăng nhập"
            name="username"
            autoComplete="username"
            position="top"
            value={formData.username}
            onChange={() => {}}
            readOnly
          />
        </div>

        <div className={styles["profile-form-field"]}>
          <Input
            label="Số điện thoại"
            name="phone"
            autoComplete="tel"
            position="top"
            value={formData.phone}
            type="tel"
            onChange={(value) => {
              handleChange("phone", value.replace(/[^0-9]/g, "").slice(0, 10));
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
            error={errors.phone}
            required={isEditing}
            readOnly={!isEditing}
          />
        </div>

        <div className={styles["profile-form-field"]}>
          <label
            className={styles["profile-form-label"]}
            htmlFor="profile-password"
          >
            Mật khẩu
          </label>

          <div className={styles["profile-form-password"]}>
            <input
              id="profile-password"
              name="newPassword"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "profile-password-error" : undefined
              }
              type={showPassword ? "text" : "password"}
              value={isEditing ? newPassword : "********"}
              placeholder={isEditing ? "Nhập mật khẩu mới (nếu đổi)" : ""}
              readOnly={!isEditing}
              onChange={(event) => {
                if (isEditing) {
                  setNewPassword(event.target.value);
                  setErrors((current) => ({ ...current, password: undefined }));
                }
              }}
              autoComplete="new-password"
            />

            <button
              type="button"
              className={styles["profile-form-eye"]}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              disabled={!isEditing}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              ) : (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 3l18 18" />
                  <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6 0 10 7 10 7a16 16 0 0 1-3.1 3.6" />
                  <path d="M6.2 6.2C3.7 8.1 2 12 2 12s4 7 10 7c1.6 0 3-.5 4.3-1.2" />
                  <path d="M10 10a3 3 0 0 0 4 4" />
                </svg>
              )}
            </button>
          </div>
          {errors.password && (
            <span
              id="profile-password-error"
              className={inputStyles["input-error-message"]}
              role="alert"
            >
              {errors.password}
            </span>
          )}
        </div>

        <div
          className={`${styles["profile-form-field"]} ${styles["profile-form-field-full"]}`}
        >
          <Input
            label="Email"
            name="email"
            autoComplete="email"
            position="top"
            value={formData.email}
            onChange={() => {}}
            readOnly
          />
        </div>

        <div
          className={`${styles["profile-form-field"]} ${styles["profile-form-field-full"]}`}
        >
          <Input
            label="Vai trò"
            name="role"
            autoComplete="off"
            position="top"
            value={formData.role}
            onChange={() => {}}
            readOnly
          />
        </div>
      </div>

      <dialog
        ref={avatarDialogRef}
        className={styles["profile-avatar-dialog"]}
        aria-label="Xem ảnh đại diện"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
      >
        <button
          type="button"
          className={styles["profile-avatar-dialog-close"]}
          aria-label="Đóng ảnh"
          onClick={() => avatarDialogRef.current?.close()}
        >
          ×
        </button>
        <img src={avatarUrl} alt="Ảnh đại diện phóng lớn" />
      </dialog>

      {isEditing && (
        <div
          className={`${styles["profile-form-actions"]} mobile-sticky-pill`}
        >
          <Button
            text="Hủy"
            primary={false}
            disabled={submitting}
            onClick={requestCancel}
          />
          <Button
            text="Lưu"
            primary
            loading={submitting}
            onClick={handleSave}
          />
        </div>
      )}
      {cancelModal}
    </div>
  );
};

export default ProfileForm;
