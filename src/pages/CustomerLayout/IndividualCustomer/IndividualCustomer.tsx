import React from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";

type CommitteeMember = {
  id: string;
  code: string;
  fullName: string;
  email: string;
  organization: string;
  position: string;
};
const member: CommitteeMember = {
  id: "a",
  code: "a",
  fullName: "abc",
  email: "a",
  organization: "a",
  position: "a",
};

const IndividualCustomer = () => {
  const navigate = useNavigate();

  const handleViewDetail = (member: CommitteeMember) => {
    navigate(`/customers/individual/${member.id}`, {
      state: { member },
    });
  };
  return (
    <div>
      <p>IndividualCustomer</p>
      <Button text={"Chi Tiết"} onClick={() => handleViewDetail(member)} />
    </div>
  );
};

export default IndividualCustomer;
