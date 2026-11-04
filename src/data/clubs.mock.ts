import { emptyContact, emptyEnterprise } from "./customers.mock";
import {
  fieldOptions,
  industryOptions,
  marketOptions,
  targetCustomerOptions,
} from "./options.mock";
import type {
  BoardRecord,
  BoardValues,
  ClubCustomer,
  ClubCustomerValues,
  ClubRecord,
  ClubSnapshot,
  ClubValues,
  CustomerKind,
  PartnerKind,
} from "../types/typesClub";

// Mỗi form mới nhận dữ liệu độc lập; không ghi vào store CustomersAndPartners.
export const emptyClub = (): ClubValues => ({
  code: "",
  nameVi: "",
  nameEn: "",
  shortName: "",
  address: "",
  taxCode: "",
  phone: "",
  email: "",
  website: "",
  fanpage: "",
  foundedDate: "",
  decision: "",
  industry: "",
  field: "",
  market: "",
  contacts: [emptyContact()],
  isActive: true,
});

// Giá trị rỗng của ban điều hành chỉ thuộc câu lạc bộ đang mở.
export const emptyBoard = (): BoardValues => ({
  code: "",
  fullName: "",
  gender: "",
  birthday: "",
  phone: "",
  unit: "",
  position: "",
  clubTitle: "",
  terms: "",
});

// Tái sử dụng kiểu dữ liệu và bộ khởi tạo doanh nghiệp, bổ sung trường riêng của Club.
export const emptyClubCustomer = (clubId: string): ClubCustomerValues => ({
  ...emptyEnterprise(),
  fullName: "",
  position: "",
  birthday: "",
  gender: "",
  unit: "",
  category: "",
  customerType: "unit",
  emailRegion: "",
  organisationType: "",
  organisationId: "",
  hasClub: "yes",
  clubs: [clubId],
});

const names = [
  "Hội PloegerNoelani",
  "Hội CzelusniakRosana",
  "Hội GodinoKynthia",
  "Hội WosickRomola",
  "Hội SuddithFreda",
  "Hội DehaneyVerene",
];
const partnerNames = [
  "Trần Văn A",
  "Công ty TNHH NH Nam San",
  "Công ty CP A",
  "Lê Thanh Dũng",
  "Phạm Chí Hiếu",
  "Công ty Đào Phước",
];
const partnerKinds: PartnerKind[] = [
  "individual",
  "company",
  "company",
  "individual",
  "individual",
  "company",
];
const clubs: ClubRecord[] = Array.from({ length: 13 }, (_, index) => ({
  ...emptyClub(),
  id: String(index + 1),
  code: `CLB${String(index + 1).padStart(2, "0")}`,
  nameVi: `${names[index % names.length]}${index >= 6 ? ` ${index + 1}` : ""}`,
  industry: industryOptions[index % industryOptions.length].value,
  field: fieldOptions[index % fieldOptions.length].value,
  market: marketOptions[index % marketOptions.length].value,
  phone: "0903123456",
  email: `clb${index + 1}@example.com`,
  isActive: index % 3 !== 2,
}));
const boards: BoardRecord[] = clubs.flatMap((club) =>
  Array.from({ length: club.id === "1" ? 13 : 2 }, (_, index) => ({
    ...emptyBoard(),
    id: `${club.id}-${index + 1}`,
    clubId: club.id,
    code: `BDH${club.id}-${index + 1}`,
    fullName: index ? `Nguyễn Văn ${String.fromCharCode(65 + index)}` : "Nguyễn Văn A",
    gender: "male" as const,
    birthday: "1990-05-20",
    phone: "0903123456",
    clubTitle: index ? "Thư ký" : "Trưởng ban",
    terms: index % 2 ? "Nhiệm kỳ 2" : "Nhiệm kỳ 1, Nhiệm kỳ 3",
  })),
);
const customers: ClubCustomer[] = clubs.flatMap((club) =>
  (["enterprise", "individual", "partner"] as CustomerKind[]).flatMap((kind) =>
    Array.from({ length: club.id === "1" ? 13 : 2 }, (_, index) => ({
      ...emptyClubCustomer(club.id),
      id: `${club.id}-${kind}-${index + 1}`,
      clubId: club.id,
      kind,
      partnerType: kind === "partner" ? partnerKinds[index % partnerKinds.length] : "",
      loginCode: `${kind === "partner" ? "DT" : kind === "individual" ? "CN" : "DV"}${club.id}${index + 1}`,
      cardCode: `THE${club.id}${index + 1}`,
      nameVi:
        kind === "partner"
          ? partnerNames[index % partnerNames.length]
          : names[index % names.length],
      fullName:
        kind === "partner"
          ? partnerNames[index % partnerNames.length]
          : `Nguyễn Khánh Vân ${index + 1}`,
      birthday: "1990-05-20",
      gender: "female" as const,
      phone: "0903123456",
      email: `khach${index + 1}@example.com`,
      headOffice: `${index + 1} Nguyễn Thị Minh Khai, TP. Hồ Chí Minh`,
      organisationType: "company",
      organisationId: `${club.id}-enterprise-1`,
      leader: {
        ...emptyContact(),
        fullName: `Nguyễn Văn Lâm ${index + 1}`,
        position: "Giám đốc",
        phone: "0903123456",
        gender: "male" as const,
        email: `lanhdao${index + 1}@example.com`,
      },
      contacts: [
        {
          ...emptyContact(),
          fullName: `Trần Thanh Hà ${index + 1}`,
          position: "Chuyên viên",
          phone: "0903123456",
          gender: "female" as const,
          email: `lienhe${index + 1}@example.com`,
        },
      ],
      industry: industryOptions[index % industryOptions.length].value,
      field: fieldOptions[index % fieldOptions.length].value,
      markets: [marketOptions[index % marketOptions.length].value],
      targetCustomers: [targetCustomerOptions[index % targetCustomerOptions.length].value],
      category: index % 3 ? "vn" : "intl",
      emailRegion: "vn",
      isActive: index % 3 !== 2,
    })),
  ),
);

