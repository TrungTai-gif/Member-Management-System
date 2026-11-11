import React from "react";
import Search from "../../../components/Search/Search";
import styles from "./ListToolBar.module.css";

type ListToolbarProps = {
  children: React.ReactNode;
  keyword: string;
  onKeywordChange: (value: string) => void;
  searchLabel?: string;
  searchPosition?: "left" | "right";
  searchPlaceholder?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
};

const ListToolbar = ({
  children,
  keyword,
  onKeywordChange,
  searchLabel,
  searchPosition = "right",
  searchPlaceholder,
  onKeyDown,
}: ListToolbarProps) => {
  return (
    <div
      className={`${styles.toolbar} ${
        searchPosition === "left" ? styles["toolbar-left"] : ""
      }`}
    >
      <div className={styles.filters}>{children}</div>

      <div
        className={`${styles.searchWrapper} ${
          searchPosition === "left" ? styles["search-wrapper-left"] : ""
        }`}
      >
        {searchLabel && (
          <label className={styles.searchLabel}>{searchLabel}</label>
        )}

        <Search
          className={styles.search}
          value={keyword}
          onChange={onKeywordChange}
          placeholder={searchPlaceholder}
          onKeyDown={onKeyDown}
        />
      </div>
    </div>
  );
};

export default ListToolbar;
