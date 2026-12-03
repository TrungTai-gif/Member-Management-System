import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import TabNavigation, { type TabItem } from "../TabNavigation/TabNavigation";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

const tabs: TabItem[] = [
  { label: "Ban chấp hành", path: "/customers" },
  { label: "Khách hàng cá nhân", path: "/customers/individual" },
  { label: "Đối tác", path: "/customers/partners" },
];

function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  return <><output aria-label="Location">{location.pathname + location.search + location.hash}</output><button onClick={() => navigate(-1)}>Back</button><button onClick={() => navigate("/customers/partners")}>Open partners</button></>;
}

function renderTabs(entry = "/customers", initialTabs = tabs) {
  const tree = (items: TabItem[]) => <MemoryRouter initialEntries={[entry]}><TabNavigation tabs={items} /><Navigation /></MemoryRouter>;
  const view = render(tree(initialTabs));
  const nav = screen.getByRole("navigation");
  // JSDOM has no scrolling/layout: stub only this browser API and supply measured dimensions per case.
  const scrollTo = jest.fn();
  Object.defineProperty(nav, "scrollTo", { configurable: true, value: scrollTo });
  return { ...view, nav, scrollTo, rerenderTabs: (items: TabItem[]) => view.rerender(tree(items)) };
}

function measure(element: HTMLElement, values: { offsetLeft?: number; offsetWidth: number }) {
  Object.entries(values).forEach(([name, value]) => Object.defineProperty(element, name, { configurable: true, value }));
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => { cleanup(); jest.clearAllTimers(); jest.useRealTimers(); });

test("renders links in supplied order with exact root route activation", () => {
  renderTabs();
  expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(tabs.map((tab) => tab.label));
  expect(screen.getByRole("link", { name: "Ban chấp hành" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Đối tác" })).toHaveAttribute("href", "/customers/partners");
});

test("nested tabs do not leave the root tab active", () => {
  renderTabs("/customers/individual");
  expect(screen.getByRole("link", { name: "Khách hàng cá nhân" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Ban chấp hành" })).not.toHaveAttribute("aria-current");
});

test("end matching does not activate a list tab on a detail subroute", () => {
  const { scrollTo } = renderTabs("/customers/individual/42");
  expect(screen.getAllByRole("link").every((link) => !link.hasAttribute("aria-current"))).toBe(true);
  act(() => jest.advanceTimersByTime(50));
  expect(scrollTo).not.toHaveBeenCalled();
});

test("query parameters and hashes preserve active-path matching", () => {
  renderTabs("/customers/partners?page=2#list");
  expect(screen.getByRole("link", { name: "Đối tác" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByLabelText("Location")).toHaveTextContent("/customers/partners?page=2#list");
});

test("clicking a tab changes real history and browser-back restores the previous active tab", () => {
  renderTabs();
  userEvent.click(screen.getByRole("link", { name: "Đối tác" }));
  expect(screen.getByLabelText("Location")).toHaveTextContent("/customers/partners");
  expect(screen.getByRole("link", { name: "Đối tác" })).toHaveAttribute("aria-current", "page");
  userEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByLabelText("Location")).toHaveTextContent("/customers");
  expect(screen.getByRole("link", { name: "Ban chấp hành" })).toHaveAttribute("aria-current", "page");
});

test("tab links support native keyboard Enter navigation", () => {
  renderTabs();
  userEvent.tab();
  userEvent.tab();
  expect(screen.getByRole("link", { name: "Khách hàng cá nhân" })).toHaveFocus();
  userEvent.keyboard("{Enter}");
  expect(screen.getByLabelText("Location")).toHaveTextContent("/customers/individual");
});

test("dynamic club paths retain the encoded club id when switching member tabs", () => {
  const base = `/clubs/${encodeURIComponent("CLB 01")}/members`;
  renderTabs(`${base}/enterprise`, [
    { label: "Thành viên doanh nghiệp", path: `${base}/enterprise` },
    { label: "Thành viên cá nhân", path: `${base}/individual` },
  ]);
  const individual = screen.getByRole("link", { name: "Thành viên cá nhân" });
  expect(individual).toHaveAttribute("href", `${base}/individual`);
  userEvent.click(individual);
  expect(screen.getByLabelText("Location")).toHaveTextContent(`${base}/individual`);
  expect(individual).toHaveAttribute("aria-current", "page");
});

test("centers the active tab after the layout delay using measured offsets", () => {
  const { nav, scrollTo } = renderTabs("/customers/individual");
  measure(nav, { offsetWidth: 200 });
  measure(screen.getByRole("link", { name: "Khách hàng cá nhân" }), { offsetLeft: 200, offsetWidth: 100 });
  act(() => jest.advanceTimersByTime(49));
  expect(scrollTo).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(1));
  expect(scrollTo.mock.calls).toEqual([[{ left: 150, behavior: "smooth" }]]);
});

test("click centering clamps the first tab to zero scroll", () => {
  const { nav, scrollTo } = renderTabs();
  measure(nav, { offsetWidth: 400 });
  const first = screen.getByRole("link", { name: "Ban chấp hành" });
  measure(first, { offsetLeft: 0, offsetWidth: 100 });
  userEvent.click(first);
  expect(scrollTo).toHaveBeenCalledWith({ left: 0, behavior: "smooth" });
});

test("navigation outside the tabs centers the new active tab", () => {
  const { nav, scrollTo } = renderTabs();
  act(() => jest.advanceTimersByTime(50));
  scrollTo.mockClear();
  measure(nav, { offsetWidth: 200 });
  measure(screen.getByRole("link", { name: "Đối tác" }), { offsetLeft: 300, offsetWidth: 100 });
  userEvent.click(screen.getByRole("button", { name: "Open partners" }));
  act(() => jest.advanceTimersByTime(50));
  expect(scrollTo.mock.calls).toEqual([[{ left: 250, behavior: "smooth" }]]);
});

test("permission-filtered tabs update their labels, links and active state", () => {
  const { rerenderTabs } = renderTabs("/customers/individual", [tabs[0]]);
  rerenderTabs([tabs[1], { label: "Partners updated", path: "/customers/partners" }]);
  expect(screen.queryByRole("link", { name: "Ban chấp hành" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Khách hàng cá nhân" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Partners updated" })).toHaveAttribute("href", "/customers/partners");
});

test("centers a newly supplied tab on the next pathname change", () => {
  const { nav, scrollTo, rerenderTabs } = renderTabs("/customers", []);
  act(() => jest.advanceTimersByTime(50));
  expect(scrollTo).not.toHaveBeenCalled();
  rerenderTabs(tabs);
  measure(nav, { offsetWidth: 200 });
  measure(screen.getByRole("link", { name: "Đối tác" }), { offsetLeft: 300, offsetWidth: 100 });
  userEvent.click(screen.getByRole("button", { name: "Open partners" }));
  act(() => jest.advanceTimersByTime(50));
  expect(scrollTo).toHaveBeenCalledWith({ left: 250, behavior: "smooth" });
});

test("unmount cancels a pending layout timer", () => {
  const { unmount, scrollTo } = renderTabs();
  expect(jest.getTimerCount()).toBeGreaterThan(0);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
  act(() => jest.advanceTimersByTime(50));
  expect(scrollTo).not.toHaveBeenCalled();
});
