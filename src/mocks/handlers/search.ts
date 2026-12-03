import { http, HttpResponse, delay } from "msw";
import { getMockEnterprises } from "./enterpriseCustomer";
import { getMockIndividuals } from "./individualCustomer";
import { getMockCommittees } from "./committee";
import { getMockPartners } from "./partner";
import type { SearchMemberDto } from "../../services/apiMeeting";

const toStr = (value: unknown): string => {
  if (Array.isArray(value)) return value.join("; ");
  return value == null ? "" : String(value);
};

// Đọc dữ liệu hiện tại để Search thấy các thay đổi từ màn hình Khách hàng.
const getSearchMembers = (): SearchMemberDto[] => [
  ...getMockEnterprises().map((enterprise) => ({
    loginCode: String(enterprise.loginCode || ""),
    memberName: String(enterprise.nameVi || enterprise.loginCode || ""),
    email: String(enterprise.email || ""),
    memberType: "Enterprise",
    field: toStr(enterprise.field),
    market: toStr(enterprise.markets),
    targetCustomers: toStr(enterprise.targetCustomers),
    size: toStr(enterprise.size),
  })),
  ...getMockIndividuals().map((individual) => ({
    loginCode: String(individual.loginCode || ""),
    memberName: String(individual.fullName || individual.loginCode || ""),
    email: String(individual.email || ""),
    memberType: "Individual",
    field: toStr(individual.field),
    market: "",
    targetCustomers: "",
    size: "",
  })),
  ...getMockCommittees().map((committee) => ({
    loginCode: String(committee.loginCode || ""),
    memberName: String(committee.fullName || committee.loginCode || ""),
    email: String(committee.email || ""),
    memberType: "Executive",
    field: "",
    market: "",
    targetCustomers: "",
    size: "",
  })),
  ...getMockPartners().map((partner): SearchMemberDto => {
    if ("nameVi" in partner) {
      return {
        loginCode: partner.loginCode,
        memberName: partner.nameVi || partner.loginCode,
        email: partner.leaderEmail || "",
        memberType: "CustomerPartner",
        field: "",
        market: "",
        targetCustomers: "",
        size: "",
      };
    }

    return {
      loginCode: partner.loginCode,
      memberName: partner.fullName || partner.loginCode,
      email: partner.email || "",
      memberType: "IndividualPartner",
      field: toStr(partner.field),
      market: "",
      targetCustomers: "",
      size: "",
    };
  }),
];

const isWildcard = (value: string): boolean =>
  ["", "*", "___@_@___", "__@_@__", "__@@__", "all", "tất cả"].includes(
    value.trim().toLowerCase(),
  );

const matchesValue = (value: string, filter: string): boolean =>
  isWildcard(filter) ||
  value
    .split(/[;,]/)
    .some(
      (entry) => entry.trim().toLowerCase() === filter.trim().toLowerCase(),
    );

type SearchFilters = {
  memberType: string;
  field: string;
  market: string;
  targetCustomer: string;
  size: string;
};

const memberTypeCodes: Record<string, string> = {
  Executive: "1",
  Enterprise: "2",
  Individual: "5",
  CustomerPartner: "4",
  IndividualPartner: "3",
};

// Mã loại của endpoint count khác endpoint danh sách với hai nhóm cá nhân.
const countTypeCodes = {
  ...memberTypeCodes,
  Individual: "3",
  IndividualPartner: "5",
};

// Danh sách và count dùng cùng điều kiện; chỉ phân trang sau khi lọc.
const filterSearchMembers = (
  members: SearchMemberDto[],
  filters: SearchFilters,
  searchText: string,
  typeCodes = memberTypeCodes,
): SearchMemberDto[] => {
  const keyword = searchText.trim().toLowerCase();
  return members.filter(
    (member) =>
      (filters.memberType === "0" ||
        matchesValue(typeCodes[member.memberType] || "", filters.memberType)) &&
      matchesValue(member.field, filters.field) &&
      matchesValue(member.market, filters.market) &&
      matchesValue(member.targetCustomers, filters.targetCustomer) &&
      matchesValue(member.size, filters.size) &&
      (isWildcard(keyword) ||
        [member.memberName, member.loginCode, member.email].some((value) =>
          value.toLowerCase().includes(keyword),
        )),
  );
};

const getFilteredMembers = (
  params: Record<string, string | readonly string[] | undefined>,
  request: Request,
  typeCodes = memberTypeCodes,
): SearchMemberDto[] =>
  filterSearchMembers(
    getSearchMembers(),
    {
      memberType: String(params.memberType),
      field: String(params.field),
      market: String(params.market),
      targetCustomer: String(params.targetCustomer),
      size: String(params.size),
    },
    new URL(request.url).searchParams.get("searchText") || "",
    typeCodes,
  );

export const searchHandlers = [
  http.get(
    "/api/Search/:memberType/:field/:market/:targetCustomer/:size/:pageNumber/:pageSize",
    async ({ params, request }) => {
      await delay(100);
      const filtered = getFilteredMembers(params, request);
      const pageNumber = Math.max(1, Number(params.pageNumber) || 1);
      const pageSize = Math.max(1, Number(params.pageSize) || 6);
      const start = (pageNumber - 1) * pageSize;
      return HttpResponse.json(filtered.slice(start, start + pageSize));
    },
  ),
  http.get(
    "/api/Search/count/:memberType/:field/:market/:targetCustomer/:size/:pageNumber/:pageSize",
    async ({ params, request }) => {
      await delay(50);
      return HttpResponse.json({
        count: getFilteredMembers(params, request, countTypeCodes).length,
      });
    },
  ),
  http.get(
    "/api/Search/count/:memberType/:field/:market/:targetCustomer/:size",
    async ({ params, request }) => {
      await delay(50);
      return HttpResponse.json({
        count: getFilteredMembers(params, request, countTypeCodes).length,
      });
    },
  ),
];
