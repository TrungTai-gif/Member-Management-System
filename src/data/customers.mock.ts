import type {
  Contact,
  EnterpriseCustomer,
  EnterpriseFormValues,
  IndividualCustomer,
  IndividualFormValues,
} from "../types/typesCustomer";
import {
  addressOptions,
  boardTermOptions,
  boardTitleOptions,
  fieldOptions,
  industryOptions,
  marketOptions,
  sizeOptions,
  targetCustomerOptions,
} from "./options.mock";

/* ------------------------------------------------------------------ */
/* Giá trị rỗng cho form Thêm mới                                      */
/* ------------------------------------------------------------------ */

export const emptyContact = (): Contact => ({
  fullName: "",
  position: "",
  phone: "",
  gender: "",
  email: "",
  birthday: "",
});

export const emptyEnterprise = (): EnterpriseFormValues => ({
  loginCode: "",
  cardCode: "",
  nameVi: "",
  nameEn: "",
  shortName: "",
  headOffice: "",
  transactionOffice: "",
  taxCode: "",
  phone: "",
  website: "",
  fanpage: "",
  foundedDate: "",
  charterCapital: "",
  revenue2021: "",
  email: "",
  industry: "",
  field: "",
  markets: [],
  targetCustomers: [],
  size: "200-500",
  certificate: "",
  award: "",
  commendation: "",
  leader: emptyContact(),
  contacts: [emptyContact()],
  clubs: [],
  isActive: true,
});

export const emptyIndividual = (): IndividualFormValues => ({
  loginCode: "",
  cardCode: "",
  fullName: "",
  position: "",
  birthday: "",
  gender: "female",
  phone: "",
  email: "",
  unit: "",
  industry: "",
  field: "",
  isBoard: "yes",
  boardTitle: "",
  boardTerm: "",
  isActive: true,
});

/* ------------------------------------------------------------------ */
/* Dữ liệu mẫu ban đầu (nhiều dòng để thử phân trang)                   */
/* ------------------------------------------------------------------ */

const pick = <T>(items: T[], index: number): T => items[index % items.length];

const phoneOf = (n: number) => `0987${String(100000 + n * 37).slice(-6)}`;

const ENTERPRISE_PREFIXES = [
  "Công ty TNHH",
  "Công ty Cổ phần",
  "Hội",
  "Hiệp hội",
];

const ENTERPRISE_BRANDS = [
  "An Phát",
  "Bình Minh",
  "Cửu Long",
  "Đại Việt",
  "Hoàng Gia",
  "Kim Long",
  "Minh Quang",
  "Nam Việt",
  "Phương Đông",
  "Sao Mai",
  "Thành Công",
  "Việt Tiến",
];

const makeEnterprise = (n: number): EnterpriseCustomer => ({
  ...emptyEnterprise(),
  id: String(n),
  loginCode: `DV${100 + n}`,
  cardCode: String(1000000000 + n),
  nameVi: `${pick(ENTERPRISE_PREFIXES, n)} ${pick(ENTERPRISE_BRANDS, n)} ${n}`,
  shortName: `DN${n}`,
  headOffice: `${n} Nguyễn Huệ, ${pick(addressOptions, n).value}`,
  phone: phoneOf(n),
  email: `lienhe${n}@example.com`,
  foundedDate: `${String((n % 28) + 1).padStart(2, "0")}/0${(n % 9) + 1}/${1990 + (n % 30)}`,
  industry: pick(industryOptions, n).value,
  field: pick(fieldOptions, n).value,
  markets: [pick(marketOptions, n).value, pick(marketOptions, n + 2).value],
  targetCustomers: [pick(targetCustomerOptions, n).value],
  size: pick(sizeOptions, n).value,
  leader: {
    fullName: `Nguyễn Văn ${n}`,
    birthday: "01/01/1970",
    position: "Chủ tịch",
    phone: phoneOf(n + 1),
    gender: "male",
    email: `lanhdao${n}@example.com`,
  },
  contacts: [
    {
      fullName: `Trần Thị ${n}`,
      position: "Thư ký",
      phone: phoneOf(n + 2),
      gender: "female",
      email: `thuky${n}@example.com`,
      birthday: "",
    },
  ],
  isActive: n % 3 !== 0,
});

const letterOf = (n: number) => String.fromCharCode(65 + ((n - 1) % 26));

const makeIndividual = (n: number): IndividualCustomer => ({
  ...emptyIndividual(),
  id: String(n),
  loginCode: `HCA_CN${String(n).padStart(3, "0")}`,
  cardCode: String(n),
  fullName: `Nguyễn Văn ${letterOf(n)}`,
  position: pick(["Giám đốc", "Kế toán", "Trưởng phòng", "Nhân viên"], n),
  birthday: `${String((n % 28) + 1).padStart(2, "0")}/10/${1980 + (n % 20)}`,
  gender: n % 2 === 0 ? "female" : "male",
  phone: phoneOf(n),
  email: `nguyenvan${letterOf(n).toLowerCase()}@gmail.com`,
  unit: `Công ty TNHH MTV ${letterOf(n)}`,
  industry: pick(industryOptions, n).value,
  field: pick(fieldOptions, n).value,
  isBoard: n % 4 === 0 ? "no" : "yes",
  boardTitle: pick(boardTitleOptions, n).value,
  boardTerm: pick(boardTermOptions, n).value,
  isActive: n % 3 !== 0,
});

