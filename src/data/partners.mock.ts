import type {
  Partner,
  PartnerFormValues,
} from "../types/typesPartner";

const seedPartners: Partner[] = [
  {
    loginCode: "DT11",
    cardCode: "CARD001",
    name: "Trần Văn A",
    partnerType: "individual",
    category: "",
    isActive: true,
  },
  {
    loginCode: "DT71",
    cardCode: "CARD002",
    name: "Công ty TNHH NH Nam San",
    partnerType: "company",
    category: "vn",
    isActive: true,
  },
  {
    loginCode: "DT19",
    cardCode: "CARD003",
    name: "Công ty CP A",
    partnerType: "company",
    category: "intl",
    isActive: false,
  },
  {
    loginCode: "DT73",
    cardCode: "CARD004",
    name: "Lê Thanh Dũng",
    partnerType: "individual",
    category: "",
    isActive: true,
  },
  {
    loginCode: "DT50",
    cardCode: "CARD005",
    name: "Phạm Chi Hiếu",
    partnerType: "individual",
    category: "",
    isActive: false,
  },
  {
    loginCode: "DT74",
    cardCode: "CARD006",
    name: "Công ty Đào Phước",
    partnerType: "company",
    category: "intl",
    isActive: true,
  },
];

// Tao danh sach doi tac mau de kiem tra phan trang
const createSeedPartners = (): Partner[] => {
  const usedCodes = new Set(seedPartners.map((partner) => partner.loginCode));

  return Array.from({ length: 60 }, (_, index) => {
    const source = seedPartners[index % seedPartners.length];

    if (index < seedPartners.length) {
      return { ...source };
    }

    let loginCode = "";
    do {
      loginCode = `DT${Math.floor(10 + Math.random() * 90)}`;
    } while (usedCodes.has(loginCode));

    usedCodes.add(loginCode);

    return {
      ...source,
      loginCode,
      cardCode: `CARD${String(index + 1).padStart(3, "0")}`,
    };
  });
};

let partners: Partner[] = createSeedPartners();

const listeners = new Set<() => void>();

const notify = () => {
  listeners.forEach((listener) => listener());
};

export const subscribePartners = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getPartners = (): Partner[] => partners;

export const addPartner = (values: PartnerFormValues): string => {
  const loginCode = values.loginCode || `DT${Date.now()}`;
  const newPartner: Partner = {
    ...values,
    loginCode,
  };

  partners = [...partners, newPartner];
  notify();

  return loginCode;
};

export const resetPartners = () => {
  partners = createSeedPartners();
  notify();
};

export const deletePartner = (loginCode: string): void => {
  partners = partners.filter((partner) => partner.loginCode !== loginCode);
  notify();
};

export const updatePartnerStatus = (
  loginCode: string,
  isActive: boolean
): void => {
  partners = partners.map((partner) =>
    partner.loginCode === loginCode ? { ...partner, isActive } : partner
  );
  notify();
};

export const updatePartner = (
  loginCode: string,
  values: Partial<Partner>
): void => {
  partners = partners.map((partner) =>
    partner.loginCode === loginCode
      ? {
          ...partner,
          ...values,
          loginCode,
        }
      : partner
  );
  notify();
};
