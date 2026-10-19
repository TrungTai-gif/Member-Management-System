
import Radio from "../../components/Radio/Radio";
import styles from "../../pages/PartnerCreate/PartnerCreate.module.css";

const options = [
  { label: "Đối tác doanh nghiệp", value: "company" },
  { label: "Đối tác cá nhân", value: "individual" },
];

type Props = {
  value: string;
  onChange: (value: string) => void;
};

const PartnerTypeSection = ({ value, onChange }: Props) => (
  <section className={styles.typeSection}>
    <Radio
      label="Phân loại"
      required
      name="partnerType"
      options={options}
      value={value}
      onChange={onChange}
    />
  </section>
);

export default PartnerTypeSection;
