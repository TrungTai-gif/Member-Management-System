import React from "react";
import styles from "./TimeField.module.css";
import Input from "../../../components/Input/Input";

type TimeFieldProps = {
  label: string;
  prefix: "start" | "end"; // Tạo name: startHour/startMinute/startDate hoặc endHour/...
  hour: string;
  minute: string;
  date: string; // yyyy-mm-dd
  error?: string;
  onChange: (name: string, value: string) => void;
};

/** Ô nhập thời gian: Giờ : Phút + Ngày */
const TimeField: React.FC<TimeFieldProps> = ({
  label,
  prefix,
  hour,
  minute,
  date,
  error,
  onChange,
}) => {
  return (
    <div className={styles.time}>
      <span className={styles["time__label"]}>{label}</span>

      <div className={styles["time__inputs"]}>
        <div className={styles["time__small"]}>
          <Input
            position="left"
            type="number"
            name={`${prefix}Hour`}
            placeholder="Giờ"
            value={hour}
            onChange={(v) => onChange(`${prefix}Hour`, v)}
          />
        </div>
        <span className={styles["time__colon"]}>:</span>
        <div className={styles["time__small"]}>
          <Input
            position="left"
            type="number"
            name={`${prefix}Minute`}
            placeholder="Phút"
            value={minute}
            onChange={(v) => onChange(`${prefix}Minute`, v)}
          />
        </div>
        <div className={styles["time__date"]}>
          <Input
            position="left"
            type="date"
            name={`${prefix}Date`}
            value={date}
            error={error}
            onChange={(v) => onChange(`${prefix}Date`, v)}
          />
        </div>
      </div>
    </div>
  );
};

export default TimeField;
