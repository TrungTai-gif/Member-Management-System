import { CommitteeMemberFormState } from "../types/typesComittee";
import {
  appendFormData,
  mapApiToCommitteeForm,
  mapFormToCommitteeApi,
} from "../utils/mapper/mapperCommittee";

export const getCommittee = async (loginCode: string) => {
  const res = await fetch(`/api/Member/member/${loginCode}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error("Lấy thông tin BCH thất bại");
  }
  const data = await res.json();
  return mapApiToCommitteeForm(data);
};

export const addCommittee = async (
  committe: CommitteeMemberFormState,
  avatarFile: File | null
) => {
  // console.log(1, committe);
  const committeFormData = mapFormToCommitteeApi(committe);
  // console.log(2, committeFormData);
  const formData = new FormData();
  appendFormData(formData, committeFormData);
  if (avatarFile) {
    formData.append("avatarImage", avatarFile);
  }
  // console.log(3, formData);
  const res = await fetch("/api/Member", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new Error("Thêm khách hàng thất bại");
  }
  const data = await res.json();
  // console.log(4, data);
  // console.log(5, mapApiToCommitteeForm(data));
  return mapApiToCommitteeForm(data);
};

export const updateCommittee = async (
  committee: CommitteeMemberFormState,
  avatarFile: File | null
) => {
  const committeeUpdate = mapFormToCommitteeApi(committee);
  const formData = new FormData();
  appendFormData(formData, committeeUpdate);
  const res = await fetch(`/api/Member/${committee.loginCode}`, {
    method: "PUT",
    body: formData,
  });
  if (!res.ok) {
    throw new Error("Cập nhập khách hàng thất bại");
  }
  const data = await res.json();
  return mapApiToCommitteeForm(data);
};

interface getListCommitteeProp {
  memberType?: number;
  status?: number;
  search?: string;
  pN: number;
  pS: number;
}

export const getListCommittee = async ({
  memberType = 1,
  status = 0,
  search = "___@_@___",
  pN,
  pS,
}: getListCommitteeProp) => {
  const res = await fetch(
    `/api/Member/members/${memberType}/${status}?searchText=${search}&pageNumber=${pN}&pageSize=${pS}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  if (!res.ok) {
    throw new Error("Lấy danh sách khách hàng thất bại");
  }
  return await res.json();
};

export const searchCount = async (
  type: number,
  status: number,
  text: string
) => {
  const res = await fetch(
    `/api/Member/count/bch/${type}/${status}?searchText=${text}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  if (!res.ok) {
    throw new Error("Phân trang thất bại");
  }
  return await res.json();
};
