import React from "react";
import styles from "./FormSection.module.css";

type FormSectionProps = {
  title: string;
  children: React.ReactNode;
  className?: string;
};

const FormSection = ({ title, children, className = "" }: FormSectionProps) => {
  return (
    <section className={`${styles.section} ${className}`}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.box}>{children}</div>
    </section>
  );
};

export default FormSection;
