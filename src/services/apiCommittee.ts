import { WILDCARD } from "../types/api";
import { CommitteeMemberFormState } from "../types/typesCommittee";
import {
  appendFormData,
  getStatusNumber,
  mapApiToFormCommittee,
  mapFormToApiCommittee,
} from "../utils/mapper/mapperCommittee";
import { toast } from "../utils/toast";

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
  return mapApiToFormCommittee(data);
};

export const addCommittee = async (
  committe: CommitteeMemberFormState,
  avatarFile: File | null
) => {
  const committeFormData = mapFormToApiCommittee(committe);
  const formData = new FormData();
  appendFormData(formData, committeFormData);
  if (avatarFile) {
    formData.append("avatarImage", avatarFile);
  }
  const res = await fetch("/api/Member", {
    method: "POST",
    body: formData,
  });
  const result = await res.text();
  if (!res.ok || result !== "added") {
    toast.error(
      `Thêm ban chấp hành thất bại ${committe.loginCode} - ${committe.fullName}`
    );
    throw new Error("Thêm khách hàng thất bại");
  }
  toast.success(
    `Đã thêm ban chấp hành ${committe.loginCode} - ${committe.fullName}`
  );
  return result;
};

export const updateCommittee = async (
  committee: CommitteeMemberFormState,
  avatarFile: File | null
) => {
  const committeeUpdate = mapFormToApiCommittee(committee);
  const formData = new FormData();
  appendFormData(formData, committeeUpdate);
  if (avatarFile) {
    formData.append("avatarImage", avatarFile);
  }
  const res = await fetch(`/api/Member/${committee.loginCode}`, {
    method: "PUT",
    body: formData,
  });
  if (!res.ok) {
    toast.error(
      `${committeeUpdate.loginCode} - ${committeeUpdate.fullName}`,
      "Cập nhập thất bại"
    );
    throw new Error("Cập nhập khách hàng thất bại");
  }
  const data = await res.json();
  toast.success(`${data.loginCode} - ${data.fullName}`, "Đã cập nhập");
  return mapApiToFormCommittee(data);
};

export interface getListCommitteeProps {
  status?: number | string;
  searchText?: string;
  pageNumber?: number;
  pageSize?: number;
  signal?: AbortSignal;
}
export const getListCommittee = async ({
  status = 0,
  searchText,
  pageNumber = 1,
  pageSize = 6,
  signal,
}: getListCommitteeProps = {}): Promise<CommitteeMemberFormState[]> => {
  const memberType = 0; // Luôn là 0 cho Ban Chấp Hành
  const s = searchText?.trim() || WILDCARD;
  const statusParam = getStatusNumber(status);
  const res = await fetch(
    `/api/Member/members/${memberType}/${statusParam}?searchText=${s}&pageNumber=${pageNumber}&pageSize=${pageSize}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy danh sách ban chấp hành thất bại");
  }
  const data = await res.json();
  return Array.isArray(data) ? data.map(mapApiToFormCommittee) : [];
};

export interface getCountCommitteeProps {
  status?: number | string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getCountCommittee = async ({
  status = 0,
  searchText,
  signal,
}: getCountCommitteeProps = {}): Promise<number> => {
  const memberType = 0;
  const s = searchText?.trim() || WILDCARD;
  const statusParam = getStatusNumber(status);
  const res = await fetch(
    `/api/Member/count/bch/${memberType}/${statusParam}?searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy số lượng ban chấp hành thất bại");
  }
  const data = await res.json();
  return typeof data === "number" ? data : data?.count ?? 0;
};
