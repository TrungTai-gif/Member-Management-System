/** Các hàm xử lý ngày giờ dùng chung */

type DateInput = Date | string;

const toDate = (d: DateInput): Date => (d instanceof Date ? d : new Date(d));

/** Thêm số 0 phía trước: 5 -> "05" */
export const pad2 = (n: number | string): string => String(n).padStart(2, "0");

/** 14/08/2022 */
export const formatDate = (d: DateInput): string => {
  const x = toDate(d);
  return `${pad2(x.getDate())}/${pad2(x.getMonth() + 1)}/${x.getFullYear()}`;
};

/** 09:32 */
export const formatTime = (d: DateInput): string => {
  const x = toDate(d);
  return `${pad2(x.getHours())}:${pad2(x.getMinutes())}`;
};

/** 09:32 - 14/08/2022 */
export const formatDateTime = (d: DateInput): string =>
  `${formatTime(d)} - ${formatDate(d)}`;

/** yyyy-mm-dd (giờ local) - dùng làm key gom sự kiện và value của input date */
export const toDateKey = (d: DateInput): string => {
  const x = toDate(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
};

/** So sánh 2 ngày có cùng ngày/tháng/năm không */
export const isSameDay = (a: DateInput, b: DateInput): boolean =>
  toDateKey(a) === toDateKey(b);

/**
 * Sinh lưới lịch của tháng: 6 tuần x 7 ngày, bắt đầu từ Thứ 2.
 * @param month 1-12
 */
export const getMonthMatrix = (month: number, year: number): Date[][] => {
  const firstDay = new Date(year, month - 1, 1);
  const offset = (firstDay.getDay() + 6) % 7; // Thứ 2 = 0
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: Date[] = [];
    for (let d = 0; d < 7; d++) {
      week.push(new Date(year, month - 1, 1 - offset + w * 7 + d));
    }
    weeks.push(week);
  }
  return weeks;
};

/** Ghép ngày (yyyy-mm-dd) + giờ + phút thành Date */
export const buildDateTime = (
  date: string,
  hour: string,
  minute: string,
): Date => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, Number(hour) || 0, Number(minute) || 0);
};

/** Tách Date thành ngày (yyyy-mm-dd), giờ, phút để đổ vào form */
export const splitDateTime = (d: DateInput) => {
  const x = toDate(d);
  return {
    date: toDateKey(x),
    hour: pad2(x.getHours()),
    minute: pad2(x.getMinutes()),
  };
};

/** Danh sách năm cho Select: [center - range, ..., center + range] */
export const getYearOptions = (
  center: number = new Date().getFullYear(),
  range = 5,
): { value: string; label: string }[] =>
  Array.from({ length: range * 2 + 1 }, (_, i) => {
    const y = String(center - range + i);
    return { value: y, label: y };
  });

/** Ngày d có nằm trong khoảng [start, end] không (so theo ngày, end rỗng = 1 ngày) */
export const isDayInRange = (
  d: DateInput,
  start: DateInput,
  end?: DateInput,
): boolean => {
  const k = toDateKey(d);
  const s = toDateKey(start);
  const e = end ? toDateKey(end) : s;
  return k >= s && k <= (e < s ? s : e);
};
