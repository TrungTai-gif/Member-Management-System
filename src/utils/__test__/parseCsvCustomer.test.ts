import { parseCsv } from "../parseCsvCustomer";

describe("parseCsvCustomer.ts - parseCsv", () => {
  /* ======================================================================
     1. Trường hợp cơ bản
     ====================================================================== */
  describe("1. Trường hợp cơ bản", () => {
    test("1.1 chuỗi rỗng trả về mảng rỗng", () => {
      expect(parseCsv("")).toEqual([]);
    });

    test("1.2 một dòng một ô", () => {
      expect(parseCsv("abc")).toEqual([["abc"]]);
    });

    test("1.3 một dòng nhiều ô", () => {
      expect(parseCsv("a,b,c")).toEqual([["a", "b", "c"]]);
    });

    test("1.4 nhiều dòng nhiều cột", () => {
      expect(parseCsv("a,b\n1,2\n3,4")).toEqual([
        ["a", "b"],
        ["1", "2"],
        ["3", "4"],
      ]);
    });

    test("1.5 chỉ có dòng tiêu đề vẫn trả về 1 dòng", () => {
      expect(parseCsv("Mã,Tên,Email")).toEqual([["Mã", "Tên", "Email"]]);
    });

    test("1.6 không tự cắt khoảng trắng đầu/cuối của ô", () => {
      expect(parseCsv(" a , b ")).toEqual([[" a ", " b "]]);
    });

    test("1.7 các dòng có số cột khác nhau được giữ nguyên số cột của từng dòng", () => {
      expect(parseCsv("a,b,c\n1,2\n3")).toEqual([
        ["a", "b", "c"],
        ["1", "2"],
        ["3"],
      ]);
    });
  });

  /* ======================================================================
     2. Ký tự xuống dòng
     ====================================================================== */
  describe("2. Ký tự xuống dòng", () => {
    test("2.1 xuống dòng kiểu Windows (\\r\\n) không sinh dòng thừa", () => {
      expect(parseCsv("a,b\r\n1,2\r\n")).toEqual([
        ["a", "b"],
        ["1", "2"],
      ]);
    });

    test("2.2 xuống dòng kiểu Unix (\\n)", () => {
      expect(parseCsv("a,b\n1,2\n")).toEqual([
        ["a", "b"],
        ["1", "2"],
      ]);
    });

    test("2.3 xuống dòng kiểu Mac cũ (\\r)", () => {
      expect(parseCsv("a,b\r1,2\r")).toEqual([
        ["a", "b"],
        ["1", "2"],
      ]);
    });

    test("2.4 trộn nhiều kiểu xuống dòng trong cùng một file", () => {
      expect(parseCsv("a\r\nb\nc\rd")).toEqual([["a"], ["b"], ["c"], ["d"]]);
    });

    test("2.5 có hoặc không có dòng trống cuối file cho cùng kết quả", () => {
      expect(parseCsv("a,b\n1,2")).toEqual(parseCsv("a,b\n1,2\n"));
      expect(parseCsv("a,b\n1,2")).toEqual(parseCsv("a,b\n1,2\r\n\r\n"));
    });

    test("2.6 xuống dòng nằm trong ô có dấu ngoặc kép được giữ nguyên trong ô", () => {
      expect(parseCsv('a,"dòng 1\ndòng 2",c')).toEqual([
        ["a", "dòng 1\ndòng 2", "c"],
      ]);
    });

    test("2.7 \\r\\n nằm trong ô có dấu ngoặc kép không bị mất ký tự", () => {
      expect(parseCsv('"x\r\ny",z')).toEqual([["x\r\ny", "z"]]);
    });

    test("2.8 ô nhiều dòng không làm lệch các dòng phía sau", () => {
      expect(parseCsv('a,"1\n2\n3"\nb,c')).toEqual([
        ["a", "1\n2\n3"],
        ["b", "c"],
      ]);
    });
  });

  /* ======================================================================
     3. Dấu ngoặc kép
     ====================================================================== */
  describe("3. Dấu ngoặc kép", () => {
    test("3.1 ô có dấu phẩy bên trong khi được bao ngoặc kép", () => {
      expect(parseCsv('a,"b,c",d')).toEqual([["a", "b,c", "d"]]);
    });

    test("3.2 hai dấu ngoặc kép liên tiếp là một dấu ngoặc kép trong dữ liệu", () => {
      expect(parseCsv('"Anh ""Tí"" Nguyễn"')).toEqual([['Anh "Tí" Nguyễn']]);
    });

    test('3.3 ô chỉ chứa một dấu ngoặc kép ("""")', () => {
      expect(parseCsv('""""')).toEqual([['"']]);
    });

    test("3.4 ô rỗng được bao ngoặc kép ở giữa dòng", () => {
      expect(parseCsv('a,"",c')).toEqual([["a", "", "c"]]);
    });

    test("3.5 ô rỗng được bao ngoặc kép ở cuối dòng cuối file", () => {
      expect(parseCsv('a,""')).toEqual([["a", ""]]);
    });

    test("3.6 ô rỗng được bao ngoặc kép ở đầu dòng", () => {
      expect(parseCsv('"",b')).toEqual([["", "b"]]);
    });

    test("3.7 ô có khoảng trắng đầu/cuối trong ngoặc kép được giữ nguyên", () => {
      expect(parseCsv('"  a  ",b')).toEqual([["  a  ", "b"]]);
    });

    test("3.8 ô có cả dấu phẩy, ngoặc kép và xuống dòng", () => {
      expect(parseCsv('"a,""b""\nc",d')).toEqual([['a,"b"\nc', "d"]]);
    });

    test("3.9 dấu ngoặc kép đóng ở cuối file không có xuống dòng", () => {
      expect(parseCsv('a,b\n"x,y"')).toEqual([["a", "b"], ["x,y"]]);
    });

    test("3.10 có khoảng trắng trước ngoặc kép mở vẫn giữ dấu phẩy trong ô", () => {
      const rows = parseCsv('a, "b,c",d');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveLength(3);
      expect(rows[0][1].trim()).toBe("b,c");
    });

    test("3.11 dấu ngoặc kép chưa đóng không làm văng exception", () => {
      expect(() => parseCsv('a,"b\nc,d')).not.toThrow();
    });
  });

  /* ======================================================================
     4. BOM
     ====================================================================== */
  describe("4. BOM", () => {
    test("4.1 BOM ở đầu file bị loại bỏ", () => {
      expect(parseCsv("﻿Mã,Tên\n1,A")).toEqual([
        ["Mã", "Tên"],
        ["1", "A"],
      ]);
    });

    test("4.2 BOM đứng trước ô đầu có ngoặc kép vẫn đọc đúng ô đầu", () => {
      expect(parseCsv('﻿"Mã","Tên"')).toEqual([["Mã", "Tên"]]);
    });

    test("4.3 file chỉ có BOM trả về mảng rỗng", () => {
      expect(parseCsv("﻿")).toEqual([]);
    });

    test("4.4 ô đầu tiên không còn chứa ký tự BOM", () => {
      expect(parseCsv("﻿abc")[0][0]).toBe("abc");
    });
  });

  /* ======================================================================
     5. Dòng trống
     ====================================================================== */
  describe("5. Dòng trống", () => {
    test("5.1 dòng trống ở giữa file bị bỏ qua", () => {
      expect(parseCsv("a,b\n\n1,2")).toEqual([
        ["a", "b"],
        ["1", "2"],
      ]);
    });

    test("5.2 nhiều dòng trống liên tiếp bị bỏ qua", () => {
      expect(parseCsv("a\n\n\n\nb")).toEqual([["a"], ["b"]]);
    });

    test("5.3 dòng chỉ có khoảng trắng bị bỏ qua", () => {
      expect(parseCsv("a\n   \t \nb")).toEqual([["a"], ["b"]]);
    });

    test("5.4 dòng chỉ gồm các dấu phẩy (Excel hay xuất ra) bị bỏ qua", () => {
      expect(parseCsv("a,b,c\n,,\n1,2,3")).toEqual([
        ["a", "b", "c"],
        ["1", "2", "3"],
      ]);
    });

    test("5.5 dòng có ít nhất một ô có dữ liệu thì được giữ lại đủ số cột", () => {
      expect(parseCsv("a,b,c\n,x,")).toEqual([
        ["a", "b", "c"],
        ["", "x", ""],
      ]);
    });

    test("5.6 file chỉ toàn dòng trống trả về mảng rỗng", () => {
      expect(parseCsv("\n\n\r\n   \n")).toEqual([]);
    });

    test("5.7 dòng toàn ô rỗng được bao ngoặc kép bị bỏ qua", () => {
      expect(parseCsv('a\n"",""\nb')).toEqual([["a"], ["b"]]);
    });
  });

  /* ======================================================================
     6. Ô rỗng và dấu phẩy ở cuối
     ====================================================================== */
  describe("6. Ô rỗng và dấu phẩy ở cuối", () => {
    test("6.1 ô rỗng ở giữa", () => {
      expect(parseCsv("a,,c")).toEqual([["a", "", "c"]]);
    });

    test("6.2 dấu phẩy ở cuối dòng sinh thêm một ô rỗng", () => {
      expect(parseCsv("a,b,\n1,2,")).toEqual([
        ["a", "b", ""],
        ["1", "2", ""],
      ]);
    });

    test("6.3 dấu phẩy cuối cùng của file (không xuống dòng) sinh ô rỗng cuối", () => {
      expect(parseCsv("a,b,")).toEqual([["a", "b", ""]]);
    });

    test("6.4 nhiều ô rỗng liên tiếp giữ đúng vị trí cột", () => {
      expect(parseCsv("a,,,,e")).toEqual([["a", "", "", "", "e"]]);
    });

    test("6.5 ô rỗng ở đầu dòng", () => {
      expect(parseCsv(",b,c")).toEqual([["", "b", "c"]]);
    });
  });

  /* ======================================================================
     7. Dữ liệu tiếng Việt và ký tự đặc biệt
     ====================================================================== */
  describe("7. Dữ liệu tiếng Việt và ký tự đặc biệt", () => {
    test("7.1 giữ nguyên chữ có dấu", () => {
      expect(parseCsv("Nguyễn Thị Hương,Đà Nẵng")).toEqual([
        ["Nguyễn Thị Hương", "Đà Nẵng"],
      ]);
    });

    test("7.2 giữ nguyên emoji và ký tự ngoài BMP", () => {
      expect(parseCsv("😀,𠀀")).toEqual([["😀", "𠀀"]]);
    });

    test("7.3 giữ nguyên số điện thoại có số 0 đầu và dấu +", () => {
      expect(parseCsv("0903123456,+84903123456")).toEqual([
        ["0903123456", "+84903123456"],
      ]);
    });

    test("7.4 ô chứa dấu nháy đơn, chấm phẩy, tab không bị tách", () => {
      expect(parseCsv("O'Neil;x\ty,b")).toEqual([["O'Neil;x\ty", "b"]]);
    });

    test("7.5 công thức Excel hoặc dấu bằng đầu ô được giữ nguyên", () => {
      expect(parseCsv("=SUM(A1:A2),+1,-2,@x")).toEqual([
        ["=SUM(A1:A2)", "+1", "-2", "@x"],
      ]);
    });
  });

  /* ======================================================================
     8. Tệp CSV thực tế
     ====================================================================== */
  describe("8. Tệp CSV thực tế", () => {
    // Excel cài ngôn ngữ Việt Nam dùng dấu chấm phẩy làm dấu phân cách khi lưu CSV.
    test("8.1 tệp CSV dùng dấu chấm phẩy được tách thành nhiều cột", () => {
      const rows = parseCsv("Mã;Tên;Email\nCLB01;Bóng đá;a@x.com");
      expect(rows).toEqual([
        ["Mã", "Tên", "Email"],
        ["CLB01", "Bóng đá", "a@x.com"],
      ]);
    });

    test("8.2 dấu ngoặc kép nằm giữa ô không bao ngoặc được coi là ký tự thường", () => {
      expect(parseCsv('Công ty "ABC" Ltd,0903')).toEqual([
        ['Công ty "ABC" Ltd', "0903"],
      ]);
    });

    test("8.3 một dấu ngoặc kép lẻ giữa ô không nuốt các dòng phía sau", () => {
      expect(parseCsv('Ống 5" thép,1\nB,2\nC,3')).toEqual([
        ['Ống 5" thép', "1"],
        ["B", "2"],
        ["C", "3"],
      ]);
    });

    test("8.4 một file xuất từ Excel có BOM, CRLF, ô nhiều dòng và dòng trống cuối", () => {
      const csv =
        '﻿"Mã","Tên","Ghi chú"\r\n' +
        '"CLB01","Bóng đá","Họp ""thứ 7""\r\ntại sân A"\r\n' +
        '"CLB02","Cờ vua",""\r\n' +
        ",,\r\n";
      expect(parseCsv(csv)).toEqual([
        ["Mã", "Tên", "Ghi chú"],
        ["CLB01", "Bóng đá", 'Họp "thứ 7"\r\ntại sân A'],
        ["CLB02", "Cờ vua", ""],
      ]);
    });
  });

  /* ======================================================================
     9. Tính chất chung
     ====================================================================== */
  describe("9. Tính chất chung", () => {
    test("9.1 gọi nhiều lần cho cùng kết quả (không giữ trạng thái giữa các lần gọi)", () => {
      const csv = 'a,"b\nc"\n1,2';
      expect(parseCsv(csv)).toEqual(parseCsv(csv));
    });

    test("9.2 một lần gọi dùng dấu ngoặc kép chưa đóng không ảnh hưởng lần sau", () => {
      parseCsv('a,"chưa đóng');
      expect(parseCsv("x,y")).toEqual([["x", "y"]]);
    });

    test("9.3 xử lý 20.000 dòng trong thời gian hợp lý", () => {
      const lines: string[] = [];
      for (let i = 0; i < 20000; i++) {
        lines.push(`CLB${i},"Tên ${i}, có phẩy",a${i}@x.com,0903123456`);
      }
      const start = Date.now();
      const rows = parseCsv(lines.join("\r\n"));
      expect(Date.now() - start).toBeLessThan(2000);
      expect(rows).toHaveLength(20000);
      expect(rows[19999]).toEqual([
        "CLB19999",
        "Tên 19999, có phẩy",
        "a19999@x.com",
        "0903123456",
      ]);
    });

    test("9.4 mọi dòng trả về đều là mảng chuỗi", () => {
      parseCsv('a,"b"\n,c\n"",').forEach((row) => {
        expect(Array.isArray(row)).toBe(true);
        row.forEach((cell) => expect(typeof cell).toBe("string"));
      });
    });
  });
});
