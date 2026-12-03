import { DEFAULT_DURATION_MS } from "../../constants/meeting";
import type { Meeting, MeetingFormValues } from "../../types/typesMeeting";
import {
  cacheMeeting,
  createEmptyForm,
  formFromMeeting,
  getMeetingById,
  getMeetingStatus,
  meetingFromForm,
  meetingToEvent,
  validateMeetingForm,
  validateMeetingTimePart,
} from "../meeting";

const iso = (y: number, m: number, d: number, h = 0, mi = 0): string =>
  new Date(y, m - 1, d, h, mi).toISOString();

const makeMeeting = (overrides: Partial<Meeting> = {}): Meeting => ({
  id: "M1",
  type: "meeting",
  host: "Nguyễn Văn An",
  title: "Họp ban chấp hành",
  content: "<p>Nội dung</p>",
  location: "Phòng A",
  start: iso(2099, 1, 1, 9, 0),
  end: iso(2099, 1, 1, 10, 30),
  programCode: "CT01",
  attendeeIds: ["KH01", "KH02"],
  extraEmails: ["a@x.com"],
  ...overrides,
});

const makeForm = (
  overrides: Partial<MeetingFormValues> = {},
): MeetingFormValues => ({
  host: "Nguyễn Văn An",
  title: "Họp ban chấp hành",
  programCode: "CT01",
  content: "Nội dung",
  location: "Phòng A",
  startHour: "09",
  startMinute: "00",
  startDate: "2099-01-01",
  endHour: "10",
  endMinute: "30",
  endDate: "2099-01-01",
  attendeeIds: ["KH01"],
  extraEmails: [{ value: "", checked: false }],
  ...overrides,
});

