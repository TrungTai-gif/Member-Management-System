import styles from "../../pages/MembershipFee/MembershipFee.module.css";

type MemberStatusTagProps = {
  isDeleted?: boolean;
  isActive?: boolean;
};

/** Nhãn phân biệt trạng thái xóa mềm / ngưng hoạt động bên cạnh tên hội viên. */
const MemberStatusTag = ({
  isDeleted = false,
  isActive = true,
}: MemberStatusTagProps) => {
  if (isDeleted) {
    return <span className={styles.deletedTag}>Đã xóa</span>;
  }
  if (isActive === false) {
    return <span className={styles.inactiveTag}>Ngưng hoạt động</span>;
  }
  return null;
};

export default MemberStatusTag;

