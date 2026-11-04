import { useParams } from "react-router-dom";
import {
  emptyCommitteeMemberForm,
  getCommitteeMember,
} from "../../../data/committee.mock";
import CommitteeForm from "./CommitteeForm";

// Hiển thị dữ liệu hội viên bằng form chung ở chế độ chỉ xem.
const CommitteeDetail = () => {
  const { id } = useParams();
  const member = getCommitteeMember(id) ?? emptyCommitteeMemberForm;

  return (
    <CommitteeForm key={id} mode="view" id={id} initialValues={member} />
  );
};

export default CommitteeDetail;
