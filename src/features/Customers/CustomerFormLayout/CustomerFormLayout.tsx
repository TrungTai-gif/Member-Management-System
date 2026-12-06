import React from "react";
import LoadingState from "../../../components/LoadingState/LoadingState";
import styles from "./CustomerFormLayout.module.css";

type CustomerFormLayoutProps = {
  title: string;
  locked?: boolean;
  viewMode?: boolean;
  loading?: boolean;
  loadingText?: string;
  footer?: React.ReactNode;
  children?: React.ReactNode;
};

// Khung bố cục chung của form khách hàng: tiêu đề, vùng nhập liệu (có thể khóa) và phần chân trang.
const CustomerFormLayout = ({
  title,
  locked = false,
  viewMode = false,
  loading = false,
  loadingText = "Đang tải dữ liệu...",
  footer = null,
  children,
}: CustomerFormLayoutProps) => {
  return (
    <div
      className={[
        styles.page,
        "mobile-form-surface",
        locked || viewMode ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <h1 className={`h1 ${styles.title}`}>{title}</h1>

      {loading ? (
        <LoadingState text={loadingText} />
      ) : (
        <>
          <fieldset className={styles.fields} disabled={locked}>
            {children}
          </fieldset>

          {footer && (
            <div className={`${styles.footer} mobile-sticky-pill`}>{footer}</div>
          )}
        </>
      )}
    </div>
  );
};

export default CustomerFormLayout;
