import type {
  Contact,
  EnterpriseCustomer,
  EnterpriseFormValues,
  IndividualCustomer,
  IndividualFormValues,
} from "../types/typesCustomer";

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
});

/* ------------------------------------------------------------------ */
/* Dữ liệu mẫu ban đầu                                                 */
/* ------------------------------------------------------------------ */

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

const STORAGE_KEY = "customers-mock-v1";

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
  return { enterprises: clone(seedEnterprises), individuals: [] };
};

let state: StoreState = loadState();
const listeners = new Set<() => void>();

const setState = (next: StoreState) => {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // bỏ qua lỗi lưu
  }
  listeners.forEach((listener) => listener());
};

/** Dùng với useSyncExternalStore(subscribeCustomers, getCustomersState). */
export const subscribeCustomers = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Trả về cùng một object cho đến khi dữ liệu thay đổi. */
export const getCustomersState = (): StoreState => state;

/** Xóa dữ liệu đã lưu và quay về dữ liệu mẫu (tiện khi test). */
export const resetCustomers = () =>
  setState({ enterprises: clone(seedEnterprises), individuals: [] });

/** Lấy dữ liệu form của một KHDN (không kèm id). */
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

export const addIndividual = (values: IndividualFormValues): string => {
  const id = String(Date.now());
  setState({
    ...state,
    individuals: [...state.individuals, { ...clone(values), id }],
  });
  return id;
};
