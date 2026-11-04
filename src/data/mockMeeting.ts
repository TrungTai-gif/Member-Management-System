/** Dữ liệu giả cho Lịch họp (dùng tạm khi chưa có API) */
import type { Attendee, Meeting } from "../types/typesMeeting";

/** Danh sách khách hàng / người tham dự */
export const MOCK_ATTENDEES: Attendee[] = [
  { id: "1", code: "DV50", name: "Hội Ploeger Noelani", email: "sonnguyen@gmail.com", memberType: "Ban chấp hành", field: "Quản trị - vận hành/Phần mềm", market: "Chính phủ điện tử", targetCustomer: "Cơ quan, tổ chức nhà nước", scale: "50-100" },
  { id: "2", code: "DV84", name: "Hội Czelusniak Rosana", email: "ngocanh@gmail.com", memberType: "Khách hàng đơn vị", field: "Thương mại - dịch vụ/Phần mềm", market: "Giao thông vận tải", targetCustomer: "Doanh nghiệp lớn, doanh nghiệp vừa", scale: "50-100" },
  { id: "3", code: "DV39", name: "Hội Godino Kynthia", email: "nguyenvinh@gmail.com", memberType: "Khách hàng liên kết", field: "Xu hướng công nghệ/Phần mềm", market: "Giáo dục, đào tạo", targetCustomer: "Doanh nghiệp siêu nhỏ", scale: "50-100" },
  { id: "4", code: "DV81", name: "Hội Wosick Romola", email: "manhtien@gmail.com", memberType: "Đối tác", field: "Phần cứng/Máy chủ, Camera", market: "Y tế", targetCustomer: "Hộ kinh doanh, nông trại, ...", scale: "50-100" },
  { id: "5", code: "DV28", name: "Hội Suddith Freda", email: "lanhuong@gmail.com", memberType: "Ban chấp hành", field: "Phần cứng/Thiết bị lưu trữ", market: "Du lịch", targetCustomer: "Nhà hàng, khách sạn, quán ăn", scale: "50-100" },
  { id: "6", code: "DV27", name: "Hội Dehaney Verene", email: "lingnguyen@gmail.com", memberType: "Khách hàng đơn vị", field: "Khác/Đào tạo CNTT, ...", market: "Logistics", targetCustomer: "Nhà máy/ Xí nghiệp/ Khu công nghiệp", scale: "50-100" },
];

/** Tạo khoảng thời gian theo "số ngày lệch so với hôm nay" để lúc nào mở cũng thấy đủ 3 trạng thái */
const at = (dayOffset: number, hour: number, minute: number, durationMin = 120) => {
  const start = new Date();
  start.setDate(start.getDate() + dayOffset);
  start.setHours(hour, minute, 0, 0);
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + durationMin * 60000).toISOString(),
  };
};

/** Cuộc họp đang diễn ra: bắt đầu cách đây 10 phút, kéo dài 2 giờ */
const ongoing = () => {
  const start = new Date(Date.now() - 10 * 60000);
  return { start: start.toISOString(), end: new Date(start.getTime() + 120 * 60000).toISOString() };
};

const CONTENT = "Triển khai kế hoạch dựa trên quyết định QĐ/12 của hiệp hội";

/** Danh sách lịch họp (đã kết thúc / đang diễn ra / chưa diễn ra) */
export const MOCK_MEETINGS: Meeting[] = [
  {
    id: "m1",
    type: "meeting",
    host: "Cát Tường",
    title: "Buoi8_cosodulieu",
    content: CONTENT,
    location: "Phòng 2.4 Tòa nhà LV",
    ...at(-1, 9, 32),
    attendeeIds: ["1", "2", "3"],
    extraEmails: [],
    confirms: { "1": "joined", "2": "joined", "3": "declined" },
  },
  {
    id: "m2",
    type: "meeting",
    host: "Cát Tường",
    title: "Buoi9_cosodulieu",
    content: CONTENT,
    location: "Phòng 2.4 Tòa nhà LV",
    ...ongoing(),
    attendeeIds: ["1", "2", "3", "4", "5", "6"],
    extraEmails: ["linhhnguyen@gmail.com"],
    confirms: { "1": "joined", "2": "pending", "3": "joined", "4": "pending", "5": "declined", "6": "pending" },
  },
  {
    id: "m3",
    type: "meeting",
    host: "Cát Tường",
    title: "Buoi10_cosodulieu",
    content: CONTENT,
    location: "Phòng 2.4 Tòa nhà LV",
    ...at(1, 9, 32),
    attendeeIds: ["1", "4", "6"],
    extraEmails: ["linhhnguyen@gmail.com"],
    confirms: { "1": "joined", "4": "pending", "6": "pending" },
  },
];

const EVENT_CONTENT = "Chương trình giao lưu, kết nối doanh nghiệp thành viên của hiệp hội";

/** Danh sách lịch sự kiện (cùng cấu trúc với lịch họp, type = "event") */
export const MOCK_EVENTS: Meeting[] = [
  {
    id: "e1",
    type: "event",
    host: "Ban tổ chức",
    title: "Hội thảo chuyển đổi số",
    content: EVENT_CONTENT,
    location: "Hội trường A",
    ...at(-2, 14, 0, 180),
    attendeeIds: ["2", "3", "5"],
    extraEmails: [],
    confirms: { "2": "joined", "3": "pending", "5": "declined" },
  },
  {
    id: "e2",
    type: "event",
    host: "Ban tổ chức",
    title: "Triển lãm công nghệ",
    content: EVENT_CONTENT,
    location: "Trung tâm hội nghị",
    ...ongoing(),
    attendeeIds: ["1", "4", "6"],
    extraEmails: ["linhhnguyen@gmail.com"],
    confirms: { "1": "joined", "4": "pending", "6": "joined" },
  },
  {
    id: "e3",
    type: "event",
    host: "Ban tổ chức",
    title: "Giao lưu doanh nghiệp",
    content: EVENT_CONTENT,
    location: "Hội trường B",
    ...at(2, 8, 30, 240),
    attendeeIds: ["1", "2", "3", "4", "5", "6"],
    extraEmails: [],
    confirms: { "1": "pending", "2": "pending", "3": "pending", "4": "pending", "5": "pending", "6": "pending" },
  },
];
