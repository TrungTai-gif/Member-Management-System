
import type {
  Partner,
  PartnerFormValues,
} from "../types/typesPartner";

const seedPartners: Partner[] = [
  {
    id: "1",
    partnerCode: "DT11",
    cardCode: "CARD001",
    name: "Trần Văn A",
    partnerType: "individual",
    category: "",
    isActive: true,
  },
  {
    id: "2",
    partnerCode: "DT71",
    cardCode: "CARD002",
    name: "Công ty TNHH NH Nam San",
    partnerType: "company",
    category: "vn",
    isActive: true,
  },
  {
    id: "3",
    partnerCode: "DT19",
    cardCode: "CARD003",
    name: "Công ty CP A",
    partnerType: "company",
    category: "intl",
    isActive: false,
  },
  {
    id: "4",
    partnerCode: "DT73",
    cardCode: "CARD004",
    name: "Lê Thanh Dũng",
    partnerType: "individual",
    category: "",
    isActive: true,
  },
  {
    id: "5",
    partnerCode: "DT50",
    cardCode: "CARD005",
    name: "Phạm Chi Hiếu",
    partnerType: "individual",
    category: "",
    isActive: false,
  },
  {
    id: "6",
    partnerCode: "DT73",
    cardCode: "CARD006",
    name: "Công ty Đào Phước",
    partnerType: "company",
    category: "intl",
    isActive: true,
  },
];

// Tao danh sach doi tac mau de kiem tra phan trang
const createSeedPartners = (): Partner[] => {
  const usedCodes = new Set(seedPartners.map((partner) => partner.partnerCode));
  const usedIds = new Set(seedPartners.map((partner) => partner.id));

  return Array.from({ length: 60 }, (_, index) => {
    const source = seedPartners[index % seedPartners.length];

    // Giu nguyen 6 doi tac goc
    if (index < seedPartners.length) {
      return { ...source };
    }

    // Tao ma doi tac ngau nhien, tranh trung ma
    // Tao ma doi tac ngau nhien tu DT10 den DT99, tranh trung ma
    let partnerCode = "";

    do {
      partnerCode = `DT${Math.floor(10 + Math.random() * 90)}`;
    } while (usedCodes.has(partnerCode));

    usedCodes.add(partnerCode);

    // Tao ID rieng cho tung doi tac
    let id = `seed-${index + 1}`;

    while (usedIds.has(id)) {
      id = `seed-${index + 1}-${Math.floor(Math.random() * 1000)}`;
    }

    usedIds.add(id);

    return {
      ...source,
      id,
      partnerCode,
      cardCode: `CARD${String(index + 1).padStart(3, "0")}`,
    };
  });
};

// Khoi tao lai du lieu mau moi khi tai ung dung
let partners: Partner[] = createSeedPartners();

const listeners = new Set<() => void>();

// Thong bao cac component dang theo doi du lieu
const notify = () => {
  listeners.forEach((listener) => listener());
};

// Dang ky component nhan thong bao khi du lieu thay doi
export const subscribePartners = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

// Tra ve danh sach doi tac hien tai
export const getPartners = (): Partner[] => partners;

// Them doi tac moi vao danh sach hien tai
export const addPartner = (values: PartnerFormValues): string => {
  const id = `PT${Date.now()}`;

  const newPartner: Partner = {
    ...values,
    id,
  };

  partners = [...partners, newPartner];
  notify();

  return id;
};

// Khoi phuc danh sach doi tac mau
export const resetPartners = () => {
  partners = createSeedPartners();
  notify();
};

// Xoa doi tac khoi danh sach hien tai
export const deletePartner = (id: string): void => {
  partners = partners.filter((partner) => partner.id !== id);
  notify();
};

// Cap nhat trang thai hoat dong cua doi tac
export const updatePartnerStatus = (
  id: string,
  isActive: boolean,
): void => {
  partners = partners.map((partner) =>
    partner.id === id ? { ...partner, isActive } : partner,
  );

  notify();
};

// Cap nhat thong tin doi tac
export const updatePartner = (
  id: string,
  values: Partial<Omit<Partner, "id">>,
): void => {
  partners = partners.map((partner) =>
    partner.id === id ? { ...partner, ...values } : partner,
  );

  notify();
};
