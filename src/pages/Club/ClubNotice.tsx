import Button from "../../components/Button/Button";
import { useSafeBack } from "../../hooks/useSafeBack";

// Thông báo ID không tồn tại dùng chung trong phạm vi Club.
const ClubNotice = ({
  title = "Không tìm thấy dữ liệu",
  message = "Câu lạc bộ hoặc bản ghi này không tồn tại hoặc đã bị xóa.",
}: { title?: string; message?: string }) => {
  const goBack = useSafeBack("/clubs");
  return (
    <section className="content not-found-card">
      <h1 className="h1">{title}</h1>
      <p className="not-found-message">{message}</p>
      <div className="not-found-actions">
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
