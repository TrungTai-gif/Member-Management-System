import type { Meeting, JoinMeeting } from "../../services/generated";

export const initialJoinMeetings: JoinMeeting[] = [
  {
    memberCode: "BC1156",
    meetingId: 1,
    registerDate: "2026-03-01T08:00:00Z",
  },
  {
    memberCode: "BCH57",
    meetingId: 1,
    registerDate: "2026-03-01T08:30:00Z",
  },
  {
    memberCode: "BCH01",
    meetingId: 7,
    registerDate: "2026-11-18T08:00:00Z",
  },
  {
    memberCode: "BCH02",
    meetingId: 7,
    registerDate: "2026-11-18T09:15:00Z",
  },
];

export const initialMeetings: Meeting[] = [
  {
    meetingId: 1,
    meetingTitle: "Họp Ban Thường trực HCA Định kỳ Tháng 03/2026",
    meetingStart: "2026-03-05T09:00:00Z",
    meetingDuration: 90,
    meetingOrganizer: "Chủ tịch Hội",
    meetingLocation: "Phòng họp số 1, Văn phòng HCA",
    meetingAbstraction:
      "Đánh giá công tác phát triển hội viên và kế hoạch tổ chức Đại hội nhiệm kỳ mới.",
    meetingType: "meeting",
    meetingOptions: ["BCH01", "BCH02", "BCH03"],
  },
  {
    meetingId: 2,
    meetingTitle: "Họp Ban Kiểm tra & Giám sát Tài chính Quý I/2026",
    meetingStart: "2026-03-20T14:00:00Z",
    meetingDuration: 120,
    meetingOrganizer: "Trưởng ban Kiểm tra",
    meetingLocation: "Phòng họp trực tuyến Zoom HCA",
    meetingAbstraction:
      "Kiểm tra báo cáo quyết toán thu chi hội phí và các khoản tài trợ quý I.",
    meetingType: "meeting",
    meetingOptions: ["BCH01", "BCH04", "DN001"],
  },
  {
    meetingId: 3,
    meetingTitle: "Tọa đàm: Chiến lược Hợp tác Chuyển đổi số 2026",
    meetingStart: "2026-04-15T08:30:00Z",
    meetingDuration: 180,
    meetingOrganizer: "Phó Chủ tịch Phụ trách Đối ngoại",
    meetingLocation: "Hội trường A, Khách sạn Mường Thanh Luxury",
    meetingAbstraction:
      "Trao đổi cơ hội hợp tác kinh doanh giữa các doanh nghiệp hội viên và đối tác ngoại tỉnh.",
    meetingType: "event",
    meetingOptions: ["DN001", "DN002", "DN003"],
  },
  {
    meetingId: 4,
    meetingTitle: "Họp Ban Chấp Hành Mở Rộng Quý II/2026",
    meetingStart: "2026-05-10T09:00:00Z",
    meetingDuration: 120,
    meetingOrganizer: "Tổng Thư ký HCA",
    meetingLocation: "Trung tâm Hội nghị 272, Quận 3",
    meetingAbstraction:
      "Bàn về kế hoạch xúc tiến thương mại quốc tế và xét duyệt kết nạp hội viên đợt 1 năm 2026.",
    meetingType: "meeting",
    meetingOptions: ["BCH01", "BCH02", "CN001"],
  },
  {
    meetingId: 5,
    meetingTitle: "Họp Tổ chức Giải Golf & Tennis HCA 2026",
    meetingStart: "2026-06-02T15:00:00Z",
    meetingDuration: 60,
    meetingOrganizer: "Trưởng ban Văn thể mỹ",
    meetingLocation: "Văn phòng HCA, Quận 3",
    meetingAbstraction:
      "Thống nhất điều lệ giải, cơ cấu giải thưởng và vận động tài trợ cho giải đấu mùa hè.",
    meetingType: "meeting",
    meetingOptions: ["BCH01", "BCH05"],
  },
  {
    meetingId: 6,
    meetingTitle: "Lễ Ký kết Thỏa thuận Hợp tác HCA & Hiệp hội Đối tác",
    meetingStart: "2026-07-22T10:00:00Z",
    meetingDuration: 90,
    meetingOrganizer: "Ban Đối ngoại HCA",
    meetingLocation: "Khách sạn Caravelle Sài Gòn",
    meetingAbstraction:
      "Lễ ký kết biên bản ghi nhớ hợp tác chuyển giao công nghệ và đào tạo nhân lực CNTT.",
    meetingType: "event",
    meetingOptions: ["DN001", "CN001", "CN002", "BCH01"],
  },
  {
    meetingId: 7,
    meetingTitle: "Họp Ban Thường trực HCA Định kỳ Tháng 11/2026",
    meetingStart: "2026-11-20T09:00:00Z",
    meetingDuration: 90,
    meetingOrganizer: "Chủ tịch Hội",
    meetingLocation: "Văn phòng HCA, Quận 3",
    meetingAbstraction:
      "Rà soát tiến độ chuẩn bị Đại hội nhiệm kỳ mới và công tác hội viên cuối năm.",
    meetingType: "meeting",
    meetingOptions: ["BCH01", "BCH02"],
  },
  {
    meetingId: 8,
    meetingTitle: "Diễn đàn Doanh nghiệp Công nghệ Thông tin HCA 2026",
    meetingStart: "2026-11-25T14:00:00Z",
    meetingDuration: 120,
    meetingOrganizer: "Ban Sự kiện HCA",
    meetingLocation: "Trung tâm Hội nghị White Palace",
    meetingAbstraction:
      "Kết nối giao thương B2B và cập nhật xu hướng công nghệ mới nổi tại Việt Nam.",
    meetingType: "event",
    meetingOptions: ["DN001", "DN002", "CN001"],
  },
  {
    meetingId: 9,
    meetingTitle: "Họp Ban Chấp Hành HCA Tổng kết Cuối Năm 2026",
    meetingStart: "2026-11-28T08:30:00Z",
    meetingDuration: 180,
    meetingOrganizer: "Tổng Thư ký HCA",
    meetingLocation: "Phòng họp số 1, Văn phòng HCA",
    meetingAbstraction:
      "Đánh giá kết quả hoạt động 2026 và thông qua kế hoạch ngân sách năm 2027.",
    meetingType: "meeting",
    meetingOptions: ["BCH01", "BCH03", "BCH04"],
  },
  {
    meetingId: 10,
    meetingTitle:
      "Gala Dinner Chào Năm Mới 2027 & Vinh danh Hội viên Tiêu biểu",
    meetingStart: "2026-12-15T18:00:00Z",
    meetingDuration: 180,
    meetingOrganizer: "Ban Phong trào HCA",
    meetingLocation: "Trung tâm Hội nghị Asiana Plaza",
    meetingAbstraction:
      "Gặp gỡ tri ân hội viên, đối tác và các nhà tài trợ đồng hành cùng Hội trong năm qua.",
    meetingType: "event",
    meetingOptions: ["DN001", "CN001", "BCH02"],
  },
];
