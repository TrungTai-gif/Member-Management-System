import type { Option } from "../data/options.mock";

export const ALL = "Tất cả";

export const filterList = (options: Option[]): string[] => [
  ALL,
  ...options.map((option) => option.label),
];

export const labelOf = (options: Option[], value: string): string =>
  options.find((option) => option.value === value)?.label ?? "";

export const valueOf = (options: Option[], label: string): string =>
  options.find((option) => option.label === label.trim())?.value ?? "";

export const valuesOf = (options: Option[], labels: string): string[] =>
  labels
    .split(",")
    .map((label) => valueOf(options, label))
    .filter(Boolean);
