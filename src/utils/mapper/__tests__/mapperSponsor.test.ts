import {
  mapSponsorList,
  mapSponsorForm,
} from "../mapperSponsor";
import type { SponsorRecord, SponsorCustomer } from "../../../types/typesDonation";

describe("Tài Trợ & Quỹ - mapperSponsor.ts (Kiểm thử tìm lỗi & Biên)", () => {
  test("1.1 mapSponsorList ghép đúng tên khách hàng và email từ danh sách đối chiếu customers", () => {
    const records: SponsorRecord[] = [
      {
        id: 1,
        memberCode: "DN001",
        quantity: 5,
        unitPrice: 20000000,
        sponsorContent: "Tài trợ máy chiếu",
        productName: "Máy chiếu Sony",
        unitCalculation: "Bộ",
        sponsorDate: "2026-02-15T00:00:00.000Z",
      },
      {
        id: 2,
        memberCode: "DN002",
        memberName: "Tập đoàn Viettel",
        quantity: 1,
        unitPrice: 50000000,
        sponsorDate: "2026-03-01T00:00:00.000Z",
      },
    ];

    const customers: SponsorCustomer[] = [
      {
        code: "DN001",
        name: "Công ty Alta",
        email: "sponsor@alta.vn",
      },
    ];

    const list = mapSponsorList(records, customers);
    expect(list.length).toBe(2);

    expect(list[0].customerName).toBe("Công ty Alta");
    expect(list[0].email).toBe("sponsor@alta.vn");
    expect(list[0].product).toBe("Máy chiếu Sony");
    expect(list[0].unit).toBe("Bộ");

    expect(list[1].customerName).toBe("Tập đoàn Viettel");
  });

  test("1.2 mapSponsorForm đóng gói FormData đúng các key và format số nguyên", () => {
    const formData = mapSponsorForm(
      {
        loginCode: "DN001",
        sponsorContent: "Tài trợ kinh phí",
        product: "Tiền mặt",
        unit: "VNĐ",
        quantity: "1",
        unitPrice: "100000000",
        sponsorDate: "2026-01-20",
        attachments: [],
      },
      "DN001",
      "Công ty Alta"
    );

    expect(formData.get("MemberCode")).toBe("DN001");
    expect(formData.get("MemberName")).toBe("Công ty Alta");
    expect(formData.get("Quantity")).toBe("1");
    expect(formData.get("UnitPrice")).toBe("100000000");
    expect(formData.get("SponsorContent")).toBe("Tài trợ kinh phí");
    expect(formData.get("ProductName")).toBe("Tiền mặt");
    expect(formData.get("UnitCalculation")).toBe("VNĐ");
  });
});

