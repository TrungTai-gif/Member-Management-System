import { useNavigate } from "react-router-dom";
import Button from "../../components/Button/Button";
import styles from "./Club.module.css";

// Thông báo ID không tồn tại dùng chung trong phạm vi Club.
const ClubNotice = () => {
  const navigate = useNavigate();
  return (
    <section className={`content ${styles["list-card"]} ${styles["notice-card"]}`}>
      <h1 className="h1">Không tìm thấy dữ liệu</h1>
      <p>Câu lạc bộ hoặc bản ghi này không tồn tại hoặc đã bị xóa.</p>
      <div className={styles["form-footer"]}>
        <Button text="Đóng" primary={false} onClick={() => navigate("/clubs")} />
      </div>
    </section>
  );
};
export default ClubNotice;
