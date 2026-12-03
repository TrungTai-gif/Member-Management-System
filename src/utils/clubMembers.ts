import { addClubMember, getClubByCode } from "../services/apiClub";
import { search, searchCount } from "../services/apiSearch";
import type { SearchMemberDto } from "../services/apiMeeting";
import type { ClubDto, MemberKind } from "../types/typesClub";

export const clubMemberTypes: Record<MemberKind, number[]> = {
  enterprise: [2],
  individual: [5],
  partner: [4, 3],
};

const memberLabels: Record<number, string> = {
  2: "Khách hàng doanh nghiệp",
  3: "Đối tác cá nhân",
  4: "Đối tác doanh nghiệp",
  5: "Khách hàng cá nhân",
};

// Search/count dùng mã 3 cho khách hàng cá nhân, mã 5 cho đối tác cá nhân.
const countTypes: Record<number, number> = { 3: 5, 5: 3 };

// Lấy đủ kết quả Search trước khi loại thành viên cũ và tính số trang còn lại.
export const loadMemberSearch = async (
  searchText = "",
  signal?: AbortSignal,
  memberType = 0,
): Promise<SearchMemberDto[]> => {
  const params = { memberType, searchText, signal };
  const count = await searchCount({
    ...params,
    memberType: countTypes[memberType] ?? memberType,
  });
  if (!count || signal?.aborted) return [];
  const records: SearchMemberDto[] = await search({
    ...params,
    pageNumber: 1,
    pageSize: count,
  });
  if (signal?.aborted) return [];
  if (records.length < count)
    throw new Error(
      "API Search chưa trả đủ thành viên để tính chính xác phân trang.",
    );
  const label = memberLabels[memberType];
  return Array.from(
    new Map(records.map((member) => [member.loginCode, member])).values(),
  ).map((member) => (label ? { ...member, memberType: label } : member));
};

// Dùng members làm nguồn thành viên, không phụ thuộc trường đếm cũ của API.
export const clubMemberCodes = (
  club: Pick<ClubDto, "members" | "memberCount">,
): string[] => {
  const codes = (club.members ?? []).map((member) =>
    typeof member === "string" ? member : member?.loginCode,
  );
  return Array.from(
    new Set(
      codes.filter(
        (code): code is string =>
          typeof code === "string" && code.trim() !== "",
      ),
    ),
  );
};

// Kiểm tra trùng, thêm từng liên kết bằng API member và đọc lại kết quả đã lưu.
export const addClubMembers = async (clubId: string, loginCodes: string[]) => {
  const selected = Array.from(
    new Set(loginCodes.filter((code) => code.trim() !== "")),
  );
  if (!selected.length)
    throw new Error("Vui lòng chọn ít nhất một thành viên.");
  const club = await getClubByCode(clubId);
  if (club.code !== clubId) throw new Error("Không tìm thấy câu lạc bộ.");
  const existing = clubMemberCodes(club);
  if (selected.some((loginCode) => existing.includes(loginCode)))
    throw new Error(
      "Một số thành viên đã thuộc câu lạc bộ. Vui lòng kiểm tra lại lựa chọn.",
    );
  let requestError: unknown;
  for (const loginCode of selected) {
    try {
      await addClubMember(clubId, loginCode);
    } catch (error) {
      requestError = error;
      break;
    }
  }
  const saved = await getClubByCode(clubId);
  const savedCodes = new Set(clubMemberCodes(saved));
  const added = selected.filter((loginCode) =>
    savedCodes.has(loginCode),
  ).length;
  if (added < selected.length && requestError instanceof Error) {
    if (added)
      throw new Error(
        `Đã thêm ${added}/${selected.length} thành viên. ${requestError.message}`,
      );
    throw requestError;
  }
  if (
    [...existing, ...selected].some((loginCode) => !savedCodes.has(loginCode))
  )
    throw new Error(
      "Chưa xác nhận được thành viên đã lưu. Vui lòng kiểm tra danh sách trước khi thêm lại.",
    );
  return saved;
};
