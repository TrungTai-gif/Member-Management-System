import Button from "../../components/Button/Button";
import { useSafeBack } from "../../hooks/useSafeBack";
import styles from "./Club.module.css";

// Thông báo ID không tồn tại dùng chung trong phạm vi Club.
const ClubNotice = ({
  title = "Không tìm thấy dữ liệu",
  message = "Câu lạc bộ hoặc bản ghi này không tồn tại hoặc đã bị xóa.",
}: { title?: string; message?: string }) => {
  const goBack = useSafeBack("/clubs");
  return (
    <section
      className={`content ${styles["list-card"]} ${styles["notice-card"]}`}
    >
      <h1 className="h1">{title}</h1>
      <p>{message}</p>
      <div className={styles["form-footer"]}>
        <Button
          text="Đóng"
          primary={false}
          onClick={() => goBack("/clubs")}
        />
      </div>
    </section>
  );
};
export default ClubNotice;
