import { useNavigate } from "react-router-dom";
import CommitteeForm from "./CommitteeForm";
import { CommitteeMemberFormState } from "../../../types/typesCommittee";
import { addCommittee } from "../../../services/apiCommittee";
import { toast } from "../../../utils/toast";

// Trang thêm mới dùng form Ban chấp hành ở chế độ create.
const CommitteeCreate = () => {
  const navigate = useNavigate();
  const handleCreate = async (
    values: CommitteeMemberFormState,
    avatarFile: File | null
  ) => {
    const newCommittee = await addCommittee(values, avatarFile);
    if (!newCommittee) return;
    toast.success("Thêm ban chấp hành thành công!");
    navigate(-1);
  };
  return <CommitteeForm mode="create" onSubmit={handleCreate} />;
};

export default CommitteeCreate;