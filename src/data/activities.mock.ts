import type {
  ActivityGuest,
  ActivityRecord,
  ActivityValues,
  Audience,
} from "../types/typesActivity";

export const audienceOptions: Array<{
  label: string;
  value: Audience | "all";
}> = [
  { label: "Tất cả", value: "all" },
  { label: "Ban chấp hành", value: "committee" },
  { label: "Khách hàng đơn vị", value: "unit" },
  { label: "Khách hàng liên kết", value: "linked" },
  { label: "Khách hàng cá nhân", value: "individual" },
  { label: "Đối tác doanh nghiệp", value: "business-partner" },
  { label: "Đối tác cá nhân", value: "individual-partner" },
];

export const audienceValues = audienceOptions.flatMap((option) =>
  option.value === "all" ? [] : [option.value]
);

const now = new Date();
const guestNames = ["Nguyễn Thị A", "Nguyễn Đặng Cát Tường"];
const customerNames = [
  "Nguyễn Việt Tiến",
  "Trần Ngọc Anh",
  "Nguyễn Vinh",
  "Lê Mạnh Tiến",
  "Phạm Lan Hương",
  "Nguyễn Thùy Linh",
];
const activityNames = [
  "Hoạt động 6",
  "Hoạt động 8",
  "Hoạt động 7",
  "Hoạt động 9",
  "Hoạt động 4",
  "Hoạt động 5",
];
let nextActivity = 7;
let nextGuest = 100;

// Tạo ngày giờ địa phương cho Input datetime-local, không chuyển lệch múi giờ.
const localDate = (date: Date): string => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Tạo mốc mẫu tương đối để danh sách có đủ ba trạng thái khi chạy giao diện.
const dateAfter = (days: number): string => {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(10, 0, 0, 0);
  return localDate(date);
};

// Tạo form rỗng mới để các lần thêm không dùng chung mảng người tham dự.
export const emptyActivity = (): ActivityValues => ({
  name: "",
  startsAt: "",
  endsAt: "",
  location: "",
  content: "",
  audience: [],
  attachment: null,
  guests: [],
});

// Cấp ID riêng cho người ngoài hệ thống được thêm trong form Activity.
export const createGuest = (): ActivityGuest => ({
  id: `guest-${nextGuest++}`,
  name: "",
  email: "",
});

// Tạo bản sao dữ liệu chỉnh sửa; không thay đổi bản ghi khi người dùng hủy form.
const cloneValues = (values: ActivityValues): ActivityValues => ({
  name: values.name,
  startsAt: values.startsAt,
  endsAt: values.endsAt,
  location: values.location,
  content: values.content,
  audience: [...values.audience],
  attachment: values.attachment ? { ...values.attachment } : null,
  guests: values.guests.map((guest) => ({ ...guest })),
});

// Sao chép cả người tham gia theo đúng ID hoạt động đang được đọc.
const cloneActivity = (record: ActivityRecord): ActivityRecord => ({
  ...cloneValues(record),
  id: record.id,
  participants: record.participants.map((person) => ({ ...person })),
});

// Chỉ Activity sử dụng dữ liệu này; không ghi vào danh sách khách hàng của module khác.
const activities: ActivityRecord[] = activityNames.map((name, index) => {
  const upcoming = index === 2;
  const startsAt = dateAfter(upcoming ? 7 : index === 1 ? -10 : -1);
  const endsAt = dateAfter(upcoming ? 8 : index === 1 ? -5 : 2);
  const count = upcoming ? 6 : 78;
  return {
    id: String(index + 1),
    name,
    startsAt,
    endsAt,
    location: index % 2 === 0 ? "Tòa S cơ sở 1" : "Hội trường HCA",
    content: `Nội dung ${name.toLowerCase()}: kết nối và chia sẻ kinh nghiệm cùng khách hàng.`,
    audience: [...audienceValues],
    attachment: index === 0 || upcoming ? { name: "chuong-trinh.docx" } : null,
    guests:
      index === 0 || upcoming
        ? guestNames.map((guest, guestIndex) => ({
            id: `seed-${index}-${guestIndex}`,
            name: guest,
            email:
              guestIndex === 0
                ? "doan.dang@alta.com.vn"
                : "duc.tran@alta.com.vn",
          }))
        : [],
    participants: Array.from({ length: count }, (_, personIndex) => ({
      id: `activity-${index + 1}-customer-${personIndex + 1}`,
      code: `DV${String(personIndex + 1).padStart(2, "0")}`,
      name: `${customerNames[(personIndex + index) % customerNames.length]}${
        personIndex >= 6 ? ` ${personIndex + 1}` : ""
      }`,
      email: `khachhang${index + 1}.${personIndex + 1}@example.com`,
      audience: audienceOptions[1 + (personIndex % 6)].value as Audience,
      attended: !upcoming && personIndex < 70,
      joinedAt:
        !upcoming && personIndex < 70
          ? localDate(
              new Date(new Date(startsAt).getTime() + personIndex * 60000)
            )
          : "",
    })),
  };
});

// Lấy dữ liệu mẫu trong phiên hiện tại; tải lại ứng dụng sẽ khôi phục các bản ghi ban đầu.
export const getActivities = (): ActivityRecord[] =>
  activities.map(cloneActivity);

// Trả về undefined khi ID không tồn tại, không lấy dữ liệu của hoạt động khác.
export const getActivity = (id?: string): ActivityRecord | undefined => {
  const record = activities.find((activity) => activity.id === id);
  return record ? cloneActivity(record) : undefined;
};

// Thêm hoạt động; danh sách tham gia ban đầu rỗng vì chưa có API đăng ký/tham dự.
export const addActivity = (values: ActivityValues): string => {
  const id = String(nextActivity++);
  activities.unshift({ ...cloneValues(values), id, participants: [] });
  return id;
};

// Cập nhật thông tin nhưng giữ nguyên ID và danh sách tham gia của hoạt động đó.
export const updateActivity = (id: string, values: ActivityValues): boolean => {
  const index = activities.findIndex((activity) => activity.id === id);
  if (index < 0) return false;
  activities[index] = { ...activities[index], ...cloneValues(values) };
  return true;
};

// Xóa đúng bản ghi đã xác nhận trong module Activity.
export const removeActivity = (id: string): boolean => {
  const index = activities.findIndex((activity) => activity.id === id);
  if (index < 0) return false;
  activities.splice(index, 1);
  return true;
};
