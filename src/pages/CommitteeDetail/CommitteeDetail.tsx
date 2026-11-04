import React from "react";
import styles from "./CommitteeDetail.module.css";
import { useLocation, useParams } from "react-router-dom";

type CommitteeMember = {
  id: string;
  code: string;
  fullName: string;
  email: string;
  organization: string;
  position: string;
};

function CommitteeDetail() {
  const { id } = useParams();
  const location = useLocation();
  const member = (location.state as { member?: CommitteeMember } | null)
    ?.member;
  return (
    <div className={styles["committee-detail"]}>
      <h2>Chi tiết ban chấp hành</h2>
      <p>Mã thành viên: {member?.code ?? id}</p>
      <p>Họ và tên: {member?.fullName ?? "Chưa có dữ liệu"}</p>
      <p>Email: {member?.email ?? "Chưa có dữ liệu"}</p>
      <p>Đơn vị: {member?.organization ?? "Chưa có dữ liệu"}</p>
      <p>Chức vụ: {member?.position ?? "Chưa có dữ liệu"}</p>
    </div>
  );
}

export default CommitteeDetail;
