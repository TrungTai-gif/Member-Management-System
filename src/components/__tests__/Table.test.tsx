import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Table, { type TableColumn } from "../Table/Table";

type Row = { id: string; name: string; amount?: number | null; note?: string; active?: boolean };
const rows: Row[] = [
  { id: "b", name: "Beta", amount: 0, note: "  ", active: false },
  { id: "a", name: "Alpha", amount: 12, note: "Member", active: true },
];
const columns: TableColumn<Row>[] = [
  { key: "index", title: "STT", render: (_, __, index) => index + 1 },
  { key: "name", title: "Name", dataIndex: "name", width: "40%" },
  { key: "amount", title: "Amount", dataIndex: "amount", align: "right" },
  { key: "note", title: "Note", dataIndex: "note" },
];

// Both responsive trees stay mounted. CSS media queries cannot run in JSDOM.
function mobile(container: HTMLElement) {
  // eslint-disable-next-line testing-library/no-node-access -- Both responsive trees are mounted; this wrapper has no accessible role.
  const list = container.querySelector(".mobileCardList");
  if (!(list instanceof HTMLElement)) throw new Error("Missing mobile cards");
  return list;
}

test("renders caller order without sorting and updates when the caller supplies sorted data", () => {
  const { rerender } = render(<Table columns={columns} data={rows} rowKey="id" mobileMode="scroll" />);
  expect(screen.getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[1].textContent)).toEqual(["Beta", "Alpha"]);
  rerender(<Table columns={columns} data={[rows[1], rows[0]]} rowKey="id" mobileMode="scroll" />);
  expect(screen.getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[1].textContent)).toEqual(["Alpha", "Beta"]);
  expect(screen.getByRole("columnheader", { name: "Amount" })).toHaveStyle({ textAlign: "right" });
});

test("renders raw values, zero and false, with placeholders for missing or blank data", () => {
  render(<Table columns={[...columns, { key: "active", title: "Active", dataIndex: "active" }]} data={[rows[0], { id: "empty", name: "", amount: null }]} rowKey="id" mobileMode="scroll" />);
  const [first, second] = screen.getAllByRole("row").slice(1);
  expect(within(first).getByRole("cell", { name: "0" })).toHaveAttribute("title", "0");
  expect(within(first).getByRole("cell", { name: "false" })).toBeInTheDocument();
  expect(within(first).getByRole("cell", { name: "--" })).toBeInTheDocument();
  expect(within(second).getAllByRole("cell", { name: "--" })).toHaveLength(4);
});

test("passes the original record, value and displayed index to cell renderers", () => {
  const renderCell = jest.fn((value: Row[keyof Row] | undefined, record: Row, index: number) => <strong>{`${record.id}:${value}:${index}`}</strong>);
  render(<Table columns={[{ key: "custom", title: <span>Custom</span>, dataIndex: "name", render: renderCell }]} data={rows} rowKey={(row) => row.id} mobileMode="scroll" />);
  expect(renderCell).toHaveBeenNthCalledWith(1, "Beta", rows[0], 0);
  expect(renderCell).toHaveBeenNthCalledWith(2, "Alpha", rows[1], 1);
  expect(screen.getByText("b:Beta:0")).toBeInTheDocument();
});

test.each([
  [{}, "Không có dữ liệu phù hợp"],
  [{ emptyText: "No members" }, "No members"],
  [{ error: true }, "Không thể tải dữ liệu"],
])("empty state %j is consistent in desktop and mobile", (props, text) => {
  const { container } = render(<Table columns={columns} data={[]} rowKey="id" {...props} />);
  expect(within(screen.getByRole("table")).getByText(text)).toHaveAttribute("colspan", String(columns.length));
  expect(within(mobile(container)).getByText(text)).toBeInTheDocument();
});

test("loading empty state renders centered spinner and text in desktop and mobile", () => {
  const { container } = render(<Table columns={columns} data={[]} rowKey="id" loading error />);
  const desktopCell = within(screen.getByRole("table")).getByRole("cell");
  expect(desktopCell).toHaveAttribute("colspan", String(columns.length));
  expect(within(desktopCell).getByText("Đang tải dữ liệu...")).toBeInTheDocument();
  expect(within(mobile(container)).getByText("Đang tải dữ liệu...")).toBeInTheDocument();
});

