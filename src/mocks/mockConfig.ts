// Kiểm tra môi trường kiểm thử tự động (Jest / CI-CD)
export const isTestEnv = process.env.NODE_ENV === "test";

// Đọc cờ mock kết hợp giữa localStorage (đổi nhanh trên browser) và .env.local (file riêng của từng dev)
const getMockFlag = (key: string, envVal?: string): boolean => {
  if (typeof window !== "undefined") {
    const localVal = window.localStorage.getItem(`mock_${key}`);
    if (localVal !== null) {
      return localVal !== "false";
    }
  }
  if (envVal !== undefined) {
    return envVal !== "false";
  }
  return true;
};

// Cấu hình bật/tắt mock cho từng tính năng khi dev (true: Dùng Mock, false: Dùng API thật)
export const mockConfig = {
  enterprise: getMockFlag("enterprise", process.env.REACT_APP_MOCK_ENTERPRISE),
  individual: getMockFlag("individual", process.env.REACT_APP_MOCK_INDIVIDUAL),
  partner: getMockFlag("partner", process.env.REACT_APP_MOCK_PARTNER),
  committee: getMockFlag("committee", process.env.REACT_APP_MOCK_COMMITTEE),
  role: getMockFlag("role", process.env.REACT_APP_MOCK_ROLE),
  adminAccount: getMockFlag(
    "adminAccount",
    process.env.REACT_APP_MOCK_ADMIN_ACCOUNT,
  ),
  auth: getMockFlag("auth", process.env.REACT_APP_MOCK_AUTH),
  activity: getMockFlag("activity", process.env.REACT_APP_MOCK_ACTIVITY),
  meeting: getMockFlag("meeting", process.env.REACT_APP_MOCK_MEETING),
  search: getMockFlag("search", process.env.REACT_APP_MOCK_SEARCH),
  memberFee: getMockFlag("memberFee", process.env.REACT_APP_MOCK_MEMBER_FEE),
  membershipLevel: getMockFlag(
    "membershipLevel",
    process.env.REACT_APP_MOCK_MEMBERSHIP_LEVEL,
  ),
  payment: getMockFlag("payment", process.env.REACT_APP_MOCK_PAYMENT),
  sponsor: getMockFlag("sponsor", process.env.REACT_APP_MOCK_SPONSOR),
  category: getMockFlag("category", process.env.REACT_APP_MOCK_CATEGORY),
  club: getMockFlag("club", process.env.REACT_APP_MOCK_CLUB),
  notification: getMockFlag(
    "notification",
    process.env.REACT_APP_MOCK_NOTIFICATION,
  ),
  document: getMockFlag("document", process.env.REACT_APP_MOCK_DOCUMENT),
  contact: getMockFlag("contact", process.env.REACT_APP_MOCK_CONTACT),
};

// Kiểm tra endpoint có được chuyển tiếp (passthrough) ra backend thật hay không
export const shouldPassthrough = (
  feature: keyof typeof mockConfig,
): boolean => {
  if (isTestEnv) {
    return false;
  }
  return !mockConfig[feature];
};
