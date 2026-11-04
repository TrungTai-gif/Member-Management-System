import type {
  Contact,
  EnterpriseCustomer,
  EnterpriseFormValues,
  IndividualCustomer,
  IndividualFormValues,
} from "../types/typesCustomer";
import {
  boardTermOptions,
  boardTitleOptions,
  fieldOptions,
  industryOptions,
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
  password: "",
  industry: "",
  field: "",
  markets: [],
  targetCustomers: [],
  size: "",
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
  gender: "",
  phone: "",
  email: "",
  password: "",
  unit: "",
  industry: "",
  field: "",
  isBoard: "yes",
  boardTitle: "",
  boardTerm: "",
  isActive: true,
});

/* ------------------------------------------------------------------ */
/* Dữ liệu mẫu ban đầu                                                 */
/* ------------------------------------------------------------------ */

const pick = <T>(items: T[], index: number): T => items[index % items.length];

const phoneOf = (n: number) => `0987${String(100000 + n * 37).slice(-6)}`;

const letterOf = (n: number) => String.fromCharCode(65 + ((n - 1) % 26));

const makeIndividual = (n: number): IndividualCustomer => {
  const code = `HCA_CN${String(n).padStart(3, "0")}`;
  const dob = `${String((n % 28) + 1).padStart(2, "0")}/10/${1980 + (n % 20)}`;
  const unit = `Công ty TNHH MTV ${letterOf(n)}`;
  return {
    ...emptyIndividual(),
    loginCode: code,
    cardCode: String(n),
    fullName: `Nguyễn Văn ${letterOf(n)}`,
    position: pick(["Giám đốc", "Kế toán", "Trưởng phòng", "Nhân viên"], n),
    birthday: dob,
    gender: "",
    phone: phoneOf(n),
    email: `nguyenvan${letterOf(n).toLowerCase()}@gmail.com`,
    unit,
    industry: pick(industryOptions, n).value,
    field: pick(fieldOptions, n).value,
    isBoard: n % 4 === 0 ? "no" : "yes",
    boardTitle: pick(boardTitleOptions, n).value,
    boardTerm: pick(boardTermOptions, n).value,
    isActive: n % 3 !== 0,
  };
};

const seedEnterprises: EnterpriseCustomer[] = [];

const seedIndividuals: IndividualCustomer[] = [
  {
    ...makeIndividual(1),
    position: "Giám đốc",
    birthday: "26/10/2000",
    gender: "",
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
/* ------------------------------------------------------------------ */

type StoreState = {
  enterprises: EnterpriseCustomer[];
  individuals: IndividualCustomer[];
};

const STORAGE_KEY = "customers-mock-v2";

const initialState = (): StoreState => ({
  enterprises: clone(seedEnterprises),
  individuals: clone(seedIndividuals),
});

const loadState = (): StoreState => {
  try {
    const raw = false;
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
  loginCode?: string
): EnterpriseFormValues | undefined => {
  const found = state.enterprises.find((item) => item.loginCode === loginCode);
  if (!found) return undefined;
  return clone(found);
};

export const addEnterprise = (values: EnterpriseFormValues): string => {
  const loginCode = values.loginCode || String(Date.now());
  setState({
    ...state,
    enterprises: [...state.enterprises, { ...clone(values), loginCode }],
  });
  return loginCode;
};

export const updateEnterprise = (
  loginCode: string,
  values: EnterpriseFormValues
): void => {
  setState({
    ...state,
    enterprises: state.enterprises.map((item) =>
      item.loginCode === loginCode ? { ...clone(values), loginCode } : item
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
        loginCode: values.loginCode || `${stamp}-${i}`,
      })),
    ],
  });
  return list.length;
};

/* ------------------------------- Cá nhân -------------------------------- */
export const getIndividualValues = (
  loginCode?: string
): IndividualFormValues | undefined => {
  const found = state.individuals.find((item) => item.loginCode === loginCode);
  if (!found) return undefined;
  return clone(found);
};

export const addIndividual = (values: IndividualFormValues): string => {
  const loginCode = values.loginCode || String(Date.now());
  const entry = {
    ...clone(values),
    loginCode,
  };
  setState({
    ...state,
    individuals: [...state.individuals, entry],
  });
  return loginCode;
};

export const updateIndividual = (
  loginCode: string,
  values: IndividualFormValues
): void => {
  setState({
    ...state,
    individuals: state.individuals.map((item) =>
      item.loginCode === loginCode ? { ...clone(values), loginCode } : item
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
        loginCode: values.loginCode || `${stamp}-${i}`,
      })),
    ],
  });
  return list.length;
};
