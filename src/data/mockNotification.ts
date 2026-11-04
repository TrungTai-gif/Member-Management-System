/** Dữ liệu giả cho Thông báo (dùng tạm khi chưa có API). Người nhận dùng lại MOCK_ATTENDEES của Lịch. */
import type { NotificationItem } from "../types/typesNotification";

const CREATOR = "Người dùng 1";
const CREATED_AT = new Date(2022, 5, 24, 10, 0).toISOString(); // 10:00 24/06/2022
const SEND_AT = CREATED_AT;

/** Nội dung mẫu (HTML giống kết quả của trình soạn thảo) */
const APPOINT_CONTENT = "Thông báo việc bổ nhiệm nhân sự mới của phòng ban";
const EVENT_CONTENT =
  "Thời gian diễn ra sự kiện ABC: <b>09:00 ngày 22/08/2022</b>. Kính mời các đơn vị tham dự đúng giờ.";

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Thông báo về việc bổ nhiệm nhân sự mới",
    channel: "notification",
    sendAt: SEND_AT,
    content: APPOINT_CONTENT,
    recipientIds: ["1", "2", "3"],
    extraEmails: [],
    creator: CREATOR,
    createdAt: CREATED_AT,
    status: "unsent",
  },
  {
    id: "n2",
    title: "Thông báo về việc bổ nhiệm nhân sự mới",
    channel: "email",
    sendAt: new Date(2022, 7, 22, 9, 32).toISOString(), // 09:32 22/08/2022
    content: APPOINT_CONTENT,
    recipientIds: ["1", "2", "3", "4", "5", "6"],
    extraEmails: ["linhhnguyen@gmail.com"],
    confirms: {
      "1": "joined",
      "2": "pending",
      "3": "joined",
      "4": "pending",
      "5": "declined",
      "6": "pending",
    },
    creator: CREATOR,
    createdAt: CREATED_AT,
    status: "sent",
  },
  {
    id: "n3",
    title: "Thời gian diễn ra sự kiện ABC",
    channel: "notification",
    sendAt: SEND_AT,
    content: EVENT_CONTENT,
    recipientIds: ["2", "4"],
    extraEmails: [],
    creator: CREATOR,
    createdAt: CREATED_AT,
    status: "unsent",
  },
  {
    id: "n4",
    title: "Thời gian diễn ra sự kiện ABC",
    channel: "email",
    sendAt: SEND_AT,
    content: EVENT_CONTENT,
    recipientIds: ["1", "5", "6"],
    extraEmails: [],
    creator: CREATOR,
    createdAt: CREATED_AT,
    status: "unsent",
  },
  {
    id: "n5",
    title: "Hủy lịch họp ngày 22/8/2022",
    channel: "notification",
    sendAt: SEND_AT,
    content: "Lịch họp ngày 22/8/2022 được hủy, sẽ có thông báo lịch họp mới sau.",
    recipientIds: ["1", "2", "3", "4"],
    extraEmails: [],
    confirms: { "1": "joined", "2": "joined", "3": "pending", "4": "declined" },
    creator: CREATOR,
    createdAt: CREATED_AT,
    status: "sent",
  },
  {
    id: "n6",
    title: "Thời gian diễn ra sự kiện ABC",
    channel: "email",
    sendAt: SEND_AT,
    content: EVENT_CONTENT,
    recipientIds: ["2", "3", "6"],
    extraEmails: [],
    confirms: { "2": "pending", "3": "joined", "6": "pending" },
    creator: CREATOR,
    createdAt: CREATED_AT,
    status: "sent",
  },
];
