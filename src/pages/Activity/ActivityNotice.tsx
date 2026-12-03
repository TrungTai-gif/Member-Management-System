import { useNavigate } from "react-router-dom";
import Button from "../../components/Button/Button";
import styles from "./Activity.module.css";

type NoticeProps = { title?: string; message?: string; backTo?: string };

// Dùng chung màn không tìm thấy hoạt động hoặc thông báo không thể cập nhật.
const ActivityNotice = ({
  title = "Không tìm thấy hoạt động",
  message = "Hoạt động này không tồn tại hoặc đã bị xóa.",
  backTo = "/activities",
}: NoticeProps) => {
  const navigate = useNavigate();
  return (
    <section className={`content ${styles.card} ${styles["notice-card"]}`}>
      <h1 className="h1">{title}</h1>
      <p role="status">{message}</p>
      <div className={styles.footer}>
        <Button text="Đóng" primary={false} onClick={() => navigate(backTo)} />
      </div>
    </section>
  );
};

export default ActivityNotice;