let snapshot: ClubSnapshot = { clubs, boards, customers };
let sequence = 100;
const listeners = new Set<() => void>();

// Snapshot ổn định cho useSyncExternalStore; thay đổi mock chỉ tồn tại trong phiên chạy.
export const getClubSnapshot = () => snapshot;
// Đăng ký cập nhật các danh sách cùng sử dụng dữ liệu Club.
export const subscribeClubs = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
// Công bố một snapshot mới sau khi thao tác đã thành công.
const publish = (next: ClubSnapshot) => {
  snapshot = next;
  listeners.forEach((listener) => listener());
};
// Sao chép dữ liệu form để hủy chỉnh sửa không làm thay đổi danh sách.
export const cloneClub = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
// Tìm Club đúng ID, không dùng bản ghi đầu tiên khi ID không tồn tại.
export const getClub = (id?: string) => {
  const record = snapshot.clubs.find((item) => item.id === id);
  return record ? cloneClub(record) : undefined;
};
// Tìm ban điều hành trong đúng Club.
export const getBoard = (clubId?: string, id?: string) => {
  const record = snapshot.boards.find((item) => item.clubId === clubId && item.id === id);
  return record ? cloneClub(record) : undefined;
};
// Tìm khách hàng trong đúng Club và tab.
export const getClubCustomer = (clubId?: string, kind?: string, id?: string) => {
  const record = snapshot.customers.find(
    (item) => item.clubId === clubId && item.kind === kind && item.id === id,
  );
  return record ? cloneClub(record) : undefined;
};
// Thêm câu lạc bộ bằng ID độc lập với mã người dùng nhập.
export const addClub = (values: ClubValues) => {
  const id = `club-${sequence++}`;
  publish({ ...snapshot, clubs: [...snapshot.clubs, { ...cloneClub(values), id }] });
  return id;
};
// Xóa Club cùng dữ liệu mock thuộc Club đó, không tác động module khác.
export const removeClub = (id: string) => {
  if (!getClub(id)) return false;
  publish({
    clubs: snapshot.clubs.filter((item) => item.id !== id),
    boards: snapshot.boards.filter((item) => item.clubId !== id),
    customers: snapshot.customers.filter((item) => item.clubId !== id),
  });
  return true;
};
// Thêm ban điều hành khi Club còn tồn tại.
export const addBoard = (clubId: string, values: BoardValues) => {
  if (!getClub(clubId)) return undefined;
  const id = `board-${sequence++}`;
  publish({ ...snapshot, boards: [...snapshot.boards, { ...cloneClub(values), clubId, id }] });
  return id;
};
// Cập nhật ban điều hành theo cặp Club/ID.
export const updateBoard = (clubId: string, id: string, values: BoardValues) => {
  if (!getBoard(clubId, id)) return false;
  publish({
    ...snapshot,
    boards: snapshot.boards.map((item) =>
      item.id === id && item.clubId === clubId ? { ...cloneClub(values), clubId, id } : item,
    ),
  });
  return true;
};
// Xóa một thành viên ban điều hành trong Club hiện tại.
export const removeBoard = (clubId: string, id: string) => {
  if (!getBoard(clubId, id)) return false;
  publish({
    ...snapshot,
    boards: snapshot.boards.filter((item) => !(item.clubId === clubId && item.id === id)),
  });
  return true;
};
// Thêm khách hàng vào store Club riêng, không gọi API hoặc cập nhật Customers.
export const addClubCustomer = (
  clubId: string,
  kind: CustomerKind,
  partnerType: PartnerKind,
  values: ClubCustomerValues,
) => {
  if (!getClub(clubId)) return undefined;
  const id = `customer-${sequence++}`;
  publish({
    ...snapshot,
    customers: [...snapshot.customers, { ...cloneClub(values), clubId, kind, partnerType, id }],
  });
  return id;
};
// Chỉ chỉnh sửa khách hàng thuộc đúng Club và đúng tab.
export const updateClubCustomer = (
  clubId: string,
  kind: CustomerKind,
  id: string,
  values: ClubCustomerValues,
) => {
  if (!getClubCustomer(clubId, kind, id)) return false;
  publish({
    ...snapshot,
    customers: snapshot.customers.map((item) =>
      item.clubId === clubId && item.kind === kind && item.id === id
        ? { ...item, ...cloneClub(values) }
        : item,
    ),
  });
  return true;
};
// Xóa khách hàng khỏi Club hiện tại.
export const removeClubCustomer = (clubId: string, kind: CustomerKind, id: string) => {
  if (!getClubCustomer(clubId, kind, id)) return false;
  publish({
    ...snapshot,
    customers: snapshot.customers.filter(
      (item) => !(item.clubId === clubId && item.kind === kind && item.id === id),
    ),
  });
  return true;
};
