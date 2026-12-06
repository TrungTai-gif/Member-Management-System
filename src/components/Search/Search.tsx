import React, { useId } from "react";
import styles from "./Search.module.css";
import searchIcon from "../../assets/icons/fi_search.svg";
type SearchProps = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
};
//Hiển thị ô tìm kiếm và cập nhật từ khóa
const Search: React.FC<SearchProps> = ({
  id,
  name = "search",
  value,
  onChange,
  placeholder = "Từ khóa",
  className = "",
  onKeyDown,
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`${styles.search} ${className}`}>
      <input
        id={inputId}
        name={name}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={styles["search-input"]}
        onKeyDown={onKeyDown}
      />
      <img src={searchIcon} alt="" className={styles["search-icon"]} />
    </div>
  );
};
export default Search;
