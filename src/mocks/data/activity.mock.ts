import type { Event } from "../../services/generated";

export const initialActivities: Event[] = [
  {
    eventId: 1,
    eventTitle: "Hội nghị Thường niên HCA 2026 & Kết nối Doanh nghiệp",
    eventStart: "2026-03-15T08:30:00Z",
    eventEnd: "2026-03-15T12:00:00Z",
    eventOrganizer: "Hội Tin học TP.HCM (HCA)",
    eventLocation: "Trung tâm Hội nghị 272, Quận 3, TP.HCM",
    eventAbstraction:
      "Tổng kết hoạt động năm qua và định hướng phát triển chuyển đổi số cho các doanh nghiệp hội viên trong năm 2026.",
    eventOptions: ["Hội viên chính thức", "Ban chấp hành"],
    joinEvents: [
      {
        memberCode: "BC1156",
        eventId: 1,
        registerDate: "2026-03-01T09:00:00Z",
      },
      {
        memberCode: "BCH57",
        eventId: 1,
        registerDate: "2026-03-02T10:15:00Z",
      },
    ],
  },
  {
    eventId: 2,
    eventTitle: "Diễn đàn Công nghệ AI & An ninh mạng Việt Nam 2026",
    eventStart: "2026-04-10T13:30:00Z",
    eventEnd: "2026-04-10T17:30:00Z",
    eventOrganizer: "Ban Công nghệ HCA",
    eventLocation: "Khách sạn Rex Sài Gòn, Quận 1",
    eventAbstraction:
      "Thảo luận về ứng dụng AI tạo sinh (GenAI) trong tự động hóa quy trình và các giải pháp bảo vệ dữ liệu doanh nghiệp.",
    eventOptions: ["Hội viên doanh nghiệp", "Đối tác"],
    joinEvents: [],
  },
  {
    eventId: 3,
    eventTitle: "Chương trình Xúc tiến Thương mại ICT Quốc tế 2026",
    eventStart: "2026-05-20T09:00:00Z",
    eventEnd: "2026-05-22T17:00:00Z",
    eventOrganizer: "Hội Tin học TP.HCM (HCA) phối hợp cùng ITPC",
    eventLocation: "Trung tâm Triển lãm SECC, Quận 7, TP.HCM",
    eventAbstraction:
      "Kết nối giao thương giữa các doanh nghiệp ICT Việt Nam với các đối tác từ Nhật Bản, Hàn Quốc và Singapore.",
    eventOptions: ["Hội viên doanh nghiệp", "Đối tác"],
    joinEvents: [],
  },
  {
    eventId: 4,
    eventTitle: "Workshop: Tối ưu Hạ tầng Đám mây & FinOps 2026",
    eventStart: "2026-06-05T14:00:00Z",
    eventEnd: "2026-06-05T16:30:00Z",
    eventOrganizer: "Ban Đào tạo HCA",
    eventLocation: "Trực tuyến qua Zoom & Văn phòng HCA",
    eventAbstraction:
      "Chia sẻ kinh nghiệm thực tiễn về quản lý chi phí điện toán đám mây cho các doanh nghiệp vừa và nhỏ (SME).",
    eventOptions: ["Tất cả hội viên"],
    joinEvents: [],
  },
  {
    eventId: 5,
    eventTitle: "Hội thảo Kết nối Hội viên & Đối tác HCA 2026 (Dữ liệu mẫu)",
    eventStart: "2026-11-20T08:30:00Z",
    eventEnd: "2026-11-20T12:00:00Z",
    eventOrganizer: "Hội Tin học TP.HCM (HCA)",
    eventLocation: "Hội trường HCA, Quận 1, TP.HCM",
    eventAbstraction:
      "Sự kiện giao lưu, kết nối và tổng kết hoạt động giữa Ban chấp hành, Hội viên và Đối tác.",
    eventOptions: [
      "committee",
      "unit",
      "individual",
      "business-partner",
      "individual-partner",
    ],
    joinEvents: [
      {
        memberCode: "BCH01",
        eventId: 5,
        registerDate: "2026-11-18T08:15:00Z",
      },
      {
        memberCode: "BCH02",
        eventId: 5,
        registerDate: "2026-11-18T09:30:00Z",
      },
      {
        memberCode: "DN001",
        eventId: 5,
        registerDate: "2026-11-18T14:20:00Z",
      },
      {
        memberCode: "DN002",
        eventId: 5,
        registerDate: "2026-11-19T07:45:00Z",
      },
      {
        memberCode: "CN001",
        eventId: 5,
        registerDate: "2026-11-19T10:10:00Z",
      },
      {
        memberCode: "CN002",
        eventId: 5,
        registerDate: null,
      },
      {
        memberCode: "DT001",
        eventId: 5,
        registerDate: "2026-11-19T15:05:00Z",
      },
      {
        memberCode: "DT002",
        eventId: 5,
        registerDate: "2026-11-19T16:40:00Z",
      },
      {
        memberCode: "DT004",
        eventId: 5,
        registerDate: "2026-11-20T01:15:00Z",
      },
      {
        memberCode: "DT005",
        eventId: 5,
        registerDate: null,
      },
    ],
  },
];
