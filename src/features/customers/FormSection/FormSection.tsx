import React from "react";
import styles from "./FormSection.module.css";

type FormSectionProps = {
  title: string;
  children: React.ReactNode;
  className?: string;
};

// Khối nhóm nội dung trong form: gồm tiêu đề mục và khung chứa các phần tử con.
const FormSection = ({ title, children, className = "" }: FormSectionProps) => {
  return (
    <section className={`${styles.section} ${className}`}>
      <h2 className="h2">{title}</h2>
      <div className={styles.box}>{children}</div>
    </section>
  );
};

export default FormSection;
