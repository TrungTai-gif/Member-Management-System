import Button from "../../components/Button/Button";
import { useSafeBack } from "../../hooks/useSafeBack";

type NoticeProps = { title?: string; message?: string; backTo?: string };

// Dùng chung màn không tìm thấy hoạt động hoặc thông báo không thể cập nhật.
const ActivityNotice = ({
  title = "Không tìm thấy hoạt động",
  message = "Hoạt động này không tồn tại hoặc đã bị xóa.",
  backTo = "/activities",
}: NoticeProps) => {
  const goBack = useSafeBack(backTo);
  return (
    <section className="content not-found-card">
      <h1 className="h1">{title}</h1>
      <p role="status" className="not-found-message">
        {message}
      </p>
      <div className="not-found-actions">
        <Button text="Đóng" primary={false} onClick={() => goBack(backTo)} />
      </div>
    </section>
  );
};

export default ActivityNotice;