describe("meeting.ts", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    sessionStorage.clear();
  });

  /* ======================================================================
     1. getMeetingStatus
     ====================================================================== */
  describe("1. getMeetingStatus", () => {
    const start = new Date(2026, 10, 29, 10, 0, 0);
    const end = new Date(2026, 10, 29, 11, 30, 0);
    const at = (h: number, m: number, s = 0, ms = 0) =>
      new Date(2026, 10, 29, h, m, s, ms);

    test("1.1 trước giờ bắt đầu là 'upcoming'", () => {
      expect(getMeetingStatus(start, end, at(9, 59, 59, 999))).toBe("upcoming");
    });

    test("1.2 đúng giờ bắt đầu là 'ongoing'", () => {
      expect(getMeetingStatus(start, end, at(10, 0))).toBe("ongoing");
    });

    test("1.3 giữa cuộc họp là 'ongoing'", () => {
      expect(getMeetingStatus(start, end, at(10, 45))).toBe("ongoing");
    });

    test("1.4 ngay trước giờ kết thúc vẫn là 'ongoing'", () => {
      expect(getMeetingStatus(start, end, at(11, 29, 59, 999))).toBe("ongoing");
    });

    test("1.5 sau giờ kết thúc là 'ended'", () => {
      expect(getMeetingStatus(start, end, at(11, 30, 0, 1))).toBe("ended");
      expect(getMeetingStatus(start, end, at(18, 0))).toBe("ended");
    });

    test("1.6 không có giờ kết thúc thì mặc định kéo dài 1 giờ", () => {
      expect(getMeetingStatus(start, undefined, at(10, 59, 59))).toBe(
        "ongoing",
      );
      expect(getMeetingStatus(start, undefined, at(11, 0, 0, 1))).toBe("ended");
      expect(DEFAULT_DURATION_MS).toBe(60 * 60 * 1000);
    });

    test("1.7 chuỗi rỗng ở giờ kết thúc cũng dùng thời lượng mặc định", () => {
      expect(getMeetingStatus(start, "", at(10, 30))).toBe("ongoing");
      expect(getMeetingStatus(start, "", at(11, 30))).toBe("ended");
    });

    test("1.8 nhận chuỗi ISO cho cả hai mốc thời gian", () => {
      expect(
        getMeetingStatus(start.toISOString(), end.toISOString(), at(10, 30)),
      ).toBe("ongoing");
    });

    test("1.9 không truyền now thì lấy thời điểm hiện tại", () => {
      jest.useFakeTimers("modern");
      jest.setSystemTime(at(10, 30));
      expect(getMeetingStatus(start, end)).toBe("ongoing");
      jest.setSystemTime(at(12, 0));
      expect(getMeetingStatus(start, end)).toBe("ended");
      jest.setSystemTime(at(8, 0));
      expect(getMeetingStatus(start, end)).toBe("upcoming");
    });

    test("1.10 cuộc họp qua nửa đêm", () => {
      const s = new Date(2026, 10, 29, 23, 0);
      const e = new Date(2026, 10, 30, 1, 0);
      expect(getMeetingStatus(s, e, new Date(2026, 10, 30, 0, 30))).toBe(
        "ongoing",
      );
      expect(getMeetingStatus(s, e, new Date(2026, 10, 30, 1, 1))).toBe(
        "ended",
      );
    });

    test("1.11 hàm không làm thay đổi các mốc thời gian truyền vào", () => {
      const s = new Date(start);
      const n = new Date(at(10, 30));
      getMeetingStatus(s, end, n);
      expect(s.getTime()).toBe(start.getTime());
      expect(n.getTime()).toBe(at(10, 30).getTime());
    });

    test("1.12 giờ bắt đầu không hợp lệ không văng lỗi và không bị báo 'đã kết thúc'", () => {
      expect(() => getMeetingStatus("abc", undefined, at(10, 0))).not.toThrow();
      expect(getMeetingStatus("abc", undefined, at(10, 0))).not.toBe("ended");
    });
  });

  /* ======================================================================
     2. createEmptyForm
     ====================================================================== */
  describe("2. createEmptyForm", () => {
    test("2.1 các trường chữ để trống, danh sách rỗng", () => {
      const f = createEmptyForm();
      expect(f).toMatchObject({
        host: "",
        title: "",
        programCode: "",
        content: "",
        location: "",
        startHour: "",
        startMinute: "",
        endHour: "",
        endMinute: "",
        attendeeIds: [],
      });
    });

    test("2.2 ngày bắt đầu và kết thúc mặc định là hôm nay theo giờ máy", () => {
      jest.useFakeTimers("modern");
      jest.setSystemTime(new Date(2026, 10, 29, 23, 30));
      const f = createEmptyForm();
      expect(f.startDate).toBe("2026-11-29");
      expect(f.endDate).toBe("2026-11-29");
    });

    test("2.3 ngày mặc định lấy tại lúc gọi, không bị cố định lúc nạp file", () => {
      jest.useFakeTimers("modern");
      jest.setSystemTime(new Date(2026, 10, 29, 12, 0));
      const a = createEmptyForm().startDate;
      jest.setSystemTime(new Date(2026, 10, 30, 12, 0));
      const b = createEmptyForm().startDate;
      expect(a).toBe("2026-11-29");
      expect(b).toBe("2026-11-30");
    });

    test("2.4 có sẵn một dòng email khác để trống và chưa chọn", () => {
      expect(createEmptyForm().extraEmails).toEqual([
        { value: "", checked: false },
      ]);
    });

    test("2.5 mỗi lần gọi trả về đối tượng và mảng riêng", () => {
      const a = createEmptyForm();
      const b = createEmptyForm();
      expect(a).not.toBe(b);
      expect(a.attendeeIds).not.toBe(b.attendeeIds);
      expect(a.extraEmails).not.toBe(b.extraEmails);
      expect(a.extraEmails[0]).not.toBe(b.extraEmails[0]);
    });

    test("2.6 form rỗng chưa hợp lệ (thiếu các trường bắt buộc)", () => {
      const errors = validateMeetingForm(createEmptyForm(), "create");
      expect(Object.keys(errors).sort()).toEqual(
        ["endDate", "host", "location", "startDate", "title"].sort(),
      );
    });
  });

  /* ======================================================================
     3. formFromMeeting
     ====================================================================== */
  describe("3. formFromMeeting", () => {
    test("3.1 chuyển đủ thông tin sang giá trị form", () => {
      const f = formFromMeeting(makeMeeting());
      expect(f).toMatchObject({
        host: "Nguyễn Văn An",
        title: "Họp ban chấp hành",
        programCode: "CT01",
        content: "<p>Nội dung</p>",
        location: "Phòng A",
        startDate: "2099-01-01",
        startHour: "09",
        startMinute: "00",
        endDate: "2099-01-01",
        endHour: "10",
        endMinute: "30",
        attendeeIds: ["KH01", "KH02"],
      });
    });

    test("3.2 giờ và phút được bù số 0", () => {
      const f = formFromMeeting(
        makeMeeting({
          start: iso(2099, 3, 5, 7, 5),
          end: iso(2099, 3, 5, 8, 9),
        }),
      );
      expect(f.startHour).toBe("07");
      expect(f.startMinute).toBe("05");
      expect(f.endHour).toBe("08");
      expect(f.endMinute).toBe("09");
      expect(f.startDate).toBe("2099-03-05");
    });

    test("3.3 không có giờ kết thúc thì dùng giờ bắt đầu", () => {
      const f = formFromMeeting(makeMeeting({ end: undefined }));
      expect(f.endDate).toBe(f.startDate);
      expect(f.endHour).toBe(f.startHour);
      expect(f.endMinute).toBe(f.startMinute);
    });

    test("3.4 thiếu mã chương trình thì để chuỗi rỗng", () => {
      expect(
        formFromMeeting(makeMeeting({ programCode: undefined })).programCode,
      ).toBe("");
    });

    test("3.5 email khác được đánh dấu đã chọn và có thêm một dòng trống ở cuối", () => {
      const f = formFromMeeting(
        makeMeeting({ extraEmails: ["a@x.com", "b@x.com"] }),
      );
      expect(f.extraEmails).toEqual([
        { value: "a@x.com", checked: true },
        { value: "b@x.com", checked: true },
        { value: "", checked: false },
      ]);
    });

    test("3.6 không có email khác thì chỉ có một dòng trống", () => {
      expect(
        formFromMeeting(makeMeeting({ extraEmails: [] })).extraEmails,
      ).toEqual([{ value: "", checked: false }]);
    });

    test("3.7 chuyển qua nửa đêm giữ đúng ngày của giờ máy", () => {
      const f = formFromMeeting(
        makeMeeting({
          start: iso(2099, 1, 1, 23, 30),
          end: iso(2099, 1, 2, 0, 30),
        }),
      );
      expect(f.startDate).toBe("2099-01-01");
      expect(f.endDate).toBe("2099-01-02");
      expect(f.endHour).toBe("00");
    });

    test("3.8 danh sách người tham dự của form là bản sao, sửa form không làm đổi lịch gốc", () => {
      const m = makeMeeting();
      const f = formFromMeeting(m);
      expect(f.attendeeIds).toEqual(m.attendeeIds);
      expect(f.attendeeIds).not.toBe(m.attendeeIds);
    });

    test("3.9 không làm thay đổi lịch gốc", () => {
      const m = makeMeeting();
      const snapshot = JSON.stringify(m);
      formFromMeeting(m);
      expect(JSON.stringify(m)).toBe(snapshot);
    });

    test("3.10 lịch thiếu danh sách email khác không làm hàm văng lỗi", () => {
      const m = makeMeeting({
        extraEmails: undefined as unknown as string[],
      });
      expect(() => formFromMeeting(m)).not.toThrow();
    });

    test("3.11 lịch chuyển thành form rồi lưu lại cho ra cùng thời gian (khứ hồi)", () => {
      const m = makeMeeting();
      const back = meetingFromForm(formFromMeeting(m), m.id, m.type, m);
      expect(back.start).toBe(m.start);
      expect(back.end).toBe(m.end);
    });

    test("3.12 lịch chuyển thành form hợp lệ khi sửa", () => {
      const errors = validateMeetingForm(
        formFromMeeting(makeMeeting()),
        "edit",
      );
      expect(errors).toEqual({});
    });
  });

  /* ======================================================================
     4. validateMeetingTimePart
     ====================================================================== */
  describe("4. validateMeetingTimePart", () => {
    test.each(["0", "1", "9", "09", "12", "23"])("4.1 giờ '%s' hợp lệ", (v) => {
      expect(validateMeetingTimePart("hour", v)).toBeUndefined();
    });

    test.each(["24", "25", "99", "-1", "abc", "1.5", "9a"])(
      "4.2 giờ '%s' không hợp lệ",
      (v) => {
        expect(validateMeetingTimePart("hour", v)).toBe(
          "Vui lòng nhập giờ (0-23)",
        );
      },
    );

    test.each(["0", "5", "05", "30", "59"])("4.3 phút '%s' hợp lệ", (v) => {
      expect(validateMeetingTimePart("minute", v)).toBeUndefined();
    });

    test.each(["60", "75", "-1", "abc", "5.5", "1e"])(
      "4.4 phút '%s' không hợp lệ",
      (v) => {
        expect(validateMeetingTimePart("minute", v)).toBe(
          "Vui lòng nhập phút (0-59)",
        );
      },
    );

    test("4.5 để trống không báo lỗi (do ô bắt buộc báo riêng)", () => {
      expect(validateMeetingTimePart("hour", "")).toBeUndefined();
      expect(validateMeetingTimePart("minute", "")).toBeUndefined();
    });

    test.each([" ", "  ", "\t"])(
      "4.6 chuỗi chỉ có khoảng trắng ('%s') không được coi là giờ 0",
      (v) => {
        expect(validateMeetingTimePart("hour", v)).toBeDefined();
        expect(validateMeetingTimePart("minute", v)).toBeDefined();
      },
    );

    test.each(["0x10", "1e1", "+5", "5.", "0b11"])(
      "4.7 cách viết số lạ '%s' không hợp lệ",
      (v) => {
        expect(validateMeetingTimePart("hour", v)).toBeDefined();
      },
    );
  });

  /* ======================================================================
     5. validateMeetingForm
     ====================================================================== */
  describe("5. validateMeetingForm", () => {
    beforeEach(() => {
      jest.useFakeTimers("modern");
      jest.setSystemTime(new Date(2026, 10, 29, 10, 0, 30));
    });

    test("5.1 form hợp lệ không có lỗi", () => {
      expect(validateMeetingForm(makeForm(), "create")).toEqual({});
      expect(validateMeetingForm(makeForm(), "edit")).toEqual({});
    });

    test("5.2 thiếu người chủ trì, tiêu đề, địa điểm báo đúng thông báo", () => {
      const errors = validateMeetingForm(
        makeForm({ host: "", title: "", location: "" }),
        "create",
      );
      expect(errors).toEqual({
        host: "Vui lòng nhập người chủ trì",
        title: "Vui lòng nhập tiêu đề",
        location: "Vui lòng nhập địa điểm",
      });
    });

    test("5.3 lịch sự kiện dùng nhãn 'người tổ chức'", () => {
      const errors = validateMeetingForm(
        makeForm({ host: "" }),
        "create",
        "event",
      );
      expect(errors.host).toBe("Vui lòng nhập người tổ chức");
    });

    test("5.4 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validateMeetingForm(
        makeForm({ host: "  ", title: "\t", location: " \n " }),
        "create",
      );
      expect(Object.keys(errors).sort()).toEqual(["host", "location", "title"]);
    });

    test("5.5 trường chỉ có ký tự vô hình (zero-width) bị coi là chưa nhập", () => {
      const errors = validateMeetingForm(
        makeForm({ host: "​", title: "﻿", location: "​‌" }),
        "create",
      );
      expect(Object.keys(errors).sort()).toEqual(["host", "location", "title"]);
    });

    test.each(["startHour", "startMinute", "startDate"] as const)(
      "5.6 thiếu '%s' báo lỗi thời gian bắt đầu",
      (key) => {
        const errors = validateMeetingForm(makeForm({ [key]: "" }), "create");
        expect(errors.startDate).toBe("Vui lòng nhập thời gian bắt đầu");
      },
    );

    test.each(["endHour", "endMinute", "endDate"] as const)(
      "5.7 thiếu '%s' báo lỗi thời gian kết thúc",
      (key) => {
        const errors = validateMeetingForm(makeForm({ [key]: "" }), "create");
        expect(errors.endDate).toBe("Vui lòng nhập thời gian kết thúc");
      },
    );

    test("5.8 giờ hoặc phút bắt đầu ngoài khoảng báo lỗi", () => {
      expect(
        validateMeetingForm(makeForm({ startHour: "24" }), "create").startDate,
      ).toBe("Giờ (0-23) hoặc phút (0-59) không hợp lệ");
      expect(
        validateMeetingForm(makeForm({ startMinute: "60" }), "create")
          .startDate,
      ).toBe("Giờ (0-23) hoặc phút (0-59) không hợp lệ");
    });

    test("5.9 giờ hoặc phút kết thúc ngoài khoảng báo lỗi", () => {
      expect(
        validateMeetingForm(makeForm({ endHour: "25" }), "create").endDate,
      ).toBe("Giờ (0-23) hoặc phút (0-59) không hợp lệ");
      expect(
        validateMeetingForm(makeForm({ endMinute: "-1" }), "create").endDate,
      ).toBe("Giờ (0-23) hoặc phút (0-59) không hợp lệ");
    });

    test("5.10 tạo mới: thời gian bắt đầu ở quá khứ báo lỗi", () => {
      const errors = validateMeetingForm(
        makeForm({
          startDate: "2026-11-29",
          startHour: "09",
          startMinute: "59",
          endDate: "2026-11-29",
          endHour: "12",
          endMinute: "00",
        }),
        "create",
      );
      expect(errors.startDate).toBe(
        "Thời gian bắt đầu phải từ hiện tại trở đi",
      );
    });

    test("5.11 tạo mới: bắt đầu đúng phút hiện tại (bỏ qua giây) được chấp nhận", () => {
      const errors = validateMeetingForm(
        makeForm({
          startDate: "2026-11-29",
          startHour: "10",
          startMinute: "00",
          endDate: "2026-11-29",
          endHour: "11",
          endMinute: "00",
        }),
        "create",
      );
      expect(errors).toEqual({});
    });

    test("5.12 tạo mới: ngày hôm qua báo lỗi, ngày mai hợp lệ", () => {
      expect(
        validateMeetingForm(
          makeForm({ startDate: "2026-11-28", endDate: "2026-11-28" }),
          "create",
        ).startDate,
      ).toBeDefined();
      expect(
        validateMeetingForm(
          makeForm({ startDate: "2026-11-30", endDate: "2026-11-30" }),
          "create",
        ),
      ).toEqual({});
    });

    test("5.13 sửa lịch: cho phép giờ bắt đầu ở quá khứ", () => {
      const errors = validateMeetingForm(
        makeForm({ startDate: "2020-01-01", endDate: "2020-01-01" }),
        "edit",
      );
      expect(errors).toEqual({});
    });

    test("5.15 kết thúc bằng bắt đầu báo lỗi, sớm hơn cũng báo lỗi", () => {
      expect(
        validateMeetingForm(
          makeForm({ endHour: "09", endMinute: "00" }),
          "create",
        ).endDate,
      ).toBe("Thời gian kết thúc phải sau thời gian bắt đầu");
      expect(
        validateMeetingForm(
          makeForm({ endHour: "08", endMinute: "59" }),
          "create",
        ).endDate,
      ).toBe("Thời gian kết thúc phải sau thời gian bắt đầu");
    });

    test("5.16 kết thúc sau bắt đầu 1 phút hợp lệ", () => {
      expect(
        validateMeetingForm(
          makeForm({ endHour: "09", endMinute: "01" }),
          "create",
        ),
      ).toEqual({});
    });

    test("5.17 kết thúc ở ngày hôm sau (qua nửa đêm) hợp lệ", () => {
      expect(
        validateMeetingForm(
          makeForm({
            startHour: "23",
            startMinute: "00",
            endDate: "2099-01-02",
            endHour: "01",
            endMinute: "00",
          }),
          "create",
        ),
      ).toEqual({});
    });

    test("5.18 kết thúc ở ngày trước ngày bắt đầu báo lỗi", () => {
      expect(
        validateMeetingForm(
          makeForm({ endDate: "2098-12-31", endHour: "23" }),
          "create",
        ).endDate,
      ).toBe("Thời gian kết thúc phải sau thời gian bắt đầu");
    });

    test("5.19 khi bắt đầu đã lỗi thì không so sánh với giờ kết thúc", () => {
      const errors = validateMeetingForm(
        makeForm({ startHour: "99", endHour: "00" }),
        "create",
      );
      expect(errors.startDate).toBeDefined();
      expect(errors.endDate).toBeUndefined();
    });

    test("5.20 email khác đã chọn nhưng để trống báo lỗi", () => {
      const errors = validateMeetingForm(
        makeForm({ extraEmails: [{ value: "", checked: true }] }),
        "create",
      );
      expect(errors.extraEmails).toBe("Vui lòng nhập email");
    });

    test("5.21 email khác đã chọn nhưng sai định dạng báo lỗi", () => {
      const errors = validateMeetingForm(
        makeForm({ extraEmails: [{ value: "abc", checked: true }] }),
        "create",
      );
      expect(errors.extraEmails).toBe("Email không hợp lệ");
    });

    test("5.22 email khác chưa chọn thì bỏ qua dù sai định dạng", () => {
      const errors = validateMeetingForm(
        makeForm({ extraEmails: [{ value: "abc", checked: false }] }),
        "create",
      );
      expect(errors.extraEmails).toBeUndefined();
    });

    test("5.23 nhiều lỗi cùng lúc được báo đồng thời", () => {
      const errors = validateMeetingForm(
        makeForm({
          host: "",
          title: "",
          location: "",
          startHour: "",
          endHour: "",
          extraEmails: [{ value: "x", checked: true }],
        }),
        "create",
      );
      expect(Object.keys(errors).sort()).toEqual(
        [
          "endDate",
          "extraEmails",
          "host",
          "location",
          "startDate",
          "title",
        ].sort(),
      );
    });

    test("5.24 không làm thay đổi dữ liệu form truyền vào", () => {
      const form = makeForm();
      const snapshot = JSON.stringify(form);
      validateMeetingForm(form, "create");
      expect(JSON.stringify(form)).toBe(snapshot);
    });

    test.each(["abc", "2099-13-01", "2099-02-30", "2099-00-10", "2099/01/01"])(
      "5.25 ngày bắt đầu không có thật ('%s') báo lỗi",
      (startDate) => {
        const errors = validateMeetingForm(
          makeForm({ startDate, endDate: "2099-12-31" }),
          "edit",
        );
        expect(errors.startDate).toBeDefined();
      },
    );

    test.each(["abc", "2099-13-01", "2099-02-30", "2099-00-10"])(
      "5.26 ngày kết thúc không có thật ('%s') báo lỗi",
      (endDate) => {
        const errors = validateMeetingForm(makeForm({ endDate }), "edit");
        expect(errors.endDate).toBeDefined();
      },
    );

    test("5.27 giờ chỉ có khoảng trắng không được coi là 00", () => {
      expect(
        validateMeetingForm(makeForm({ startHour: " " }), "edit").startDate,
      ).toBeDefined();
      expect(
        validateMeetingForm(makeForm({ endMinute: " " }), "edit").endDate,
      ).toBeDefined();
    });

    test("5.28 ngày nhuận 29/02/2100 không có thật (2100 không phải năm nhuận) báo lỗi", () => {
      const errors = validateMeetingForm(
        makeForm({ startDate: "2100-02-29", endDate: "2100-03-01" }),
        "edit",
      );
      expect(errors.startDate).toBeDefined();
    });

    test("5.29 ngày nhuận 29/02/2096 có thật nên hợp lệ", () => {
      expect(
        validateMeetingForm(
          makeForm({ startDate: "2096-02-29", endDate: "2096-02-29" }),
          "edit",
        ),
      ).toEqual({});
    });
  });

  /* ======================================================================
     6. meetingFromForm
     ====================================================================== */
  describe("6. meetingFromForm", () => {
    test("6.1 tạo lịch mới từ form hợp lệ", () => {
      const m = meetingFromForm(makeForm(), "M9", "meeting");
      expect(m).toMatchObject({
        id: "M9",
        type: "meeting",
        host: "Nguyễn Văn An",
        title: "Họp ban chấp hành",
        content: "Nội dung",
        location: "Phòng A",
        programCode: "CT01",
        attendeeIds: ["KH01"],
        extraEmails: [],
      });
    });

    test("6.2 thời gian được lưu thành chuỗi ISO đúng giờ máy đã nhập", () => {
      const m = meetingFromForm(makeForm(), "M9", "meeting");
      const s = new Date(m.start);
      const e = new Date(m.end as string);
      expect([s.getFullYear(), s.getMonth(), s.getDate()]).toEqual([
        2099, 0, 1,
      ]);
      expect([s.getHours(), s.getMinutes(), s.getSeconds()]).toEqual([9, 0, 0]);
      expect([e.getHours(), e.getMinutes()]).toEqual([10, 30]);
    });

    test("6.3 chữ được cắt khoảng trắng đầu/cuối", () => {
      const m = meetingFromForm(
        makeForm({
          host: "  An  ",
          title: " Họp ",
          content: " Nội dung ",
          location: " Phòng A ",
        }),
        "M9",
        "meeting",
      );
      expect([m.host, m.title, m.content, m.location]).toEqual([
        "An",
        "Họp",
        "Nội dung",
        "Phòng A",
      ]);
    });

    test("6.4 mã chương trình trống hoặc chỉ khoảng trắng thành undefined", () => {
      expect(
        meetingFromForm(makeForm({ programCode: "   " }), "M9", "meeting")
          .programCode,
      ).toBeUndefined();
      expect(
        meetingFromForm(makeForm({ programCode: " CT02 " }), "M9", "meeting")
          .programCode,
      ).toBe("CT02");
    });

    test("6.5 thiếu giờ kết thúc thì không có end (dùng thời lượng mặc định)", () => {
      const m = meetingFromForm(makeForm({ endHour: "" }), "M9", "meeting");
      expect(m.end).toBeUndefined();
    });

    test("6.6 chỉ lấy email khác đã chọn và không rỗng, đã cắt khoảng trắng", () => {
      const m = meetingFromForm(
        makeForm({
          extraEmails: [
            { value: " a@x.com ", checked: true },
            { value: "b@x.com", checked: false },
            { value: "   ", checked: true },
            { value: "", checked: false },
          ],
        }),
        "M9",
        "meeting",
      );
      expect(m.extraEmails).toEqual(["a@x.com"]);
    });

    test("6.7 email khác trùng nhau chỉ giữ một (không phân biệt hoa thường)", () => {
      const m = meetingFromForm(
        makeForm({
          extraEmails: [
            { value: "a@x.com", checked: true },
            { value: "A@X.com", checked: true },
            { value: " a@x.com ", checked: true },
          ],
        }),
        "M9",
        "meeting",
      );
      expect(m.extraEmails).toHaveLength(1);
    });

    test("6.8 khi sửa: giữ lại dữ liệu cũ như xác nhận tham dự", () => {
      const prev = makeMeeting({ confirms: { KH01: "joined" } });
      const m = meetingFromForm(makeForm(), prev.id, "meeting", prev);
      expect(m.confirms).toEqual({ KH01: "joined" });
    });

    test("6.9 khi sửa: loại lịch cũ được giữ, không bị đổi theo tham số type", () => {
      const prev = makeMeeting({ type: "event" });
      expect(meetingFromForm(makeForm(), prev.id, "meeting", prev).type).toBe(
        "event",
      );
    });

    test("6.10 mã lịch lấy từ tham số id", () => {
      const prev = makeMeeting({ id: "CŨ" });
      expect(meetingFromForm(makeForm(), "MỚI", "meeting", prev).id).toBe(
        "MỚI",
      );
    });

    test("6.11 khi sửa và bỏ trống giờ kết thúc thì xóa end cũ", () => {
      const prev = makeMeeting({ end: iso(2099, 1, 1, 12, 0) });
      const m = meetingFromForm(
        makeForm({ endHour: "" }),
        prev.id,
        "meeting",
        prev,
      );
      expect(m.end).toBeUndefined();
    });

    test("6.12 không làm thay đổi lịch cũ và dữ liệu form", () => {
      const prev = makeMeeting();
      const form = makeForm();
      const a = JSON.stringify(prev);
      const b = JSON.stringify(form);
      meetingFromForm(form, prev.id, "meeting", prev);
      expect(JSON.stringify(prev)).toBe(a);
      expect(JSON.stringify(form)).toBe(b);
    });

    test("6.13 danh sách người tham dự của lịch là bản sao của form", () => {
      const form = makeForm();
      const m = meetingFromForm(form, "M9", "meeting");
      expect(m.attendeeIds).toEqual(form.attendeeIds);
      expect(m.attendeeIds).not.toBe(form.attendeeIds);
    });

    test("6.14 loại sự kiện (event) được giữ khi tạo mới", () => {
      expect(meetingFromForm(makeForm(), "M9", "event").type).toBe("event");
    });
  });

  /* ======================================================================
     7. meetingToEvent
     ====================================================================== */
  describe("7. meetingToEvent", () => {
    test("7.1 chỉ lấy các trường cần cho lịch tháng", () => {
      const m = makeMeeting();
      expect(meetingToEvent(m)).toEqual({
        id: m.id,
        title: m.title,
        type: m.type,
        start: m.start,
        end: m.end,
      });
    });

    test("7.2 lịch không có end thì end là undefined", () => {
      expect(
        meetingToEvent(makeMeeting({ end: undefined })).end,
      ).toBeUndefined();
    });

    test("7.3 không mang theo nội dung nhạy cảm như người tham dự, email, nội dung", () => {
      const e = meetingToEvent(makeMeeting()) as unknown as Record<
        string,
        unknown
      >;
      expect(e).not.toHaveProperty("attendeeIds");
      expect(e).not.toHaveProperty("extraEmails");
      expect(e).not.toHaveProperty("content");
    });
  });

  /* ======================================================================
     8. cacheMeeting / getMeetingById
     ====================================================================== */
  describe("8. cacheMeeting / getMeetingById", () => {
    test("8.1 lưu rồi đọc lại đúng dữ liệu", async () => {
      const m = makeMeeting({ confirms: { KH01: "pending" } });
      cacheMeeting(m);
      expect(await getMeetingById("M1")).toEqual(m);
    });

    test("8.2 id chưa từng lưu trả về null", async () => {
      expect(await getMeetingById("KHONG-CO")).toBeNull();
    });

    test("8.3 các lịch khác id không ghi đè lên nhau", async () => {
      cacheMeeting(makeMeeting({ id: "A", title: "Họp A" }));
      cacheMeeting(makeMeeting({ id: "B", title: "Họp B" }));
      expect((await getMeetingById("A"))?.title).toBe("Họp A");
      expect((await getMeetingById("B"))?.title).toBe("Họp B");
    });

    test("8.4 lưu lần sau cùng id thì ghi đè bản cũ", async () => {
      cacheMeeting(makeMeeting({ title: "Cũ" }));
      cacheMeeting(makeMeeting({ title: "Mới" }));
      expect((await getMeetingById("M1"))?.title).toBe("Mới");
    });

    test("8.5 dữ liệu trong bộ nhớ tạm bị hỏng (JSON sai) trả về null", async () => {
      sessionStorage.setItem("calendar:meeting:M1", "{hỏng");
      expect(await getMeetingById("M1")).toBeNull();
    });

    test.each(["123", '"chuỗi"', "[]", "true", "null"])(
      "8.6 dữ liệu không phải lịch ('%s') trả về null",
      async (raw) => {
        sessionStorage.setItem("calendar:meeting:M1", raw);
        expect(await getMeetingById("M1")).toBeNull();
      },
    );

    test("8.7 sessionStorage bị chặn khi ghi thì không văng lỗi", () => {
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
      expect(() => cacheMeeting(makeMeeting())).not.toThrow();
    });

    test("8.8 sessionStorage bị chặn khi đọc thì trả về null", async () => {
      jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("SecurityError");
      });
      expect(await getMeetingById("M1")).toBeNull();
    });

    test("8.9 id có ký tự đặc biệt vẫn hoạt động", async () => {
      const id = "a/b:c d?é";
      cacheMeeting(makeMeeting({ id }));
      expect((await getMeetingById(id))?.id).toBe(id);
    });

    test("8.10 hàm đọc trả về Promise", () => {
      expect(getMeetingById("M1")).toBeInstanceOf(Promise);
    });

    test("8.11 dữ liệu đọc ra là bản sao, sửa không ảnh hưởng lần đọc sau", async () => {
      cacheMeeting(makeMeeting());
      const first = await getMeetingById("M1");
      first!.title = "Đã sửa";
      expect((await getMeetingById("M1"))?.title).toBe("Họp ban chấp hành");
    });
  });
});
