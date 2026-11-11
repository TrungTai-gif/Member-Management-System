import { WILDCARD } from "../types/api";
import { Partner } from "../types/typesPartner";
import {
  getEnterpriseNumber,
  getInternationalNumber,
  mapApiToFormPartner,
} from "../utils/mapper/mapperPartner";

export interface getListPartnerProps {
  pageNumber?: number;
  pageSize?: number;
  isEnterprise?: number | string;
  isInternational?: number | string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getListPartner = async ({
  pageNumber = 1,
  pageSize = 6,
  isEnterprise = 0,
  isInternational = 0,
  searchText,
  signal,
}: getListPartnerProps = {}): Promise<Partner[]> => {
  const ent = getEnterpriseNumber(isEnterprise);
  const intl = getInternationalNumber(isInternational);
  const s = searchText?.trim() || WILDCARD;
  const res = await fetch(
    `/api/Partner/partners/${pageNumber}/${pageSize}/${ent}/${intl}?searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy danh sách đối tác thất bại");
  }
  const data = await res.json();
  return Array.isArray(data) ? data.map(mapApiToFormPartner) : [];
};

export interface getCountPartnerProps {
  isEnterprise?: number | string;
  isInternational?: number | string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getCountPartner = async ({
  isEnterprise = 0,
  isInternational = 0,
  searchText,
  signal,
}: getCountPartnerProps = {}): Promise<number> => {
  const ent = getEnterpriseNumber(isEnterprise);
  const intl = getInternationalNumber(isInternational);
  const s = searchText?.trim() || WILDCARD;
  const res = await fetch(
    `/api/Partner/partners/count/${ent}/${intl}?searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy số lượng đối tác thất bại");
  }
  const data = await res.json();
  return typeof data === "number" ? data : data?.count ?? 0;
};
