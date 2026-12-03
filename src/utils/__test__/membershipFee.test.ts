import {
  formatMembershipFeeAmount,
  membershipFeeStatusLabels,
} from "../membershipFee";

describe("membershipFeeStatusLabels", () => {
  test("pending hiển thị 'Chưa hoàn thành'", () => {
    expect(membershipFeeStatusLabels.pending).toBe("Chưa hoàn thành");
  });

  test("completed hiển thị 'Đã hoàn thành'", () => {
    expect(membershipFeeStatusLabels.completed).toBe("Đã hoàn thành");
  });

  test("chỉ có đúng hai trạng thái", () => {
    expect(Object.keys(membershipFeeStatusLabels).sort()).toEqual([
      "completed",
      "pending",
    ]);
  });

  test("hai nhãn không trùng nhau", () => {
    expect(membershipFeeStatusLabels.pending).not.toBe(
      membershipFeeStatusLabels.completed,
    );
  });
});

describe("formatMembershipFeeAmount", () => {
  test.each([
    [0, "0"],
    [5, "5"],
    [999, "999"],
    [1000, "1.000"],
    [12345, "12.345"],
    [1000000, "1.000.000"],
    [2500000, "2.500.000"],
    [1234567890, "1.234.567.890"],
  ])(
    "%d được định dạng thành '%s' (dấu chấm ngăn nghìn)",
    (amount, expected) => {
      expect(formatMembershipFeeAmount(amount)).toBe(expected);
    },
  );

  test("số âm giữ dấu trừ", () => {
    expect(formatMembershipFeeAmount(-1500)).toBe("-1.500");
  });

  test("-0 hiển thị là 0", () => {
    expect(formatMembershipFeeAmount(-0)).toBe("0");
  });

  test("số thập phân dùng dấu phẩy", () => {
    expect(formatMembershipFeeAmount(1234.5)).toBe("1.234,5");
  });

  test("không dùng dấu phẩy ngăn nghìn kiểu Mỹ", () => {
    expect(formatMembershipFeeAmount(1234567)).not.toContain(",");
  });

  test.each([undefined, null])(
    "giá trị %s (dữ liệu API thiếu) không làm hàm crash",
    (value) => {
      expect(() =>
        formatMembershipFeeAmount(value as unknown as number),
      ).not.toThrow();
    },
  );

  test.each([undefined, null])("giá trị %s hiển thị là 0", (value) => {
    expect(formatMembershipFeeAmount(value as unknown as number)).toBe("0");
  });

  test("NaN không hiển thị chữ 'NaN' trên bảng", () => {
    expect(formatMembershipFeeAmount(NaN)).not.toBe("NaN");
  });

  test("Infinity không hiển thị ký tự vô cực trên bảng", () => {
    expect(formatMembershipFeeAmount(Infinity)).toBe("0");
  });

  test('số dạng chuỗi từ API ("1500000") vẫn được định dạng', () => {
    expect(formatMembershipFeeAmount("1500000" as unknown as number)).toBe(
      "1.500.000",
    );
  });
});
