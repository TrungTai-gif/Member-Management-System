/**
 * Nhận diện dấu phân cách theo dòng đầu tiên: Excel cài tiếng Việt lưu CSV bằng dấu ";".
 * Chỉ đếm các ký tự nằm ngoài dấu ngoặc kép, mặc định là dấu ",".
 */
const detectDelimiter = (text: string): string => {
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;
  for (const ch of text) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (ch === "\n" || ch === "\r")) break;
    else if (!inQuotes && ch === ",") commas++;
    else if (!inQuotes && ch === ";") semicolons++;
  }
  return semicolons > commas ? ";" : ",";
};

export type CsvRecord = { cells: string[]; line: number };

/**
 * Đọc CSV và giữ số thứ tự hàng gốc (bắt đầu từ 1, tính cả hàng trống đã bị bỏ)
 * để báo lỗi đúng với số hàng người dùng thấy trong Excel.
 */
export const parseCsvRecords = (input: string): CsvRecord[] => {
  // 1. Loại bỏ BOM ở đầu file CSV nếu có
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  // 2. Khởi tạo dữ liệu
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  // 3. Duyệt từng ký tự trong nội dung CSV
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // 4. Nếu đang ở bên trong dấu ngoặc kép
    if (inQuotes) {
      // 4.1. Nếu gặp dấu ngoặc kép
      if (ch === '"') {
        const nextChar = text[i + 1];
        // 4.1.1. Hai dấu ngoặc kép liên tiếp biểu thị một dấu ngoặc kép trong dữ liệu
        if (nextChar === '"') {
          cell += '"';
          // Bỏ qua dấu ngoặc kép thứ hai
          i++;
        } else {
          // Dấu ngoặc kép đóng, kết thúc vùng dữ liệu được bao bởi dấu ngoặc kép
          inQuotes = false;
        }
      } else {
        // 4.2. Nếu là ký tự bình thường, thêm vào ô hiện tại
        cell += ch;
      }
    } else {
      // 5. Nếu đang ở bên ngoài dấu ngoặc kép
      // 5.1. Dấu ngoặc kép chỉ có nghĩa là mở vùng trích dẫn khi nằm ở đầu ô,
      // dấu ngoặc kép nằm giữa dữ liệu thì được giữ lại như ký tự thường
      if (ch === '"' && cell.trim() === "") {
        inQuotes = true;
      }
      // 5.2. Gặp dấu phân cách, kết thúc ô hiện tại
      else if (ch === delimiter) {
        row.push(cell);
        // Reset ô để đọc dữ liệu tiếp theo
        cell = "";
      }
      // 5.3. Gặp ký tự xuống dòng, kết thúc hàng hiện tại
      else if (ch === "\n" || ch === "\r") {
        // Nếu là xuống dòng kiểu Windows (\r\n), bỏ qua ký tự \n tiếp theo
        if (ch === "\r" && text[i + 1] === "\n") {
          i++;
        }
        // Thêm ô cuối cùng vào hàng
        row.push(cell);
        // Thêm hàng hiện tại vào danh sách các hàng
        rows.push(row);
        // Reset hàng và ô để đọc hàng tiếp theo
        row = [];
        cell = "";
      }
      // 5.4. Ký tự bình thường, thêm vào ô hiện tại
      else {
        cell += ch;
      }
    }
  }
  // 6. Xử lý hàng cuối cùng nếu còn dữ liệu
  // Vì file CSV có thể không kết thúc bằng ký tự xuống dòng
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // 7. Loại bỏ các hàng hoàn toàn trống, vẫn giữ số hàng gốc của các hàng còn lại
  const nonEmptyRows: CsvRecord[] = [];
  rows.forEach((currentRow, index) => {
    // Kiểm tra xem hàng có ít nhất một ô chứa dữ liệu hay không
    const hasData = currentRow.some((currentCell) => {
      return currentCell.trim() !== "";
    });
    if (hasData) nonEmptyRows.push({ cells: currentRow, line: index + 1 });
  });
  // 8. Trả về dữ liệu CSV đã parse
  return nonEmptyRows;
};

export const parseCsv = (input: string): string[][] =>
  parseCsvRecords(input).map((record) => record.cells);
