import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import styles from "./Member.module.css";

import { MainContext } from "../../../../layouts/MainScreen/MainScreen";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import Filter from "../../../../components/Filter/Filter";
import Pagination from "../../../../components/Pagination/Pagination";
import Button from "../../../../components/Button/Button";
import ListToolbar from "../../../../features/customers/ListToolBar/ListToolBar";
import Status from "../../../../components/Status/Status";
import Table, {
  type TableColumn,
} from "../../../../components/Table/Table";

import {
  memberRecords,
  memberStatusMap,
  memberStatusOptions,
  replaceCommitteeMembers,
  removeCommitteeMembers,
  type MemberRecord,
} from "../../../../data/committee.mock";

import { normalizeText } from "../../../../utils/search";
import { parseCsv } from "../../../../utils/parseCsvCustomer";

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

type ImportRow = MemberRecord & {
  statusLabel: string;
  error?: string;
};

// Đọc CSV theo tên cột và kiểm tra toàn bộ dữ liệu trước khi cho phép xác nhận.
const readMembers = (rows: string[][]): ImportRow[] => {
  if (rows.length < 2) {
    throw new Error("File CSV không có dữ liệu để nhập.");
  }

  const headers = rows[0].map(normalizeText);
  const missingHeaders = csvHeaders.filter(
    (header) => !headers.includes(normalizeText(header)),
  );

  if (missingHeaders.length > 0) {
    throw new Error(`File thiếu cột: ${missingHeaders.join(", ")}.`);
  }

  const indexes = csvHeaders.map((header) => headers.indexOf(normalizeText(header)));
  const codes = new Map<string, number>();
  rows.slice(1).forEach((row) => {
    const code = normalizeText(row[indexes[0]] ?? "");
    codes.set(code, (codes.get(code) ?? 0) + 1);
  });
  const currentCodes = new Set(memberRecords.map((member) => normalizeText(member.code)));
  const importId = Date.now();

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
    if (currentCodes.has(code)) {
      errors.push("Mã đã tồn tại trong danh sách.");
    }

    return {
      id: `imported-${importId}-${index}`,
      code: values[0],
      name: values[1],
      email: values[2],
      organisation: values[3],
      position: values[4],
      status: status === normalizeText("Ngưng hoạt động") ? "inactive" : "active",
      statusLabel: values[5],
      error: errors.length > 0 ? errors.join(" ") : undefined,
    };
  });
};


const columnWidth = (value: number) => `calc(${value}px * var(--s))`;

type MemberAction =
  | "detail"
  | "edit"
  | "sponsor-history"
  | "fee-history";

