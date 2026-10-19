import React from "react";
import styles from "./CustomerFormLayout.module.css";

type CustomerFormLayoutProps = {
  title: string;
  locked?: boolean;
  footer: React.ReactNode;
  children: React.ReactNode;
};

const CustomerFormLayout = ({
  title,
  locked = false,
  footer,
  children,
}: CustomerFormLayoutProps) => {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{title}</h1>

      <fieldset
        className={`${styles.fields} ${locked ? styles.locked : ""}`}
        disabled={locked}
      >
        {children}
      </fieldset>

      <div className={styles.footer}>{footer}</div>
    </div>
  );
};

export default CustomerFormLayout;
