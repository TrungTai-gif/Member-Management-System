import React, { useRef, useState } from "react";
import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import avatar from "../../assets/images/avatar.png";
import cameraIcon from "../../assets/icons/profile-camera.svg";
import styles from "../../pages/Profile/Profile.module.css";
import inputStyles from "../../components/Input/Input.module.css";
import { validatePhone, validatePassword } from "../../utils/validate/validateCommon";

type ProfileData = {
  name: string;
  username: string;
  phone: string;
  email: string;
  role: string;
};

type ProfileFormProps = {
  isEditing: boolean;
  onCancel: () => void;
  onSave: () => void;
};

type ProfileErrors = Partial<Record<"name" | "phone" | "password", string>>;

const initialProfile: ProfileData = {
  name: "Cát Tường",
  username: "tuong.nguyen@alta.edu.vn",
  phone: "0250137008",
  email: "tuong.nguyen@alta.edu.vn",
  role: "Admin",
};

const ProfileForm: React.FC<ProfileFormProps> = ({
  isEditing,
  onCancel,
  onSave,
}) => {
  const [savedData, setSavedData] = useState(initialProfile);
  const [formData, setFormData] = useState(initialProfile);
  const [avatarUrl, setAvatarUrl] = useState(avatar);
  const [savedAvatar, setSavedAvatar] = useState(avatar);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarDialogRef = useRef<HTMLDialogElement>(null);
  // Cập nhật giá trị từng thông tin
  const handleChange = (field: keyof ProfileData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };
  //Hủy chỉnh sửa và khôi phục dữ liệu đã lưu
  const handleCancel = () => {
    setFormData({ ...savedData });
    setAvatarUrl(savedAvatar);
    setErrors({});
    setNewPassword("");
    setShowPassword(false);
    onCancel();
  };
  //Lưu thông tin và ảnh đại diện
  const handleSave = () => {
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

    if (!newPassword.trim()) {
      nextErrors.password = "Vui lòng nhập mật khẩu.";
    } else {
      const passwordError = validatePassword(newPassword, 8);
      if (passwordError) nextErrors.password = passwordError;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const nextData = { ...formData, name: formData.name.trim() };
    setSavedData(nextData);
    setFormData(nextData);
    setSavedAvatar(avatarUrl);
    setNewPassword("");
    setShowPassword(false);
    onSave();
  };
  //thay đổi ảnh đại diện
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file || !file.type.startsWith("image/")) {
      return;
    }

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
    <div className={styles["profile-form"]}>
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
            disabled={!isEditing}
            onClick={() => fileInputRef.current?.click()}
          >
            <img src={cameraIcon} alt="" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleAvatarChange}
          />
        </div>

        <span className={styles["profile-form-avatar-name"]}>{formData.name}</span>
      </div>

      <div className={styles["profile-form-fields"]}>
        <div className={styles["profile-form-field"]}>
          <Input
            label="Tên người dùng"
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
            position="top"
            value={formData.username}
            onChange={() => {}}
            readOnly
          />
        </div>

        <div className={styles["profile-form-field"]}>
          <Input
            label="Số điện thoại"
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
          <label className={styles["profile-form-label"]} htmlFor="profile-password">
            Mật khẩu
          </label>

          <div className={styles["profile-form-password"]}>
            <input
              id="profile-password"
              required={isEditing}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "profile-password-error" : undefined}
              type={showPassword ? "text" : "password"}
              value={isEditing ? newPassword : "********"}
              placeholder={isEditing ? "Nhập mật khẩu mới" : ""}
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
            <span id="profile-password-error" className={inputStyles["input-error-message"]} role="alert">
              {errors.password}
            </span>
          )}
        </div>

        <div className={`${styles["profile-form-field"]} ${styles["profile-form-field-full"]}`}>
          <Input
            label="Email"
            position="top"
            value={formData.email}
            onChange={() => {}}
            readOnly
          />
        </div>

        <div className={`${styles["profile-form-field"]} ${styles["profile-form-field-full"]}`}>
          <Input
            label="Vai trò"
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
        <div className={styles["profile-form-actions"]}>
          <Button text="Hủy" primary={false} onClick={handleCancel} />
          <Button text="Lưu" primary onClick={handleSave} />
        </div>
      )}
    </div>
  );
};

export default ProfileForm;
