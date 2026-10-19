
import { useState } from "react";
import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import Button from "../../components/Button/Button";
import Component1 from "../../assets/icons/Component1.svg";
import PartnerTypeSection from "../../features/PartnerCreate/PartnerTypeSection";
import styles from "./PartnerCreate.module.css";

const PartnerCreate = () => {
  // 1. Loại đối tác
  const [partnerType, setPartnerType] = useState("company");

  // 2. Thông tin doanh nghiệp
  const [loginCode, setLoginCode] = useState("");
  const [cardCode, setCardCode] = useState("");
  const [companyNameVi, setCompanyNameVi] = useState("");
  const [companyNameEn, setCompanyNameEn] = useState("");
  const [companyNameShort, setCompanyNameShort] = useState("");
  const [category1, setCategory1] = useState("");
  const [headquartersAddress, setHeadquartersAddress] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [taxCode, setTaxCode] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [website, setWebsite] = useState("");

  // 3. Lãnh đạo đơn vị
  const [leaderName, setLeaderName] = useState("");
  const [leaderPosition, setLeaderPosition] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [leaderGender, setLeaderGender] = useState("");
  const [leaderEmail, setLeaderEmail] = useState("");

  // 4. Phụ trách kết nối
  const [contactName, setContactName] = useState("");
  const [contactPosition, setContactPosition] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactGender, setContactGender] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  const regionOptions = [
    { label: "Việt Nam", value: "vn" },
    { label: "Quốc tế", value: "intl" },
  ];

  const genderOptions = [
    { label: "Nam", value: "male" },
    { label: "Nữ", value: "female" },
  ];

  const handleCancel = () => {
    // TODO: Xử lý huỷ hoặc quay lại trang trước.
  };

  const handleSubmit = () => {
    console.log({
      partnerType,
      companyInfo: {
        loginCode,
        cardCode,
        companyNameVi,
        companyNameEn,
        companyNameShort,
        category1,
        headquartersAddress,
        branchAddress,
        taxCode,
        companyPhone,
        website,
      },
      leaderInfo: {
        leaderName,
        leaderPosition,
        leaderPhone,
        leaderGender,
        leaderEmail,
      },
      contactInfo: {
        contactName,
        contactPosition,
        contactPhone,
        contactGender,
        contactEmail,
      },
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h1 className={styles.title}>Thêm đối tác</h1>

        <div className={styles.formGrid}>
          {/* CỘT TRÁI */}
          <div className={styles.leftColumn}>
            {/* Loại đối tác */}
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>
                Loại đối tác
              </h2>

              <PartnerTypeSection
                value={partnerType}
                onChange={setPartnerType}
              />
            </section>

            {/* 1. Thông tin doanh nghiệp */}
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>
                1. Thông tin doanh nghiệp
              </h2>

              <div className={styles.sectionCard}>
                <Input
                  label="Mã đăng nhập"
                  value={loginCode}
                  onChange={setLoginCode}
                  placeholder="Nhập mã Khách hàng"
                  required
                />

                <Input
                  label="Mã thẻ"
                  value={cardCode}
                  onChange={setCardCode}
                  placeholder="Nhập mã thẻ"
                />

                <Input
                  label="Tên doanh nghiệp (Tiếng Việt)"
                  value={companyNameVi}
                  onChange={setCompanyNameVi}
                  placeholder="Nhập tên doanh nghiệp"
                  required
                />

                <Input
                  label="Tên doanh nghiệp (Tiếng Anh)"
                  value={companyNameEn}
                  onChange={setCompanyNameEn}
                  placeholder="Nhập tên doanh nghiệp"
                />

                <Input
                  label="Tên doanh nghiệp (Tên viết tắt)"
                  value={companyNameShort}
                  onChange={setCompanyNameShort}
                  placeholder="Nhập tên doanh nghiệp"
                />

                <div className={styles.fieldRow}>
                  <Radio
                    label="Phân loại"
                    required
                    name="category1"
                    options={regionOptions}
                    value={category1}
                    onChange={setCategory1}
                  />
                </div>

                <Input
                  label="Địa chỉ trụ sở chính"
                  value={headquartersAddress}
                  onChange={setHeadquartersAddress}
                  placeholder="Nhập địa chỉ trụ sở chính"
                  required
                />

                <Input
                  label="Địa chỉ văn phòng giao dịch"
                  value={branchAddress}
                  onChange={setBranchAddress}
                  placeholder="Nhập địa chỉ văn phòng giao dịch"
                />

                <Input
                  label="Mã số thuế"
                  value={taxCode}
                  onChange={setTaxCode}
                  placeholder="Nhập mã số thuế"
                />

                <Input
                  label="Số điện thoại"
                  value={companyPhone}
                  onChange={setCompanyPhone}
                  placeholder="Nhập số điện thoại"
                />

                <Input
                  label="Website"
                  value={website}
                  onChange={setWebsite}
                  placeholder="Nhập website"
                />
              </div>
            </section>
          </div>

          {/* CỘT PHẢI */}
          <div className={styles.rightColumn}>
            {/* 3. Lãnh đạo đơn vị */}
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>
                3. Lãnh đạo đơn vị
              </h2>

              <div className={styles.sectionCard}>
                <Input
                  label="Họ và tên"
                  value={leaderName}
                  onChange={setLeaderName}
                  placeholder="Nhập họ và tên"
                />

                <Input
                  label="Chức vụ"
                  value={leaderPosition}
                  onChange={setLeaderPosition}
                  placeholder="Nhập chức vụ"
                />

                <Input
                  label="Số điện thoại"
                  value={leaderPhone}
                  onChange={setLeaderPhone}
                  placeholder="Nhập số điện thoại"
                />

                <div className={styles.fieldRow}>
                  <Radio
                    label="Giới tính"
                    name="leaderGender"
                    options={genderOptions}
                    value={leaderGender}
                    onChange={setLeaderGender}
                  />
                </div>

                <Input
                  label="Email liên hệ trực tiếp"
                  value={leaderEmail}
                  onChange={setLeaderEmail}
                  placeholder="Nhập địa chỉ email"
                  required
                />
              </div>
            </section>

            {/* 4. Phụ trách kết nối */}
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>
                4. Phụ trách kết nối
              </h2>

              <div className={styles.sectionCard}>
                <Input
                  label="Họ và tên"
                  value={contactName}
                  onChange={setContactName}
                  placeholder="Nhập họ và tên"
                />

                <Input
                  label="Chức vụ"
                  value={contactPosition}
                  onChange={setContactPosition}
                  placeholder="Nhập chức vụ"
                />

                <Input
                  label="Số điện thoại"
                  value={contactPhone}
                  onChange={setContactPhone}
                  placeholder="Nhập số điện thoại"
                />

                <div className={styles.fieldRow}>
                  <Radio
                    label="Giới tính"
                    name="contactGender"
                    options={genderOptions}
                    value={contactGender}
                    onChange={setContactGender}
                  />
                </div>

                <Input
                  label="Email liên hệ trực tiếp"
                  value={contactEmail}
                  onChange={setContactEmail}
                  placeholder="Nhập địa chỉ email"
                  required
                />

                <button
                  type="button"
                  className={styles.addMoreBtn}
                >
                  <img src={Component1} alt="" />
                  <span>Thêm người phụ trách</span>
                </button>
              </div>
            </section>
          </div>
        </div>

        {/* Nút thao tác */}
        <div className={styles.actions}>
          <Button
            text="Huỷ"
            onClick={handleCancel}
            primary={false}
          />

          <Button
            text="Thêm"
            onClick={handleSubmit}
          />
        </div>
      </div>
    </div>
  );
};

export default PartnerCreate;
