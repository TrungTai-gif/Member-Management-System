import React from "react";
import { useNavigate } from "react-router-dom";
import "./CommitteeMemberDetail.css";
import Input from "../../components/Input/Input";
import Status from "../../components/Status/Status";
import Button from "../../components/Button/Button";
import avatar from "../../assets/images/committee-member-avatar.png";

type Field = {
  label: string;
  value: string;
  required?: boolean;
};

type SectionProps = {
  title: string;
  modifier?: string;
  children: React.ReactNode;
};

const Section: React.FC<SectionProps> = ({
  title,
  modifier = "",
  children,
}) => (
  <section className={`cmd-section ${modifier}`.trim()}>
    <h2 className="cmd-section__title">{title}</h2>

    <div className="cmd-section__card">
      <div className="cmd-section__body">{children}</div>
    </div>
  </section>
);

/* Dữ liệu mẫu tĩnh theo Figma, chưa tích hợp API */
const personalFields: Field[] = [
  { label: "Mã đăng nhập", value: "BCH26", required: true },
  { label: "Mã thẻ", value: "1234567890" },
  { label: "Họ và tên", value: "Huỳnh Kim Ngân", required: true },
  { label: "Ngày sinh", value: "20/10/1995" },
  { label: "Giới tính", value: "Nữ" },
  { label: "Số điện thoại", value: "098662630" },
  { label: "Email", value: "huynhkimngan@gmail.com", required: true },
];

const organisationFields: Field[] = [
  { label: "Tên đơn vị", value: "Hội tin học Thành phố Hồ Chí Minh" },
  { label: "Chức vụ", value: "Chủ tịch" },
];

const positionFields: Field[] = [
  { label: "Chức vụ", value: "Chủ tịch", required: true },
  { label: "Nhiệm kỳ", value: "NK 1     NK2", required: true },
];

const accountFields: Field[] = [
  { label: "Thông tin đăng nhập", value: "BCH26" },
];

const noop = () => {};

const renderFields = (fields: Field[]) =>
  fields.map((field) => (
    <Input
      key={field.label}
      label={field.label}
      value={field.value}
      required={field.required}
      readOnly
      onChange={noop}
      position="left"
    />
  ));

const CommitteeMemberDetail: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="cmd">
      <div className="cmd-card">
        <h1 className="cmd-title">Chi tiết ban chấp hành</h1>

        <div className="cmd-columns">
          <Section
            title="1. Thông tin cá nhân"
            modifier="cmd-section--personal"
          >
            {renderFields(personalFields)}

            <div className="cmd-row cmd-row--avatar">
              <span className="cmd-label">Ảnh đại diện</span>

              <img
                className="cmd-avatar"
                src={avatar}
                alt="Ảnh đại diện hội viên"
              />
            </div>
          </Section>

          <div className="cmd-column cmd-column--right">
            <Section title="2. Thông tin đơn vị">
              {renderFields(organisationFields)}
            </Section>

            <Section title="3. Chức vụ hội" modifier="cmd-section--term">
              {renderFields(positionFields)}
            </Section>

            <Section title="4. Thông tin tài khoản">
              {renderFields(accountFields)}

              <div className="cmd-row cmd-row--status">
                <span className="cmd-label">Tình trạng hoạt động</span>

                <Status text="Đang hoạt động" status="success" />
              </div>
            </Section>
          </div>
        </div>

        <div className="cmd-actions">
          <Button
            text="Đóng"
            primary={false}
            hover
            onClick={() => navigate("/customers")}
          />
        </div>
      </div>
    </div>
  );
};

export default CommitteeMemberDetail;
