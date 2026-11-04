import React, { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import styles from "./Member.module.css";

import { MainContext } from "../../../../layouts/MainScreen/MainScreen";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import Filter from "../../../../components/Filter/Filter";
import Pagination from "../../../../components/Pagination/Pagination";
import Button from "../../../../components/Button/Button";
import ListToolbar from "../../../../features/Customers/ListToolBar/ListToolBar";
import Status from "../../../../components/Status/Status";
import Table, { type TableColumn } from "../../../../components/Table/Table";

import {
  memberStatusMap,
  memberStatusOptions,
} from "../../../../data/committee.mock";

import { normalizeText } from "../../../../utils/search";
import { parseCsv } from "../../../../utils/parseCsvCustomer";
import {
  CommitteeApi,
  CommitteeMemberFormState,
} from "../../../../types/typesComittee";
import {
  getListCommittee,
  searchCount,
} from "../../../../services/apiCommittee";
import { mapApiToCommitteeForm } from "../../../../utils/mapper/mapperCommittee";

type CommitteeTable = {
  loginCode: string;
  name: string;
  email: string;
  organisation: string;
  position: string;
  status: "active" | "inactive";
};

const pageSize = 6;

const csvHeaders = [
  "Mã",
  "Họ và tên",
  "Email",
  "Tên đơn vị",
  "Chức vụ",
  "Tình trạng hoạt động",
];

type PendingImport = {
  fileName: string;
  members: ImportRow[];
};

type ImportRow = {
  loginCode: string;
  name: string;
  email: string;
  organisation: string;
  position: string;
  status: "active" | "inactive";
  statusLabel: string;
  error?: string;
};

// Đọc CSV theo tên cột và kiểm tra toàn bộ dữ liệu trước khi cho phép xác nhận.
const readMembers = (
  rows: string[][],
  existingCodes: Set<string>
): ImportRow[] => {
  if (rows.length < 2) {
    throw new Error("File CSV không có dữ liệu để nhập.");
  }
  const headers = rows[0].map(normalizeText);
  const missingHeaders = csvHeaders.filter(
    (header) => !headers.includes(normalizeText(header))
  );
  if (missingHeaders.length > 0) {
    throw new Error(`File thiếu cột: ${missingHeaders.join(", ")}.`);
  }
  const indexes = csvHeaders.map((header) =>
    headers.indexOf(normalizeText(header))
  );
  const codes = new Map<string, number>();
  rows.slice(1).forEach((row) => {
    const code = normalizeText(row[indexes[0]] ?? "");
    codes.set(code, (codes.get(code) ?? 0) + 1);
  });
  return rows.slice(1).map<ImportRow>((row, index) => {
    const line = index + 2;
    const errors: string[] = [];
    if (indexes.some((column) => column >= row.length)) {
      errors.push(`Dòng ${line} không đủ cột dữ liệu.`);
    }
    const values = indexes.map((column) => (row[column] ?? "").trim());
    const missingValues = [0, 1, 2, 4]
      .filter((column) => !values[column])
      .map((column) => csvHeaders[column]);
    if (missingValues.length > 0) {
      errors.push(`Thiếu dữ liệu: ${missingValues.join(", ")}.`);
    }
    const status = normalizeText(values[5]);
    if (
      status !== normalizeText("Đang hoạt động") &&
      status !== normalizeText("Ngưng hoạt động")
    ) {
      errors.push("Tình trạng hoạt động không hợp lệ.");
    }
    const code = normalizeText(values[0]);
    if ((codes.get(code) ?? 0) > 1) {
      errors.push("Mã bị trùng trong file CSV.");
    }
    if (existingCodes.has(code)) {
      errors.push("Mã đã tồn tại trong danh sách.");
    }
    return {
      loginCode: values[0],
      name: values[1],
      email: values[2],
      organisation: values[3],
      position: values[4],
      status:
        status === normalizeText("Ngưng hoạt động") ? "inactive" : "active",
      statusLabel: values[5],
      error: errors.length > 0 ? errors.join(" ") : undefined,
    };
  });
};

const columnWidth = (value: number) => `calc(${value}px * var(--s))`;

type MemberAction = "detail" | "edit" | "sponsor-history" | "fee-history";

const getStatusNumber = (status: string): number => {
  if (status === "Đang hoạt động") return 1;
  if (status === "Ngưng hoạt động") return 2;
  return 0;
};

const mapToMemberRecord = (
  values: CommitteeMemberFormState
): CommitteeTable => {
  return {
    loginCode: values.loginCode,
    name: values.fullName,
    email: values.email,
    organisation: values.organisationName,
    position: values.position,
    status: values.activityStatus === "inactive" ? "inactive" : "active",
  };
};

const Member = () => {
  const { setActions } = useOutletContext<MainContext>();
  const navigate = useNavigate();
  const [status, setStatus] = useState("Tất cả");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [data, setData] = useState<CommitteeTable[]>([]);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(
    null
  );
  //handleMemberAction
  const handleMemberAction = (action: string, member: CommitteeTable) => {
    switch (action as MemberAction) {
      case "detail":
        navigate(`/customers/committee-members/${member.loginCode}`);
        break;
      case "edit":
        navigate(`/customers/committee-members/${member.loginCode}/edit`);
        break;
      case "sponsor-history":
        navigate(
          `/customers/committee-members/${member.loginCode}/sponsor-history`
        );
        break;
      case "fee-history":
        navigate(
          `/customers/committee-members/${member.loginCode}/fee-history`
        );
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    const handleGetList = async () => {
      try {
        const statusParam = getStatusNumber(status);
        const searchParam = keyword.trim() || "___@_@___";
        // console.log(1);
        const list = await getListCommittee({
          memberType: 1,
          status: statusParam,
          search: searchParam,
          pN: page,
          pS: pageSize,
        });
        if (Array.isArray(list)) {
          const result: CommitteeTable[] = list.map((item: CommitteeApi) =>
            mapToMemberRecord(mapApiToCommitteeForm(item))
          );
          setData(result);
        } else {
          setData([]);
        }
        // Đếm tổng số lượng cho phân trang
        try {
          const count = await searchCount(1, statusParam, searchParam);
          if (typeof count === "number") {
            setTotal(count);
          } else if (count && typeof count.count === "number") {
            setTotal(count.count);
          }
        } catch {
          setTotal((prev) => Math.max(prev, list?.length ?? 0));
        }
      } catch (err) {
        console.error("Lỗi lấy danh sách ban chấp hành:", err);
      }
    };
    handleGetList();
  }, [page, keyword, status]);

  const columns: TableColumn<CommitteeTable>[] = [
    {
      key: "stt",
      title: "STT",
      width: columnWidth(58),
      align: "center",
      render: (_value, _record, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: "code",
      title: "Mã",
      dataIndex: "loginCode",
      width: columnWidth(124),
      align: "center",
    },
    {
      key: "name",
      title: "Họ và tên",
      dataIndex: "name",
    },
    {
      key: "email",
      title: "Email",
      dataIndex: "email",
    },
    {
      key: "organisation",
      title: "Tên đơn vị",
      dataIndex: "organisation",
    },
    {
      key: "position",
      title: "Chức vụ",
      dataIndex: "position",
    },
    {
      key: "status",
      title: "Tình trạng hoạt động",
      width: columnWidth(190),
      render: (_value, record) => {
        const memberStatus = memberStatusMap[record.status] ?? {
          label:
            record.status === "active" ? "Đang hoạt động" : "Ngưng hoạt động",
          type: record.status === "active" ? "success" : "error",
        };
        return <Status text={memberStatus.label} status={memberStatus.type} />;
      },
    },
    {
      key: "actions",
      title: "Hành động",
      width: columnWidth(158),
      align: "center",
      render: (_value, record) => (
        <div className="member-action-cell">
          <ActionMenu
            variant="secondary"
            items={[
              {
                key: "detail",
                label: "Chi tiết",
              },
              {
                key: "edit",
                label: "Chỉnh sửa",
              },
              {
                key: "sponsor-history",
                label: "Lịch sử tài trợ",
              },
              {
                key: "fee-history",
                label: "Lịch sử đóng hội phí",
              },
            ]}
            onSelect={(action) => handleMemberAction(action, record)}
          />
        </div>
      ),
    },
  ];

  const importColumns: TableColumn<ImportRow>[] = [
    {
      key: "stt",
      title: "STT",
      width: columnWidth(58),
      align: "center",
      render: (_value, _row, index) => index + 1,
    },
    ...csvHeaders.map((title, index) => ({
      key: ["code", "name", "email", "organisation", "position", "statusLabel"][
        index
      ],
      title,
      dataIndex: [
        "loginCode",
        "name",
        "email",
        "organisation",
        "position",
        "statusLabel",
      ][index] as keyof ImportRow,
    })),
    {
      key: "error",
      title: "Kiểm tra dữ liệu",
      render: (_value, row) => row.error ?? "Hợp lệ",
    },
  ];

  useEffect(() => {
    //exportCsv
    const exportCsv = () => {
      const rows = data.map((member, index) => [
        String((page - 1) * pageSize + index + 1),
        member.loginCode,
        member.name,
        member.email,
        member.organisation,
        member.position,
        memberStatusMap[member.status]?.label ??
          (member.status === "active" ? "Đang hoạt động" : "Ngưng hoạt động"),
      ]);
      const csv = [["STT", ...csvHeaders], ...rows]
        .map((row) =>
          row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")
        )
        .join("\r\n");
      const url = URL.createObjectURL(
        new Blob([`\uFEFF${csv}`], {
          type: "text/csv;charset=utf-8",
        })
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "danh-sach-khach-hang.csv";
      link.click();
      URL.revokeObjectURL(url);
    };
    //importCsv
    const importCsv = async (file: File) => {
      setPendingImport(null);
      const isCsv =
        /\.csv$/i.test(file.name) &&
        (!file.type ||
          file.type === "text/csv" ||
          file.type === "application/vnd.ms-excel");
      if (!isCsv) {
        window.alert("Vui lòng chọn file CSV hợp lệ.");
        return;
      }
      try {
        const currentCodes = new Set(
          data.map((member) => normalizeText(member.loginCode))
        );
        const imported = readMembers(parseCsv(await file.text()), currentCodes);
        setPendingImport({ fileName: file.name, members: imported });
      } catch (error) {
        window.alert(
          error instanceof Error
            ? error.message
            : "Không thể đọc dữ liệu CSV. Vui lòng kiểm tra lại file."
        );
      }
    };

    setActions([
      {
        type: "add",
        onClick: () => navigate("/customers/committee-members/create"),
      },
      {
        type: "upload",
        onFileSelect: importCsv,
      },
      {
        type: "export",
        onClick: exportCsv,
      },
    ]);
    return () => setActions([]);
  }, [data, page, navigate, setActions]);

  // Chỉ thêm các dòng hợp lệ sau khi xem trước, kiểm tra lại mã tại thời điểm nhập.
  const confirmImport = () => {
    if (!pendingImport) return;
    const codes = new Set(
      data.map((member) => normalizeText(member.loginCode))
    );
    const validMembers = pendingImport.members.filter(
      (member) => !member.error
    );
    if (
      validMembers.some((member) => codes.has(normalizeText(member.loginCode)))
    ) {
      setPendingImport({
        ...pendingImport,
        members: pendingImport.members.map((member) => ({
          ...member,
          error:
            member.error ??
            (codes.has(normalizeText(member.loginCode))
              ? "Mã đã tồn tại trong danh sách."
              : undefined),
        })),
      });
      return;
    }
    if (validMembers.length === 0) return;
    const imported: CommitteeTable[] = validMembers.map(
      ({ statusLabel, error, ...member }) => member
    );
    setData((prev) => [...prev, ...imported]);
    setKeyword("");
    setStatus("Tất cả");
    setPage(1);
    setPendingImport(null);
  };
  return (
    <>
      <div className="frame">
        <ListToolbar
          keyword={keyword}
          onKeywordChange={(val) => {
            setKeyword(val);
            setPage(1);
          }}
        >
          <Filter
            label="Tình trạng hoạt động"
            filters={memberStatusOptions}
            value={status}
            onChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
          />
        </ListToolbar>
        <Table<CommitteeTable>
          className={styles["member-table"]}
          columns={columns}
          data={data}
          rowKey="loginCode"
        />
        {pendingImport && (
          <section
            className={styles["member-import"]}
            aria-label="Xem trước dữ liệu nhập"
          >
            <h3>Xem trước dữ liệu nhập từ file</h3>
            <p>
              {pendingImport.fileName}:{" "}
              {pendingImport.members.filter((member) => !member.error).length}/
              {pendingImport.members.length} dòng hợp lệ. Chỉ những dòng hợp lệ
              được thêm vào danh sách sau khi xác nhận.
            </p>
            <div className={styles["member-import-table"]}>
              <Table<ImportRow>
                columns={importColumns}
                data={pendingImport.members}
                rowKey="loginCode"
              />
            </div>
            <div className={styles["member-import-actions"]}>
              <Button
                text="Hủy"
                primary={false}
                onClick={() => setPendingImport(null)}
              />
              {pendingImport.members.some((member) => !member.error) ? (
                <Button text="Xác nhận nhập" onClick={confirmImport} />
              ) : (
                <p role="status">
                  Không có dòng hợp lệ. Vui lòng kiểm tra lại file.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
      <div>
        <Pagination
          total={total || data.length}
          currentPage={page}
          pageSize={pageSize}
          onChange={setPage}
        />
      </div>
    </>
  );
};

export default Member;
