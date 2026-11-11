import { useNavigate } from "react-router-dom";
import CommitteeForm from "./CommitteeForm";
import { CommitteeMemberFormState } from "../../../types/typesCommittee";
import { addCommittee } from "../../../services/apiCommittee";

// Trang thêm mới dùng form Ban chấp hành ở chế độ create.
const CommitteeCreate = () => {
  const navigate = useNavigate();
  const handleCreate = async (
    values: CommitteeMemberFormState,
    avatarFile: File | null
  ) => {
    // console.log(values);
    const newCommittee = await addCommittee(values, avatarFile);
    if (!newCommittee) return;
    // navigate(`/customers/committee-members/${newCommittee.loginCode}`, {
    //   replace: true,
    //   state: {
    //     committee: newCommittee,
    //   },
    // });
    navigate("/customers", { replace: true });
  };
  return <CommitteeForm mode="create" onSubmit={handleCreate} />;
};

export default CommitteeCreate;
