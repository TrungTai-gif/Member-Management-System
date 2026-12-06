import React, { useId } from "react";
import Search from "../../../components/Search/Search";
import ResponsiveToolbar, {
  type ActiveFilterChip,
  type TabletToolbarLayout,
} from "../../../components/ResponsiveToolbar/ResponsiveToolbar";
import styles from "./ListToolBar.module.css";

type ListToolbarProps = {
  children?: React.ReactNode;
  keyword: string;
  onKeywordChange: (value: string) => void;
  searchLabel?: string;
  searchPosition?: "left" | "right";
  searchPlaceholder?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  tabletLayout?: TabletToolbarLayout;
  activeFilters?: ActiveFilterChip[];
  onClearFilters?: () => void;
};

const inferTabletLayout = (count: number): TabletToolbarLayout => {
  if (count >= 4) return "grid-4";
  if (count === 3) return "grid-3";
  if (count === 2) return "grid-2";
  return "single";
};

const ListToolbar = ({
  children,
  keyword,
  onKeywordChange,
  searchLabel,
  searchPosition = "right",
  searchPlaceholder,
  onKeyDown,
  tabletLayout,
  activeFilters,
  onClearFilters,
}: ListToolbarProps) => {
  const searchId = useId();
  const filterCount = React.Children.toArray(children).filter(Boolean).length;
  const hasFilters = searchPosition !== "left" && filterCount > 0;
  const resolvedLayout = tabletLayout ?? inferTabletLayout(filterCount);

  return (
    <ResponsiveToolbar
      className={`${styles.toolbar} ${
        searchPosition === "left" ? styles["toolbar-left"] : ""
      }`}
      tabletLayout={resolvedLayout}
      hasFilters={hasFilters}
      filters={hasFilters ? children : undefined}
      activeFilters={activeFilters}
      onClearFilters={onClearFilters}
      search={
        <div
          className={`${styles.searchWrapper} ${
            searchPosition === "left" ? styles["search-wrapper-left"] : ""
          }`}
        >
          {searchLabel && (
            <label className={styles.searchLabel} htmlFor={searchId}>
              {searchLabel}
            </label>
          )}
          <Search
            id={searchId}
            className={styles.search}
            value={keyword}
            onChange={onKeywordChange}
            placeholder={searchPlaceholder}
            onKeyDown={onKeyDown}
          />
        </div>
      }
    />
  );
};

export default ListToolbar;
