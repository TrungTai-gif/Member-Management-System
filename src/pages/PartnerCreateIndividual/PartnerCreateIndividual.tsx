import { useState } from "react";

import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import Select from "../../components/Select/Select";
import Button from "../../components/Button/Button";
import PartnerTypeSection from "../../features/PartnerCreate/PartnerTypeSection";

import styles from "./PartnerCreateIndividual.module.css";

const regionOptions = [
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];

const industryOptions = [
  { label: "Công nghệ thông tin", value: "it" },
  { label: "Sản xuất", value: "manufacturing" },
];

const fieldOptions = [
  { label: "Phần mềm", value: "software" },
  { label: "Thiết bị", value: "hardware" },
];

const PartnerCreateIndividual = () => {
  const [partnerType, setPartnerType] = useState("individual");

  const [partnerCode, setPartnerCode] = useState("");
  const [cardCode, setCardCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [position, setPosition] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState("");
  const [unit, setUnit] = useState("");

  const [industry, setIndustry] = useState("");
  const [field, setField] = useState("");

  const handleCancel = () => {
    window.history.back();
  };

  const handleSubmit = () => {
    const formData = {
      partnerType,
      partnerCode,
      cardCode,
      fullName,
      position,
      phone,
      region,
      unit,
      industry,
      field,
    };

    console.log("Thông tin đối tác:", formData);
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h1 className={styles.title}>Thêm đối tác</h1>

        <div className={styles.formGrid}>
          {/* CỘT TRÁI */}
          <div className={styles.leftColumn}>
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>Loại đối tác</h2>

                <PartnerTypeSection
                  value={partnerType}
                  onChange={setPartnerType}
                />
            </section>

            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>
                1. Thông tin cá nhân
              </h2>

              <div className={styles.sectionCard}>
                <Input
                  label="Mã đối tác"
                  value={partnerCode}
                  onChange={setPartnerCode}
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
                  label="Họ và tên"
                  value={fullName}
                  onChange={setFullName}
                  placeholder="Nhập họ và tên"
                  required
                />

                <Input
                  label="Chức vụ"
                  value={position}
                  onChange={setPosition}
                  placeholder="Nhập chức vụ"
                />

                <Input
                  label="Số điện thoại"
                  value={phone}
                  onChange={setPhone}
                  placeholder="Nhập số điện thoại"
                />

                <div className={styles.fieldRow}>
                  <Radio
                    label="Email"
                    required
                    name="region"
                    options={regionOptions}
                    value={region}
                    onChange={setRegion}
                  />
                </div>

                <Input
                  label="Đơn vị"
                  value={unit}
                  onChange={setUnit}
                  placeholder="Nhập đơn vị"
                />
              </div>
            </section>
          </div>

          {/* CỘT PHẢI */}
          <div className={styles.rightColumn}>
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>
                2. Ngành - Lĩnh vực
              </h2>

              <div className={styles.sectionCard}>
                <Select
                  label="Ngành"
                  placeholder="Chọn ngành"
                  options={industryOptions}
                  value={industry}
                  onChange={(value) => setIndustry(String(value))}
                />

                <Select
                  label="Lĩnh vực"
                  placeholder="Chọn lĩnh vực"
                  options={fieldOptions}
                  value={field}
                  onChange={(value) => setField(String(value))}
                />
              </div>
            </section>
          </div>
        </div>

        <div className={styles.actions}>
          <Button
            text="Hủy"
            onClick={handleCancel}
            primary={false}
          />

          <Button
            text="Thêm"
            onClick={handleSubmit}
            primary
          />
        </div>
      </div>
    </div>
  );
};

export default PartnerCreateIndividual;