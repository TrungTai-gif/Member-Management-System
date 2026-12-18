import { http, HttpResponse, delay } from "msw";
import { initialCommittees } from "../data/committee.mock";
import type { ExecutiveCommitee } from "../../services/generated";

let committees: ExecutiveCommitee[] = [...initialCommittees];

export const getMockCommittees = (): ExecutiveCommitee[] => [...committees];

const isWildcard = (val?: string | null) => val === "___@_@___";

// Chuyển đổi tệp ảnh đại diện sang chuỗi base64 data URI
const fileToBase64 = async (blob: Blob): Promise<string> => {
  const buffer = await blob.arrayBuffer();
  if (typeof Buffer !== "undefined") {
    return `data:${blob.type || "image/png"};base64,${Buffer.from(buffer).toString("base64")}`;
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:${blob.type || "image/png"};base64,${btoa(binary)}`;
};

export const committeeHandlers = [
  // 1. Danh sách ban chấp hành phân trang: GET /api/Member/members/:memberType/:statusParam
  http.get(
    "/api/Member/members/:memberType/:statusParam",
    async ({ params, request }) => {
      await delay(100);
      const url = new URL(request.url);
      const searchText = url.searchParams
        .get("searchText")
        ?.trim()
        .toLowerCase();
      const pageNumber = Number(url.searchParams.get("pageNumber")) || 1;
      const pageSize = Number(url.searchParams.get("pageSize")) || 6;
      const statusParam = Number(params.statusParam) || 0; // 0: tất cả, 1: đang hoạt động, 2: ngưng hoạt động

      let filtered = [...committees];

      if (!isWildcard(searchText)) {
        filtered = filtered.filter(
          (item) =>
            item.fullName?.toLowerCase().includes(searchText!) ||
            item.loginCode?.toLowerCase().includes(searchText!) ||
            item.phone?.toLowerCase().includes(searchText!),
        );
      }

      if (statusParam === 1) {
        filtered = filtered.filter((item) => item.operationStatus === true);
      } else if (statusParam === 2) {
        filtered = filtered.filter((item) => item.operationStatus === false);
      }

      const start = (pageNumber - 1) * pageSize;
      return HttpResponse.json(filtered.slice(start, start + pageSize));
    },
  ),

  // 2. Đếm số lượng ban chấp hành: GET /api/Member/count/bch/:memberType/:statusParam
  http.get(
    "/api/Member/count/bch/:memberType/:statusParam",
    async ({ params, request }) => {
      const url = new URL(request.url);
      const searchText = url.searchParams
        .get("searchText")
        ?.trim()
        .toLowerCase();
      const statusParam = Number(params.statusParam) || 0;

      let filtered = [...committees];

      if (!isWildcard(searchText)) {
        filtered = filtered.filter(
          (item) =>
            item.fullName?.toLowerCase().includes(searchText!) ||
            item.loginCode?.toLowerCase().includes(searchText!),
        );
      }

      if (statusParam === 1) {
        filtered = filtered.filter((item) => item.operationStatus === true);
      } else if (statusParam === 2) {
        filtered = filtered.filter((item) => item.operationStatus === false);
      }

      // getCountCommittee: typeof data === "number" ? data : data?.count ?? 0
      return HttpResponse.json(filtered.length);
    },
  ),

  // 2b. Tìm kiếm hội viên gốc để tự điền BCH: GET /api/Member/lookup-source
  http.get("/api/Member/lookup-source", ({ request }) => {
    const keyword = (new URL(request.url).searchParams.get("keyword") ?? "")
      .trim()
      .toLowerCase();
    const sources = [
      {
        sourceLoginCode: "DN001",
        sourceMemberType: "Enterprise",
        fullName: "Nguyễn Quỳnh Anh",
        dateOfBirth: "1980-05-10T00:00:00Z",
        gender: false,
        phone: "0901234567",
        email: "dn001@example.com",
        organisationName: "Công ty Cổ phần Alta",
        leaderPosition: "Giám đốc",
      },
      {
        sourceLoginCode: "CN010",
        sourceMemberType: "Individual",
        fullName: "Nguyễn Minh Khôi",
        dateOfBirth: "1991-03-12T00:00:00Z",
        gender: true,
        phone: "0880358629",
        email: "lienhe.di101@example.com",
        organisationName: "Tự do",
        leaderPosition: "Chuyên viên",
      },
    ];
    const filtered = keyword
      ? sources.filter(
          (item) =>
            item.sourceLoginCode.toLowerCase().includes(keyword) ||
            item.fullName.toLowerCase().includes(keyword) ||
            item.organisationName.toLowerCase().includes(keyword),
        )
      : sources;
    return HttpResponse.json(filtered);
  }),

  // 3. Xem chi tiết ban chấp hành theo loginCode: GET /api/Member/member/:loginCode
  http.get("/api/Member/member/:loginCode", async ({ params }) => {
    const found = committees.find(
      (item) => item.loginCode === params.loginCode,
    );
    if (!found) {
      return new HttpResponse("Không tìm thấy thông tin ban chấp hành", {
        status: 404,
      });
    }
    return HttpResponse.json(found);
  }),

  // 4. Thêm mới ban chấp hành: POST /api/Member
  http.post("/api/Member", async ({ request }) => {
    try {
      const formData = await request.formData();
      const getVal = (k1: string, k2: string) =>
        ((formData.get(k1) as string) || (formData.get(k2) as string) || "");

      const loginCode = getVal("loginCode", "LoginCode") || `BCH_${Date.now()}`;
      const fullName = getVal("fullName", "FullName");
      const email = getVal("email", "Email");
      const phone = getVal("phone", "Phone");
      const position =
        getVal("leaderPosition", "LeaderPosition") ||
        getVal("position", "Position");
      const organisationName = getVal("organisationName", "OrganisationName");
      const organisationRole = getVal("organisationRole", "OrganisationRole");
      const cardCode = getVal("cardCode", "CardCode");
      const incumbencyRaw = getVal("incumbency", "Incumbency");
      const incumbency = incumbencyRaw
        ? incumbencyRaw.split(";").map((s) => s.trim()).filter(Boolean)
        : [];

      const dateOfBirth =
        getVal("dateOfBirth", "DateOfBirth") || new Date().toISOString();

      const opStatusRaw = getVal("operationStatus", "OperationStatus");
      const operationStatus =
        opStatusRaw !== "" ? opStatusRaw === "true" || opStatusRaw === "1" : true;

      const canCheckInRaw = getVal("canCheckIn", "CanCheckIn");
      const canCheckIn =
        canCheckInRaw === "true" || canCheckInRaw === "1";

      const genderRaw =
        getVal("gender", "Gender") || getVal("leaderGender", "LeaderGender");
      const gender = genderRaw === "true" || genderRaw === "1";

      let avatarUrl = getVal("avatarUrl", "AvatarUrl");
      const avatarFile =
        formData.get("avatarImage") ?? formData.get("AvatarImage");
      if (
        avatarFile &&
        typeof avatarFile === "object" &&
        "size" in avatarFile &&
        (avatarFile as File).size > 0
      ) {
        avatarUrl = await fileToBase64(avatarFile as Blob);
      }

      committees.unshift({
        loginCode,
        fullName,
        email,
        phone,
        position,
        organisationName,
        organisationRole,
        cardCode,
        incumbency,
        dateOfBirth,
        operationStatus,
        canCheckIn,
        gender,
        avatarUrl,
      });

      return new HttpResponse("added", { status: 200 });
    } catch {
      return new HttpResponse("added", { status: 200 });
    }
  }),

  // 5. Cập nhật ban chấp hành: PUT /api/Member/:loginCode
  http.put("/api/Member/:loginCode", async ({ params, request }) => {
    const index = committees.findIndex(
      (item) => item.loginCode === params.loginCode,
    );
    if (index === -1) {
      return new HttpResponse("Không tìm thấy ban chấp hành", { status: 404 });
    }
    try {
      const formData = await request.formData();
      const getVal = (k1: string, k2: string) => {
        const v = formData.get(k1) ?? formData.get(k2);
        return v !== null ? (v as string) : undefined;
      };

      const fullName =
        getVal("fullName", "FullName") ?? committees[index].fullName;
      const phone = getVal("phone", "Phone") ?? committees[index].phone;
      const email = getVal("email", "Email") ?? committees[index].email;
      const organisationRole =
        getVal("organisationRole", "OrganisationRole") ??
        committees[index].organisationRole;
      const organisationName =
        getVal("organisationName", "OrganisationName") ??
        committees[index].organisationName;
      const position =
        getVal("leaderPosition", "LeaderPosition") ??
        getVal("position", "Position") ??
        committees[index].position;
      const cardCode =
        getVal("cardCode", "CardCode") ?? committees[index].cardCode;
      const incumbencyRaw = getVal("incumbency", "Incumbency");
      const incumbency =
        incumbencyRaw !== undefined
          ? incumbencyRaw.split(";").map((s) => s.trim()).filter(Boolean)
          : committees[index].incumbency;

      const dateOfBirth =
        getVal("dateOfBirth", "DateOfBirth") ?? committees[index].dateOfBirth;

      const opStatusRaw = getVal("operationStatus", "OperationStatus");
      const operationStatus =
        opStatusRaw !== undefined
          ? opStatusRaw === "true" || opStatusRaw === "1"
          : committees[index].operationStatus;

      const canCheckInRaw = getVal("canCheckIn", "CanCheckIn");
      const canCheckIn =
        canCheckInRaw !== undefined
          ? canCheckInRaw === "true" || canCheckInRaw === "1"
          : committees[index].canCheckIn;

      const genderRaw =
        getVal("gender", "Gender") ?? getVal("leaderGender", "LeaderGender");
      const gender =
        genderRaw !== undefined
          ? genderRaw === "true" || genderRaw === "1"
          : committees[index].gender;

      let avatarUrl = committees[index].avatarUrl;
      const avatarFile =
        formData.get("avatarImage") ?? formData.get("AvatarImage");
      if (
        avatarFile &&
        typeof avatarFile === "object" &&
        "size" in avatarFile &&
        (avatarFile as File).size > 0
      ) {
        avatarUrl = await fileToBase64(avatarFile as Blob);
      } else {
        const urlVal = getVal("avatarUrl", "AvatarUrl");
        if (urlVal !== undefined) {
          avatarUrl = urlVal;
        }
      }

      committees[index] = {
        ...committees[index],
        fullName,
        phone,
        email,
        organisationRole,
        organisationName,
        position,
        cardCode,
        incumbency,
        dateOfBirth,
        operationStatus,
        canCheckIn,
        gender,
        avatarUrl,
      };
    } catch {}

    return HttpResponse.json(committees[index]);
  }),
];
