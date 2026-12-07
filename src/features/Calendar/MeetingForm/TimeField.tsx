import React from "react";
import styles from "./TimeField.module.css";
import Input from "../../../components/Input/Input";

type TimeFieldProps = {
  label: string;
  prefix: "start" | "end"; // Tạo name: startHour/startMinute/startDate hoặc endHour/...
  hour: string;
  minute: string;
  date: string; // yyyy-mm-dd
  hourError?: string;
  minuteError?: string;
  error?: string;
  required?: boolean; // Hiện dấu * đỏ cạnh nhãn
  onChange: (name: string, value: string) => void;
};

/** Ô nhập thời gian: Giờ : Phút + Ngày */
const TimeField: React.FC<TimeFieldProps> = ({
  label,
  prefix,
  hour,
  minute,
  date,
  hourError,
  minuteError,
  error,
  required = false,
  onChange,
}) => {
  return (
    <div className={styles.time}>
      <span className={styles["time__label"]}>
        {label}
        {required && <span className={styles["time__required"]}> *</span>}
      </span>

      <div className={styles["time__inputs"]}>
        <div className={styles["time__small"]}>
          <Input
            position="left"
            type="number"
            name={`${prefix}Hour`}
            placeholder="Giờ"
            value={hour}
            max="23"
            error={hourError}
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
            max="59"
            error={minuteError}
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
