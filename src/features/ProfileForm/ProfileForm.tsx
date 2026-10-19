import React, { useRef, useState } from "react";
import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import avatar from "../../assets/images/avatar.png";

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

const initialProfile: ProfileData = {
  name: "Cát Tường",
  username: "tuong.nguyen@alta.edu.vn",
  phone: "+84 250 137 008",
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (field: keyof ProfileData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleCancel = () => {
    setFormData({ ...savedData });
    setAvatarUrl(savedAvatar);
    onCancel();
  };

  const handleSave = () => {
    setSavedData({ ...formData });
    setSavedAvatar(avatarUrl);
    onSave();
  };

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
    <div className="profile-form">
      <div className="profile-form__avatar">
        <div className="profile-form__avatar-wrap">
          <img
            src={avatarUrl}
            alt="Ảnh đại diện"
            className="profile-form__avatar-image"
          />

          <button
            type="button"
            className="profile-form__camera"
            aria-label="Thay đổi ảnh đại diện"
            disabled={!isEditing}
            onClick={() => fileInputRef.current?.click()}
          >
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
              <path d="M4 7h4l2-3h4l2 3h4v13H4V7Z" />
              <circle cx="12" cy="13" r="3" />
            </svg>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleAvatarChange}
          />
        </div>

        <span className="profile-form__avatar-name">{formData.name}</span>
      </div>

      <div className="profile-form__fields">
        <div className="profile-form__field">
          <Input
            label="Tên người dùng"
            position="top"
            value={formData.name}
            onChange={(value) => handleChange("name", value)}
            readOnly={!isEditing}
          />
        </div>

        <div className="profile-form__field">
          <Input
            label="Tên đăng nhập"
            position="top"
            value={formData.username}
            onChange={() => {}}
            readOnly
          />
        </div>

        <div className="profile-form__field">
          <Input
            label="Số điện thoại"
            position="top"
            value={formData.phone}
            onChange={(value) => handleChange("phone", value)}
            readOnly={!isEditing}
          />
        </div>

        <div className="profile-form__field">
          <label className="profile-form__label" htmlFor="profile-password">
            Mật khẩu
          </label>

          <div className="profile-form__password">
            <input
              id="profile-password"
              type={showPassword ? "text" : "password"}
              value={isEditing ? newPassword : "********"}
              placeholder={isEditing ? "Nhập mật khẩu mới" : ""}
              readOnly={!isEditing}
              onChange={(event) => {
                if (isEditing) {
                  setNewPassword(event.target.value);
                }
              }}
              autoComplete="new-password"
            />

            <button
              type="button"
              className="profile-form__eye"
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
        </div>

        <div className="profile-form__field profile-form__field--full">
          <Input
            label="Email"
            position="top"
            value={formData.email}
            onChange={() => {}}
            readOnly
          />
        </div>

        <div className="profile-form__field profile-form__field--full">
          <Input
            label="Vai trò"
            position="top"
            value={formData.role}
            onChange={() => {}}
            readOnly
          />
        </div>
      </div>

      {isEditing && (
        <div className="profile-form__actions">
          <Button text="Hủy" primary={false} onClick={handleCancel} />

          <Button text="Lưu" primary onClick={handleSave} />
        </div>
      )}
    </div>
  );
};

export default ProfileForm;
