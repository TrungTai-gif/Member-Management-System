import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  addActivity,
  emptyActivity,
  getActivity,
  updateActivity,
} from "../../data/activities.mock";
import type { ActivityMode, ActivityValues } from "../../types/typesActivity";
import ActivityForm from "./ActivityForm";
import ActivityNotice from "./ActivityNotice";
import { getStatus } from "./helpers";

// Cấp dữ liệu theo ID cho form chung của ba màn hình Activity.
const ActivityPage = ({ mode }: { mode: ActivityMode }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const activity = useMemo(
    () => (mode === "create" ? undefined : getActivity(id)),
    [id, mode],
  );

  // Chỉ báo thành công sau khi ghi được đúng bản ghi; không gọi API giả.
  const handleSave = (values: ActivityValues): string | undefined => {
    if (mode === "create") {
      navigate(`/activities/${addActivity(values)}`, { replace: true });
      return undefined;
    }
    const current = getActivity(id);
    if (!current) return "Hoạt động không còn tồn tại.";
    if (getStatus(current) !== "upcoming")
      return "Chỉ có thể cập nhật hoạt động chưa diễn ra.";
    if (!updateActivity(current.id, values))
      return "Không thể cập nhật hoạt động này.";
    navigate(`/activities/${current.id}`, { replace: true });
    return undefined;
  };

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
      key={`${id ?? "new"}-${mode}`}
      mode={mode}
      initialValues={activity ?? emptyActivity()}
      onSave={handleSave}
      onClose={() => navigate("/activities")}
      onParticipants={
        activity
          ? () => navigate(`/activities/${activity.id}/participants`)
          : undefined
      }
    />
  );
};

export default ActivityPage;
