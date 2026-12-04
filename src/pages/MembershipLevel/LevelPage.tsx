import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/Button/Button";
import LoadingState from "../../components/LoadingState/LoadingState";
import {
  isAbortError,
  isNotFoundError,
} from "../../services/apiHelper";
import { getErrorMessage } from "../../utils/errorMessage";
import {
  getMembershipLevelById,
  updateMembershipLevel,
} from "../../services/membershipLevelService";
import type { Level, LevelValues } from "../../types/typesLevel";
import { toast } from "../../utils/toast";
import { useSafeBack } from "../../hooks/useSafeBack";
import LevelForm from "./LevelForm";
import styles from "./LevelForm.module.css";

const listPath = "/settings/membership-levels";

type LevelRequestState = {
  id?: string;
  status: "loading" | "ready" | "notFound" | "error";
  level?: Level;
  errorMessage?: string;
};

// Đọc ID từ route và dùng chung trang cho chi tiết hoặc chỉnh sửa.
const LevelPage = ({ mode }: { mode: "view" | "edit" }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const goBack = useSafeBack(listPath);
  const [requestState, setRequestState] = useState<LevelRequestState>({
    status: "loading",
  });
  const [retryCount, setRetryCount] = useState(0);

  // Tải chi tiết hạng thành viên từ API / MSW
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    if (!id) {
      setRequestState({ id, status: "notFound" });
      return () => {
        active = false;
        controller.abort();
      };
    }

    setRequestState({ id, status: "loading" });

    getMembershipLevelById(id, controller.signal)
      .then((data) => {
        if (!active || controller.signal.aborted) return;
        if (!data) {
          setRequestState({ id, status: "notFound" });
          return;
        }
        setRequestState({ id, status: "ready", level: data });
      })
      .catch((err) => {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        if (isNotFoundError(err)) {
          setRequestState({ id, status: "notFound" });
          return;
        }
        setRequestState({
          id,
          status: "error",
          errorMessage:
            err instanceof Error
              ? err.message
              : "Không thể tải thông tin hạng thành viên.",
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, retryCount]);

  // Chỉ điều hướng sau khi cập nhật thành công trên API / MSW.
  const handleSave = async (values: LevelValues) => {
    if (!id) return;
    try {
      const updated = await updateMembershipLevel(id, values);
      setRequestState({ id, status: "ready", level: updated });
      toast.success("Đã cập nhật hạng thành viên.");
      goBack(`${listPath}/${id}`);
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          "Cập nhật hạng thành viên thất bại. Vui lòng thử lại!",
        ),
      );
    }
  };

  const isLoading =
    requestState.id !== id || requestState.status === "loading";
  const isError = requestState.id === id && requestState.status === "error";
  const level = requestState.level;

  if (isLoading || isError || !level) {
    return (
      <section className={`content ${styles.card}`} aria-busy={isLoading}>
        {isLoading ? (
          <LoadingState
            variant="section"
            text="Đang tải hạng thành viên..."
          />
        ) : (
          <>
            <h1 className="h1">
              {isError
                ? "Không thể tải hạng thành viên"
                : "Không tìm thấy hạng thành viên"}
            </h1>
            <p role={isError ? "alert" : "status"}>
              {isError
                ? requestState.errorMessage ||
                  "Không thể tải thông tin hạng thành viên. Vui lòng thử lại."
                : "Hạng thành viên này không tồn tại."}
            </p>
            <div className={styles.footer}>
              {isError ? (
                <Button
                  text="Thử lại"
                  onClick={() => setRetryCount((value) => value + 1)}
                />
              ) : (
                <Button
                  text="Đóng"
                  primary={false}
                  onClick={() => goBack(listPath)}
                />
              )}
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <LevelForm
      key={`${level.id}-${mode}`}
      mode={mode}
      initialValues={level}
      onSave={handleSave}
      onClose={() =>
        goBack(mode === "edit" ? `${listPath}/${level.id}` : listPath)
      }
      onEdit={() => navigate(`${listPath}/${level.id}/edit`)}
    />
  );
};

export default LevelPage;
