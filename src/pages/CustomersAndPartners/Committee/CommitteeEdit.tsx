import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { getCommittee, updateCommittee } from "../../../services/apiCommittee";
import CommitteeForm from "./CommitteeForm";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import { CommitteeMemberFormState } from "../../../types/typesCommittee";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";
import { useSafeBack } from "../../../hooks/useSafeBack";

// Đọc hội viên theo loginCode từ API và khởi tạo form chỉnh sửa.
const CommitteeEdit = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const goBack = useSafeBack("/customers");
  const [committee, setCommittee] = useState<CommitteeMemberFormState | null>(
    location.state?.committee ?? null,
  );
  const [loading, setLoading] = useState(
    !location.state?.committee && Boolean(id),
  );

  useEffect(() => {
    if (location.state?.committee) {
      setLoading(false);
      return;
    }
    if (!id) {
      setLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    const handleGetCommittee = async () => {
      try {
        const data = await getCommittee(id, controller.signal);
        if (!active || controller.signal.aborted) return;
        if (data && data.loginCode) {
          setCommittee(data);
        }
      } catch (err) {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        console.error("Lỗi lấy thông tin BCH để chỉnh sửa:", err);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải thông tin ban chấp hành. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    handleGetCommittee();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, location.state]);

  const hanldeEdit = async (
    values: CommitteeMemberFormState,
    avatarFile: File | null,
  ) => {
    const updateData = await updateCommittee(values, avatarFile);
    if (!updateData) return;
    goBack();
  };
  if (loading) {
    return (
      <CustomerFormLayout
        title="Chỉnh sửa Khách hàng"
        loading
        loadingText="Đang tải thông tin ban chấp hành..."
      />
    );
  }
  if (!committee) return <CustomerNotFound />;
  return (
    <CommitteeForm
      key={id}
      mode="edit"
      id={id}
      initialValues={committee}
      onSubmit={hanldeEdit}
    />
  );
};

export default CommitteeEdit;
