import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { toast } from "../../utils/toast";
import {
  createActivity,
  editActivity,
  getActivityById,
} from "../../services/apiActivity";
import type {
  ActivityMode,
  ActivityRecord,
  ActivityValues,
} from "../../types/typesActivity";
import ActivityForm from "./ActivityForm";
import ActivityNotice from "./ActivityNotice";
import LoadingState from "../../components/LoadingState/LoadingState";
import { emptyActivity, getStatus } from "./helpers";
import { useSafeBack } from "../../hooks/useSafeBack";
import styles from "./Activity.module.css";

// Cấp dữ liệu theo ID cho form chung của ba màn hình Activity (tải từ API).
const ActivityPage = ({ mode }: { mode: ActivityMode }) => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const goBack = useSafeBack("/activities");
  const { user } = useAuth();
  const [activity, setActivity] = useState<ActivityRecord | null>(null);
  const [loading, setLoading] = useState(mode !== "create");

  // Xem / sửa: tải hoạt động theo ID
  useEffect(() => {
    if (mode === "create") {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    getActivityById(id, controller.signal)
      .then(setActivity)
      .catch((err) => {
        if (err.name === "AbortError") return;
        setActivity(null);
        const isNetworkError =
          err instanceof TypeError ||
          (err instanceof Error &&
            /failed to fetch|networkerror|load failed/i.test(err.message));
        const message =
          !isNetworkError && err instanceof Error && err.message.trim()
            ? err.message
            : "Không thể tải thông tin hoạt động. Vui lòng thử lại.";
        toast.error(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, mode]);

  // Gọi API thêm / cập nhật; trả lỗi (nếu có) để form hiển thị
  const handleSave = async (
    values: ActivityValues,
  ): Promise<string | undefined> => {
    try {
      if (mode === "create") {
        await createActivity(values, user?.fullName ?? "");
      } else {
        if (!activity) {
          const message = "Hoạt động không còn tồn tại.";
          toast.error(message);
          return message;
        }
        if (getStatus(activity) !== "upcoming") {
          const message = "Chỉ có thể cập nhật hoạt động chưa diễn ra.";
          toast.error(message);
          return message;
        }
        await editActivity(activity, values);
      }
    } catch (error) {
      return (error as Error).message; // apiActivity đã hiện toast lỗi
    }
    goBack("/activities");
    return undefined;
  };

  if (loading) {
    return (
      <section className={`content ${styles.card}`} aria-busy="true">
        <h1 className="h1">
          {mode === "edit" ? "Cập nhật hoạt động" : "Chi tiết hoạt động"}
        </h1>
        <LoadingState text="Đang tải thông tin hoạt động..." />
      </section>
    );
  }
  if (mode !== "create" && !activity) return <ActivityNotice />;
  if (mode === "edit" && activity && getStatus(activity) !== "upcoming") {
    return (
      <ActivityNotice
        title="Cập nhật hoạt động"
        message="Chỉ có thể cập nhật hoạt động chưa diễn ra."
        backTo={`/activities/${activity.id}`}
      />
    );
  }

  return (
    <ActivityForm
      key={`${id || "new"}-${mode}`}
      mode={mode}
      activityId={activity?.id}
      initialValues={activity ?? emptyActivity()}
      onSave={handleSave}
      onClose={() => goBack("/activities")}
      onParticipants={
        activity
          ? () => navigate(`/activities/${activity.id}/participants`)
          : undefined
      }
    />
  );
};

export default ActivityPage;
