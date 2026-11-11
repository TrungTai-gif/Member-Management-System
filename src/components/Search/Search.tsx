import React from "react";
import styles from "./Search.module.css";
import searchIcon from "../../assets/icons/fi_search.svg";
type SearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
};
//Hiển thị ô tìm kiếm và cập nhật từ khóa
const Search: React.FC<SearchProps> = ({
  value,
  onChange,
  placeholder = "Từ khóa",
  className = "",
  onKeyDown,
}) => {
  return (
    <div className={`${styles.search} ${className}`}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={styles["search-input"]}
        onKeyDown={onKeyDown}
      />
      <img src={searchIcon} alt="" className={styles["search-icon"]} />
    </div>
  );
};
export default Search;
