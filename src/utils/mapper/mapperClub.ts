import type { ClubDto, ClubMemberDto, ClubPayload, ClubRecord, ClubValues, MemberKind } from "../../types/typesClub";
import type { SearchMemberDto } from "../../services/apiMeeting";
import { formatDateForInput } from "../formatCustomer";

const memberTypes: Record<string, { label: string; kind?: MemberKind }> = {
  Executive: { label: "Ban chấp hành" },
  Enterprise: { label: "Khách hàng doanh nghiệp", kind: "enterprise" },
  Individual: { label: "Khách hàng cá nhân", kind: "individual" },
  CustomerPartner: { label: "Đối tác doanh nghiệp", kind: "partner" },
  IndividualPartner: { label: "Đối tác cá nhân", kind: "partner" },
};

// Chuyển enum hoặc nhãn loại thành viên của API sang tab tương ứng.
export const mapMemberKind = (memberType: string): MemberKind | undefined =>
  (memberTypes[memberType] ?? Object.values(memberTypes).find((item) => item.label === memberType))?.kind;

// Giữ dữ liệu hồ sơ từ response Club, chỉ chuẩn hóa nhãn và ô có thể rỗng.
export const mapClubMember = (member: ClubMemberDto): SearchMemberDto => ({
  ...member,
  market: member.market ?? "",
  memberType: memberTypes[member.memberType]?.label ?? member.memberType,
});

// Giữ mã backend làm ID và dùng định dạng ngày chung cho form.
export const mapApiToFormClub = (club: ClubDto): ClubRecord => ({
  id: club.code,
  code: club.code,
  nameVi: club.nameVi,
  nameEn: club.nameEn ?? "",
  shortName: club.shortName ?? "",
  address: club.address ?? "",
  taxCode: club.taxCode ?? "",
  phone: club.phone ?? "",
  email: club.email ?? "",
  website: club.website ?? "",
  fanpage: club.fanpage ?? "",
  foundedDate: formatDateForInput(club.foundedDate ?? null),
  decision: club.decision ?? "",
  industry: club.industry ?? "",
  field: club.field ?? "",
  market: club.market ?? "",
  isActive: club.isActive ?? false,
  members: club.members ?? [],
  contacts: (club.contacts ?? []).map((contact) => ({
    fullName: contact.fullName ?? "",
    position: contact.position ?? "",
    phone: contact.phone ?? "",
    email: contact.email,
    gender: contact.gender === 0 ? "male" : contact.gender === 1 ? "female" : "",
    birthday: formatDateForInput(contact.birthday ?? null),
  })),
});

// Bỏ liên hệ trống và chỉ gửi các trường thuộc contract Club.
export const mapFormToApiClub = (values: ClubValues): ClubPayload => ({
  ...values,
  code: values.code.trim(),
  nameVi: values.nameVi.trim(),
  foundedDate: values.foundedDate ? new Date(values.foundedDate).toISOString() : null,
  contacts: values.contacts
    .filter((contact) => Object.values(contact).some((value) => value.trim()))
    .map((contact) => ({
      fullName: contact.fullName.trim(),
      position: contact.position.trim(),
      phone: contact.phone.trim(),
      email: contact.email.trim(),
      gender: contact.gender === "male" ? 0 : contact.gender === "female" ? 1 : undefined,
      birthday: contact.birthday ? new Date(contact.birthday).toISOString() : null,
    })),
});