const Member = () => {
  const { setActions } = useOutletContext<MainContext>();
  const navigate = useNavigate();

  const [status, setStatus] = useState("Tất cả");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [records, setRecords] = useState(memberRecords);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  const handleMemberAction = (
    action: string,
    member: MemberRecord,
  ) => {
    switch (action as MemberAction) {
      case "detail":
        navigate(`/customers/committee-members/${member.id}`);
        break;

      case "edit":
        navigate(`/customers/committee-members/${member.id}/edit`);
        break;

      case "sponsor-history":
        navigate(
          `/customers/committee-members/${member.id}/sponsor-history`,
        );
        break;

      case "fee-history":
        navigate(
          `/customers/committee-members/${member.id}/fee-history`,
        );
        break;

      default:
        break;
    }
  };

  const filteredMembers = useMemo(() => {
    const query = normalizeText(keyword);

    return records.filter((member) => {
      const statusMatches =
        status === "Tất cả" ||
        memberStatusMap[member.status].label === status;

      const keywordMatches =
        !query ||
        normalizeText(
          [
            member.code,
            member.name,
            member.email,
            member.organisation,
            member.position,
          ].join(" "),
        ).includes(query);

      return statusMatches && keywordMatches;
    });
  }, [keyword, records, status]);

  const columns: TableColumn<MemberRecord>[] = [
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
      dataIndex: "code",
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
        const memberStatus = memberStatusMap[record.status];

        return (
          <Status
            text={memberStatus.label}
            status={memberStatus.type}
          />
        );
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
            onSelect={(action) =>
              handleMemberAction(action, record)
            }
          />
        </div>
      ),
    },
  ];

  const importColumns: TableColumn<ImportRow>[] = [
    { key: "stt", title: "STT", width: columnWidth(58), render: (_value, _row, index) => index + 1 },
    ...csvHeaders.map((title, index) => ({
      key: ["code", "name", "email", "organisation", "position", "statusLabel"][index],
      title,
      dataIndex: ["code", "name", "email", "organisation", "position", "statusLabel"][index] as keyof ImportRow,
    })),
    { key: "error", title: "Kiểm tra dữ liệu", render: (_value, row) => row.error ?? "Hợp lệ" },
  ];

  useEffect(() => {
    const exportCsv = () => {
      const rows = filteredMembers.map((member, index) => [
        String(index + 1),
        member.code,
        member.name,
        member.email,
        member.organisation,
        member.position,
        memberStatusMap[member.status].label,
      ]);

      const csv = [["STT", ...csvHeaders], ...rows]
        .map((row) =>
          row
            .map((cell) => `"${cell.replaceAll('"', '""')}"`)
            .join(","),
        )
        .join("\r\n");

      const url = URL.createObjectURL(
        new Blob([`\uFEFF${csv}`], {
          type: "text/csv;charset=utf-8",
        }),
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = "danh-sach-khach-hang.csv";
      link.click();

      URL.revokeObjectURL(url);
    };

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
        const imported = readMembers(parseCsv(await file.text()));
        setPendingImport({ fileName: file.name, members: imported });
      } catch (error) {
        window.alert(
          error instanceof Error
            ? error.message
            : "Không thể đọc dữ liệu CSV. Vui lòng kiểm tra lại file.",
        );
      }
    };

    const deleteFiltered = () => {
      if (filteredMembers.length === 0) return;

      const confirmed = window.confirm(
        "Bạn có chắc muốn xóa danh sách đang hiển thị không?",
      );

      if (!confirmed) return;

      const deletedIds = new Set(
        filteredMembers.map((member) => member.id),
      );

      removeCommitteeMembers(deletedIds);
      setRecords([...memberRecords]);
      setPage(1);
    };

    setActions([
      {
        type: "add",
        onClick: () =>
          navigate("/customers/committee-members/create"),
      },
      {
        type: "upload",
        onFileSelect: importCsv,
      },
      {
        type: "export",
        onClick: exportCsv,
      },
      {
        type: "delete",
        onClick: deleteFiltered,
      },
    ]);

    return () => setActions([]);
  }, [filteredMembers, navigate, setActions]);

  useEffect(() => {
    setPage(1);
  }, [keyword, status]);

  const visibleMembers = filteredMembers.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  // Chỉ thêm các dòng hợp lệ sau khi xem trước, kiểm tra lại mã tại thời điểm nhập.
  const confirmImport = () => {
    if (!pendingImport) return;

    const codes = new Set(memberRecords.map((member) => normalizeText(member.code)));
    const validMembers = pendingImport.members.filter((member) => !member.error);
    if (validMembers.some((member) => codes.has(normalizeText(member.code)))) {
      setPendingImport({
        ...pendingImport,
        members: pendingImport.members.map((member) => ({
          ...member,
          error: member.error ?? (codes.has(normalizeText(member.code)) ? "Mã đã tồn tại trong danh sách." : undefined),
        })),
      });
      return;
    }
    if (validMembers.length === 0) return;

    const imported = validMembers.map(({ statusLabel, error, ...member }) => member);
    replaceCommitteeMembers([...memberRecords, ...imported]);
    setRecords([...memberRecords]);
    setKeyword("");
    setStatus("Tất cả");
    setPage(1);
    setPendingImport(null);
  };

  return (
    <>
      <div className="frame">
        <ListToolbar keyword={keyword} onKeywordChange={setKeyword}>
          <Filter
            label="Tình trạng hoạt động"
            filters={memberStatusOptions}
            value={status}
            onChange={setStatus}
          />
        </ListToolbar>

        <Table
          className={styles["member-table"]}
          columns={columns}
          data={visibleMembers}
          rowKey="id"
        />

        {pendingImport && (
          <section className={styles["member-import"]} aria-label="Xem trước dữ liệu nhập">
            <h3>Xem trước dữ liệu nhập từ file</h3>
            <p>
              {pendingImport.fileName}: {pendingImport.members.filter((member) => !member.error).length}/{pendingImport.members.length} dòng hợp lệ.
              Chỉ những dòng hợp lệ được thêm vào danh sách sau khi xác nhận.
            </p>
            <div className={styles["member-import-table"]}>
              <Table columns={importColumns} data={pendingImport.members} rowKey="id" />
            </div>
            <div className={styles["member-import-actions"]}>
              <Button text="Hủy" primary={false} onClick={() => setPendingImport(null)} />
              {pendingImport.members.some((member) => !member.error) ? (
                <Button text="Xác nhận nhập" onClick={confirmImport} />
              ) : (
                <p role="status">Không có dòng hợp lệ. Vui lòng kiểm tra lại file.</p>
              )}
            </div>
          </section>
        )}
      </div>

      <div>
        <Pagination
          total={filteredMembers.length}
          currentPage={page}
          pageSize={pageSize}
          onChange={setPage}
        />
      </div>

    </>
  );
};

export default Member;
