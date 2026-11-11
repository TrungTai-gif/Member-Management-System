import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/Button/Button";
import { getLevel, updateLevel } from "../../data/levels.mock";
import type { LevelValues } from "../../types/typesLevel";
import LevelForm from "./LevelForm";
import styles from "./LevelForm.module.css";

const listPath = "/settings/membership-levels";

// Đọc ID từ route và dùng chung trang cho chi tiết hoặc chỉnh sửa.
const LevelPage = ({ mode }: { mode: "view" | "edit" }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const level = getLevel(id);

  // Chỉ điều hướng sau khi cập nhật được bản ghi đang chỉnh sửa.
  const handleSave = (values: LevelValues) => {
    if (id && updateLevel(id, values)) navigate(`${listPath}/${id}`);
  };

  if (!level) {
    return (
      <section className={`content ${styles.card}`}>
        <h1 className="h1">Không tìm thấy hạng thành viên</h1>
        <p>Hạng thành viên này không tồn tại.</p>
        <div className={styles.footer}>
          <Button text="Đóng" primary={false} onClick={() => navigate(listPath)} />
        </div>
      </section>
    );
  }

  return (
    <LevelForm
      key={`${level.id}-${mode}`}
      mode={mode}
      initialValues={level}
      onSave={handleSave}
      onClose={() => navigate(mode === "edit" ? `${listPath}/${level.id}` : listPath)}
      onEdit={() => navigate(`${listPath}/${level.id}/edit`)}
    />
  );
};

export default LevelPage;
