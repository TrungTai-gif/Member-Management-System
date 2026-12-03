import { useLocation, useParams } from "react-router-dom";
import CommitteeForm from "./CommitteeForm";
import { useEffect, useState } from "react";
import { CommitteeMemberFormState } from "../../../types/typesCommittee";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import { getCommittee } from "../../../services/apiCommittee";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";

// Hiển thị dữ liệu hội viên bằng form chung ở chế độ chỉ xem.
const CommitteeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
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
    const handleDetail = async () => {
      try {
        const data = await getCommittee(id, controller.signal);
        if (!active || controller.signal.aborted) return;
        if (!data.loginCode) throw new Error("Ban chấp hành không tồn tại");
        setCommittee(data);
      } catch (err) {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        console.log(err);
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
    handleDetail();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, location.state]);

  if (loading) {
    return (
      <CustomerFormLayout title="Chi tiết Khách hàng" footer={null}>
        <p role="status">Đang tải thông tin ban chấp hành...</p>
      </CustomerFormLayout>
    );
  }
  if (!committee) return <CustomerNotFound />;
  return <CommitteeForm key={id} mode="view" initialValues={committee} />;
};

export default CommitteeDetail;
