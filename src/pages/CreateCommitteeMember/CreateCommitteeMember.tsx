import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CreateCommitteeMember.css";
import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import Select from "../../components/Select/Select";
import Button from "../../components/Button/Button";
import cameraPlus from "../../assets/icons/u_camera-plus.svg";
import deleteIcon from "../../assets/icons/material-symbols_delete-outline.svg";

type FormState = {
  loginCode: string;
  cardCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  organisationName: string;
  organisationRole: string;
  position: string;
  terms: string[];
  attendanceRight: string;
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

type SectionProps = {
  title: string;
  modifier?: string;
  children: React.ReactNode;
};

/* Khối "tiêu đề section + card viền" — lặp lại 3 lần trong Figma, chỉ dùng nội bộ trang */
const Section: React.FC<SectionProps> = ({
  title,
  modifier = "",
  children,
}) => (
  <section className={`ccm-section ${modifier}`.trim()}>
    <h2 className="ccm-section__title">{title}</h2>

    <div className="ccm-section__card">
      <div className="ccm-section__body">{children}</div>
    </div>
  </section>
);

const REQUIRED_FIELDS: Array<keyof FormState> = [
  "loginCode",
  "fullName",
  "email",
  "position",
  "terms",
];

const REQUIRED_MESSAGES: Record<string, string> = {
  loginCode: "Vui lòng nhập mã đăng nhập",
  fullName: "Vui lòng nhập họ và tên",
  email: "Vui lòng nhập địa chỉ email",
  position: "Vui lòng nhập chức danh",
  terms: "Vui lòng chọn nhiệm kỳ",
};

/* Danh sách nhiệm kỳ chưa có API — tạm lấy từ giá trị mẫu ở trang Chi tiết */
const termOptions = [
  { label: "NK 1", value: "NK 1" },
  { label: "NK 2", value: "NK 2" },
];

const genderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

const attendanceOptions = [
  { label: "Có", value: "yes" },
  { label: "Không", value: "no" },
];

const initialForm: FormState = {
  loginCode: "",
  cardCode: "",
  fullName: "",
  dateOfBirth: "",
  gender: "",
  phone: "",
  email: "",
  organisationName: "",
  organisationRole: "",
  position: "",
  terms: [],
  attendanceRight: "",
};

const validate = (values: FormState): FieldErrors => {
  const nextErrors: FieldErrors = {};

  REQUIRED_FIELDS.forEach((key) => {
    const raw = values[key];
    const isEmpty = Array.isArray(raw) ? raw.length === 0 : !raw.trim();

    if (isEmpty) {
      nextErrors[key] = REQUIRED_MESSAGES[key];
    }
  });

  return nextErrors;
};

const CreateCommitteeMember: React.FC = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [avatarPreview, setAvatarPreview] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string>("");

  /* Giải phóng object URL khi rời trang để không rò rỉ bộ nhớ */
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  /* Xóa lỗi của trường vừa sửa để form không nhảy bố cục liên tục */
  const updateField = (key: keyof FormState, value: string | string[]) => {
    setForm((prev) => ({ ...prev, [key]: value }));

    setErrors((prev) => {
      if (!prev[key]) return prev;

      const nextErrors = { ...prev };
      delete nextErrors[key];

      return nextErrors;
    });
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    /* Giải phóng URL cũ trước khi tạo preview mới */
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const nextUrl = URL.createObjectURL(file);

    previewUrlRef.current = nextUrl;
    setAvatarPreview(nextUrl);
  };

  const handleAvatarRemove = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    setAvatarPreview("");

    /* Reset input ảnh để người dùng chọn lại được chính file vừa xóa */
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = () => {
    setErrors(validate(form));
    /* TODO: gọi API tạo hội viên khi có backend — chưa khẳng định lưu thành công */
  };

  return (
    <div className="ccm">
      <div className="ccm-card">
        <h1 className="ccm-title">Thêm ban chấp hành</h1>

        <div className="ccm-columns">
          <Section
            title="1. Thông tin cá nhân"
            modifier="ccm-section--personal"
          >
            <Input
              label="Mã đăng nhập"
              value={form.loginCode}
              onChange={(value) => updateField("loginCode", value)}
              placeholder="Nhập mã Khách hàng"
              required
              error={errors.loginCode}
              position="left"
            />

            <Input
              label="Mã thẻ"
              value={form.cardCode}
              onChange={(value) => updateField("cardCode", value)}
              placeholder="Nhập mã thẻ"
              position="left"
            />

            <Input
              label="Họ và tên"
              value={form.fullName}
              onChange={(value) => updateField("fullName", value)}
              placeholder="Nhập họ và tên"
              required
              error={errors.fullName}
              position="left"
            />

            <Input
              label="Ngày sinh"
              value={form.dateOfBirth}
              onChange={(value) => updateField("dateOfBirth", value)}
              placeholder="Nhập ngày sinh"
              position="left"
            />

            <Radio
              label="Giới tính"
              name="gender"
              options={genderOptions}
              value={form.gender}
              onChange={(value) => updateField("gender", value)}
            />

            <Input
              label="Số điện thoại"
              value={form.phone}
              onChange={(value) => updateField("phone", value)}
              placeholder="Nhập số điện thoại"
              position="left"
            />

            <Input
              label="Email"
              value={form.email}
              onChange={(value) => updateField("email", value)}
              placeholder="Nhập/chọn địa chỉ email"
              required
              error={errors.email}
              position="left"
            />

            <div className="ccm-row ccm-row--avatar">
              <span className="ccm-label">Ảnh đại diện</span>

              <div className="ccm-uploader">
                <input
                  ref={fileInputRef}
                  id="ccm-avatar-input"
                  className="ccm-uploader__input"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                />

                <label
                  className="ccm-uploader__frame"
                  htmlFor="ccm-avatar-input"
                >
                  {avatarPreview ? (
                    <img
                      className="ccm-uploader__preview"
                      src={avatarPreview}
                      alt="Ảnh đại diện đã chọn"
                    />
                  ) : (
                    <img
                      className="ccm-uploader__icon"
                      src={cameraPlus}
                      alt=""
                    />
                  )}
                </label>

                {avatarPreview && (
                  <button
                    type="button"
                    className="ccm-uploader__remove"
                    onClick={handleAvatarRemove}
                    aria-label="Xóa ảnh đại diện"
                  >
                    <img
                      className="ccm-uploader__remove-icon"
                      src={deleteIcon}
                      alt=""
                    />
                  </button>
                )}
              </div>
            </div>
          </Section>

          <div className="ccm-column ccm-column--right">
            <Section title="2. Thông tin đơn vị" modifier="ccm-section--org">
              <Input
                label="Tên đơn vị"
                value={form.organisationName}
                onChange={(value) => updateField("organisationName", value)}
                placeholder="Nhập tên đơn vị"
                position="left"
              />

              <Input
                label="Chức vụ"
                value={form.organisationRole}
                onChange={(value) => updateField("organisationRole", value)}
                placeholder="Nhập chức vụ"
                position="left"
              />
            </Section>

            <Section title="3. Chức vụ hội" modifier="ccm-section--term">
              <Input
                label="Chức danh"
                value={form.position}
                onChange={(value) => updateField("position", value)}
                placeholder="Nhập chức danh"
                required
                error={errors.position}
                position="left"
              />

              <div className="ccm-select-wrap">
                <Select
                  label="Nhiệm kỳ"
                  options={termOptions}
                  value={form.terms}
                  onChange={(value) =>
                    updateField("terms", value as string | string[])
                  }
                  placeholder="Chọn nhiệm kỳ (được phép chọn nhiều)"
                  required
                  multiple
                />

                {errors.terms && (
                  <span className="ccm-error">{errors.terms}</span>
                )}
              </div>

              <Radio
                label="Quyền điểm danh"
                name="attendanceRight"
                options={attendanceOptions}
                value={form.attendanceRight}
                onChange={(value) => updateField("attendanceRight", value)}
              />
            </Section>
          </div>
        </div>

        <div className="ccm-actions">
          <Button
            text="Huỷ"
            primary={false}
            hover
            onClick={() => navigate("/customers")}
          />

          <Button text="Thêm" hover onClick={handleSubmit} />
        </div>
      </div>
    </div>
  );
};

export default CreateCommitteeMember;