test("loading retains existing rows under an overlay and removes it when complete", () => {
  const { rerender } = render(<Table columns={columns} data={rows} rowKey="id" loading mobileMode="scroll" className="members" />);
  expect(screen.getByRole("cell", { name: "Beta" })).toBeInTheDocument();
  expect(screen.getByLabelText("Đang tải dữ liệu")).toBeInTheDocument();
  rerender(<Table columns={columns} data={rows} rowKey="id" mobileMode="scroll" />);
  expect(screen.queryByLabelText("Đang tải dữ liệu")).not.toBeInTheDocument();
});

test.each(["Enter", " "])("desktop row supports click and %j with record and index", (key) => {
  const onRowClick = jest.fn();
  render(<Table columns={columns} data={rows} rowKey="id" onRowClick={onRowClick} mobileMode="scroll" />);
  const row = screen.getAllByRole("row")[2];
  expect(row).toHaveAttribute("tabindex", "0");
  userEvent.click(within(row).getByText("Alpha"));
  fireEvent.keyDown(row, { key });
  fireEvent.keyDown(row, { key: "ArrowDown" });
  expect(onRowClick.mock.calls).toEqual([[rows[1], 1], [rows[1], 1]]);
});

test("rows without a click handler do not enter the keyboard tab order", () => {
  render(<Table columns={columns} data={rows} rowKey="id" mobileMode="scroll" />);
  expect(screen.getAllByRole("row")[1]).not.toHaveAttribute("tabindex");
});

