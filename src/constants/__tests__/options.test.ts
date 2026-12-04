import { addressOptions } from "../options";

describe("addressOptions", () => {
  test("contains exactly 34 unique Vietnam provinces and centrally governed cities", () => {
    expect(addressOptions).toHaveLength(34);
    expect(new Set(addressOptions.map((o) => o.value)).size).toBe(34);
    expect(new Set(addressOptions.map((o) => o.label)).size).toBe(34);
    expect(addressOptions.map((o) => o.label)).toEqual(
      expect.arrayContaining([
        "Hà Nội",
        "TP. Hồ Chí Minh",
        "Đà Nẵng",
        "Cần Thơ",
        "Hải Phòng",
        "Huế",
        "Tuyên Quang",
        "An Giang",
        "Cà Mau",
      ]),
    );
  });
});