const seedEnterprises: EnterpriseCustomer[] = [
  {
    id: "1",
    loginCode: "DV23",
    cardCode: "1234567890",
    nameVi: "Hội tin học Thành phố Hồ Chí Minh",
    nameEn: "",
    shortName: "HCA",
    headOffice: "11 Jungle Road, Leominster MA 1453",
    transactionOffice: "6140A Univ Drive, Huntsville AL 35806",
    taxCode: "32654120369",
    phone: "0965323034",
    website: "",
    fanpage: "",
    foundedDate: "09/06/1988",
    charterCapital: "1.000.000.000",
    revenue2021: "1.000.000.000",
    email: "emaildoanhnghiep@gmail.com",
    industry: "it",
    field: "admin-software",
    markets: ["transport", "logistics"],
    targetCustomers: ["sme", "large"],
    size: "200-500",
    certificate: "",
    award: "",
    commendation: "",
    leader: {
      fullName: "Nguyễn Mai Linh",
      birthday: "31/10/1965",
      position: "Chủ tịch",
      phone: "0956319060",
      gender: "female",
      email: "nguyenmailinh@gmail.com",
    },
    contacts: [
      {
        fullName: "Trần Mạnh Hùng",
        position: "Thư ký",
        phone: "0965311461",
        gender: "male",
        email: "tranmanhhung@gmail.com",
        birthday: "",
      },
    ],
    clubs: [],
    isActive: true,
  },
  ...Array.from({ length: 24 }, (_, i) => makeEnterprise(i + 2)),
];

const seedIndividuals: IndividualCustomer[] = [
  {
    ...makeIndividual(1),
    position: "Giám đốc",
    birthday: "26/10/2000",
    gender: "male",
    phone: "0987784747",
    industry: "it",
    field: "admin-software",
    isBoard: "yes",
    boardTitle: "secretary",
    boardTerm: "term-1",
    isActive: true,
  },
  ...Array.from({ length: 24 }, (_, i) => makeIndividual(i + 2)),
];

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/* ------------------------------------------------------------------ */
/* Store: có subscribe (để trang tự cập nhật) và lưu localStorage      */
/* (để không mất dữ liệu khi tải lại trang)                            */
/* ------------------------------------------------------------------ */

type StoreState = {
  enterprises: EnterpriseCustomer[];
  individuals: IndividualCustomer[];
};

// Đổi khóa khi đổi cấu trúc dữ liệu mẫu để bỏ dữ liệu cũ đã lưu.
const STORAGE_KEY = "customers-mock-v2";

const initialState = (): StoreState => ({
  enterprises: clone(seedEnterprises),
  individuals: clone(seedIndividuals),
});

const loadState = (): StoreState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      if (
        Array.isArray(parsed.enterprises) &&
        Array.isArray(parsed.individuals)
      ) {
        return {
          enterprises: parsed.enterprises,
          individuals: parsed.individuals,
        };
      }
    }
  } catch {
    // localStorage không dùng được: dùng dữ liệu mẫu
  }
  return initialState();
};

let state: StoreState = loadState();
const listeners = new Set<() => void>();

const setState = (next: StoreState) => {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((listener) => listener());
};

export const subscribeCustomers = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getCustomersState = (): StoreState => state;

export const resetCustomers = () => setState(initialState());

/* ----------------------------- Doanh nghiệp ----------------------------- */
export const getEnterpriseValues = (
  id?: string,
): EnterpriseFormValues | undefined => {
  const found = state.enterprises.find((item) => item.id === id);
  if (!found) return undefined;
  const { id: _omit, ...values } = clone(found);
  return values;
};

export const addEnterprise = (values: EnterpriseFormValues): string => {
  const id = String(Date.now());
  setState({
    ...state,
    enterprises: [...state.enterprises, { ...clone(values), id }],
  });
  return id;
};

export const updateEnterprise = (
  id: string,
  values: EnterpriseFormValues,
): void => {
  setState({
    ...state,
    enterprises: state.enterprises.map((item) =>
      item.id === id ? { ...clone(values), id } : item,
    ),
  });
};

export const addEnterprises = (list: EnterpriseFormValues[]): number => {
  if (list.length === 0) return 0;
  const stamp = Date.now();
  setState({
    ...state,
    enterprises: [
      ...state.enterprises,
      ...list.map((values, i) => ({
        ...clone(values),
        id: `${stamp}-${i}`,
      })),
    ],
  });
  return list.length;
};

/* ------------------------------- Cá nhân -------------------------------- */
export const getIndividualValues = (
  id?: string,
): IndividualFormValues | undefined => {
  const found = state.individuals.find((item) => item.id === id);
  if (!found) return undefined;
  const { id: _omit, ...values } = clone(found);
  return values;
};

export const addIndividual = (values: IndividualFormValues): string => {
  const id = String(Date.now());
  setState({
    ...state,
    individuals: [...state.individuals, { ...clone(values), id }],
  });
  return id;
};

export const updateIndividual = (
  id: string,
  values: IndividualFormValues,
): void => {
  setState({
    ...state,
    individuals: state.individuals.map((item) =>
      item.id === id ? { ...clone(values), id } : item,
    ),
  });
};

export const addIndividuals = (list: IndividualFormValues[]): number => {
  if (list.length === 0) return 0;
  const stamp = Date.now();
  setState({
    ...state,
    individuals: [
      ...state.individuals,
      ...list.map((values, i) => ({
        ...clone(values),
        id: `${stamp}-${i}`,
      })),
    ],
  });
  return list.length;
};