test("caller-owned selection remains attached to row keys after reorder", () => {
  function Selection({ data }: { data: Row[] }) {
    const [selected, setSelected] = useState<string[]>([]);
    return <Table columns={[{ key: "selection", title: "Select", render: (_, row) => <input type="checkbox" aria-label={`Select ${row.name}`} checked={selected.includes(row.id)} onChange={(event) => setSelected(event.target.checked ? [...selected, row.id] : selected.filter((id) => id !== row.id))} /> }, ...columns]} data={data} rowKey="id" mobileMode="scroll" />;
  }
  const { rerender } = render(<Selection data={rows} />);
  userEvent.click(screen.getByRole("checkbox", { name: "Select Beta" }));
  rerender(<Selection data={[rows[1], rows[0]]} />);
  expect(screen.getByRole("checkbox", { name: "Select Beta" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Select Alpha" })).not.toBeChecked();
});

test("mobile cards group index, selection and actions while hiding empty fields and retaining zero", () => {
  const onRowClick = jest.fn();
  const onSelect = jest.fn();
  const onAction = jest.fn();
  const { container } = render(<Table columns={[
    { key: "check", title: "Select", render: () => <input type="checkbox" aria-label="Select member" onChange={onSelect} /> },
    ...columns,
    { key: "actions", title: "Hành động", render: () => <button onClick={onAction}>Details</button> },
  ]} data={[rows[0]]} rowKey="id" onRowClick={onRowClick} />);
  const cards = mobile(container);
  expect(within(cards).getByText("#1")).toBeInTheDocument();
  expect(within(cards).getByText("0")).toBeInTheDocument();
  expect(within(cards).queryByText("Note")).not.toBeInTheDocument();
  userEvent.click(within(cards).getByRole("checkbox"));
  userEvent.click(within(cards).getByRole("button", { name: "Details" }));
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onRowClick).not.toHaveBeenCalled();
  userEvent.click(within(cards).getByText("Beta"));
  // eslint-disable-next-line testing-library/no-node-access -- The focusable card wrapper has no role; test its explicit keyboard handler.
  fireEvent.keyDown(within(cards).getByText("Beta").closest(".cardClickable")!, { key: "Enter" });
  expect(onRowClick.mock.calls).toEqual([[rows[0], 0], [rows[0], 0]]);
});

test("keyboard activation of a mobile selection checkbox does not also open the row", () => {
  const onRowClick = jest.fn();
  const { container } = render(<Table columns={[{ key: "check", title: "Select", render: () => <input type="checkbox" aria-label="Select member" /> }, ...columns]} data={[rows[0]]} rowKey="id" onRowClick={onRowClick} />);
  const checkbox = within(mobile(container)).getByRole("checkbox");
  checkbox.focus();
  userEvent.keyboard(" ");
  expect(onRowClick).not.toHaveBeenCalled();
  expect(checkbox).toBeChecked();
});

test("Space on a desktop selection checkbox does not also open the row", () => {
  const onRowClick = jest.fn();
  render(<Table columns={[{ key: "check", title: "Select", render: () => <input type="checkbox" aria-label="Select member" onClick={(event) => event.stopPropagation()} /> }, ...columns]} data={[rows[0]]} rowKey="id" onRowClick={onRowClick} mobileMode="scroll" />);
  const checkbox = screen.getByRole("checkbox", { name: "Select member" });
  checkbox.focus();
  userEvent.keyboard(" ");
  expect(checkbox).toBeChecked();
  expect(onRowClick).not.toHaveBeenCalled();
});

test.each(["{enter}", " "])("%s on a desktop action button activates only that control", (key) => {
  const onRowClick = jest.fn();
  const onAction = jest.fn();
  render(<Table columns={[...columns, { key: "actions", title: "Actions", render: () => <button onClick={(event) => { event.stopPropagation(); onAction(); }}>Details</button> }]} data={[rows[0]]} rowKey="id" onRowClick={onRowClick} mobileMode="scroll" />);
  screen.getByRole("button", { name: "Details" }).focus();
  userEvent.keyboard(key);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onRowClick).not.toHaveBeenCalled();
});

test("Space still opens a focused mobile row", () => {
  const onRowClick = jest.fn();
  const { container } = render(<Table columns={columns} data={[rows[0]]} rowKey="id" onRowClick={onRowClick} />);
  // eslint-disable-next-line testing-library/no-node-access -- The focusable mobile row has no semantic role.
  const card = within(mobile(container)).getByText("Beta").closest<HTMLElement>(".cardClickable")!;
  card.focus();
  expect(card).toHaveFocus();
  fireEvent.keyDown(card, { key: " " });
  expect(onRowClick.mock.calls).toEqual([[rows[0], 0]]);
});

test("custom mobile rendering receives the record and index; scroll mode omits cards", () => {
  const renderCard = jest.fn((row: Row, index: number) => <article>{row.name} card {index}</article>);
  const { container, rerender } = render(<Table columns={columns} data={rows} rowKey="id" renderMobileCard={renderCard} />);
  expect(within(mobile(container)).getByText("Alpha card 1")).toBeInTheDocument();
  expect(renderCard).toHaveBeenNthCalledWith(1, rows[0], 0);
  expect(renderCard).toHaveBeenNthCalledWith(2, rows[1], 1);
  rerender(<Table columns={columns} data={rows} rowKey="id" mobileMode="scroll" renderMobileCard={renderCard} />);
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access -- Assert the CSS-controlled responsive tree is absent in scroll mode.
  expect(container.querySelector(".mobileCardList")).toBeNull();
  // eslint-disable-next-line testing-library/no-node-access -- Scroll behavior is provided by this unlabelled CSS wrapper.
  expect(screen.getByRole("table").parentElement).toHaveClass("scrollTable");
});

test("total row remains in desktop data and becomes a separate mobile summary with zero totals", () => {
  const { container } = render(<Table columns={columns} data={[rows[1], { id: "total", name: "Tổng cộng", amount: 0 }]} rowKey="id" hasTotalRow />);
  expect(screen.getAllByRole("row")).toHaveLength(3);
  const cards = mobile(container);
  // eslint-disable-next-line testing-library/no-node-access -- Mobile card and summary wrappers have no semantic roles.
  expect(cards.querySelectorAll(".card")).toHaveLength(1);
  // eslint-disable-next-line testing-library/no-node-access -- Scope assertions to the summary rather than the simultaneously mounted desktop row.
  const summary = cards.querySelector(".totalCard") as HTMLElement;
  expect(within(summary).getByText("Tổng cộng")).toBeInTheDocument();
  expect(within(summary).getByText("0")).toBeInTheDocument();
  expect(within(summary).queryByText("Note")).not.toBeInTheDocument();
  expect(within(summary).queryByText("STT")).not.toBeInTheDocument();
});

test("renderExpandedRow toggles detail content on row/button click", () => {
  render(
    <Table
      columns={columns}
      data={[rows[0]]}
      rowKey="id"
      renderExpandedRow={(row) => <div>Chi tiết mở rộng: {row.name}</div>}
    />,
  );
  expect(screen.queryByText("Chi tiết mở rộng: Beta")).not.toBeInTheDocument();
  const table = screen.getByRole("table");
  const toggleBtn = within(table).getByRole("button", { name: "Xem chi tiết" });
  expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(toggleBtn);
  expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
  expect(within(table).getByText("Chi tiết mở rộng: Beta")).toBeInTheDocument();

  fireEvent.click(toggleBtn);
  expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("Chi tiết mở rộng: Beta")).not.toBeInTheDocument();
});
