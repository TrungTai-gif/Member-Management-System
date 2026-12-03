import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getCommittee, updateCommittee } from "../../../services/apiCommittee";
import CommitteeForm from "./CommitteeForm";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import { CommitteeMemberFormState } from "../../../types/typesCommittee";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";

// Đọc hội viên theo loginCode từ API và khởi tạo form chỉnh sửa.
const CommitteeEdit = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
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
    toast.success("Cập nhật ban chấp hành thành công!");
    navigate(-1);
  };
  if (loading) {
    return (
      <CustomerFormLayout title="Chỉnh sửa Khách hàng" footer={null}>
        <p role="status">Đang tải thông tin ban chấp hành...</p>
      </CustomerFormLayout>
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
