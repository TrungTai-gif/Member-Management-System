import React from "react";
import styles from "./CustomerFormLayout.module.css";

type CustomerFormLayoutProps = {
  title: string;
  locked?: boolean;
  footer: React.ReactNode;
  children: React.ReactNode;
};

// Khung bố cục chung của form khách hàng: tiêu đề, vùng nhập liệu (có thể khóa) và phần chân trang.
const CustomerFormLayout = ({
  title,
  locked = false,
  footer,
  children,
}: CustomerFormLayoutProps) => {
  return (
    <div className={styles.page}>
      <h1 className="h1">{title}</h1>

      <fieldset className={styles.fields} disabled={locked}>
        {children}
      </fieldset>

      <div className={styles.footer}>{footer}</div>
    </div>
  );
};

export default CustomerFormLayout;
