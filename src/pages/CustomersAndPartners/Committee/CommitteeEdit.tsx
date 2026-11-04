import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getCommittee, updateCommittee } from "../../../services/apiCommittee";
import CommitteeForm from "./CommitteeForm";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import { CommitteeMemberFormState } from "../../../types/typesComittee";

// Đọc hội viên theo loginCode từ API và khởi tạo form chỉnh sửa.
const CommitteeEdit = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [committee, setCommittee] = useState<CommitteeMemberFormState | null>(
    location.state?.committee ?? null
  );

  useEffect(() => {
    if (location.state?.committee) return;
    const handleGetCommittee = async () => {
      try {
        if (id) {
          const data = await getCommittee(id);
          if (data && data.loginCode) {
            setCommittee(data);
          }
        }
      } catch (err) {
        console.error("Lỗi lấy thông tin BCH để chỉnh sửa:", err);
      }
    };
    handleGetCommittee();
  }, [id, location.state]);

  const hanldeEdit = async (
    values: CommitteeMemberFormState,
    avatarFile: File | null
  ) => {
    const updateData = await updateCommittee(values, avatarFile);
    if (!updateData) return;
    navigate(`/customers/committee-members/${updateData.loginCode}`, {
      replace: true,
      state: {
        committee: updateData,
      },
    });
  };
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
