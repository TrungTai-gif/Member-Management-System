import React, { useEffect, useRef, useState } from "react";
import styles from "./RichTextEditor.module.css";
import { editorColors } from "../../../constants/notification";
import { hasHtmlText, sanitizeHtml } from "../../../utils/sanitizeHtml";
import boldIcon from "../../../assets/icons/bold.svg";
import italicIcon from "../../../assets/icons/italic.svg";
import underlineIcon from "../../../assets/icons/underline.svg";
import strikethroughIcon from "../../../assets/icons/strikethrough.svg";
import letterCaseIcon from "../../../assets/icons/letter-case.svg";
import eraseIcon from "../../../assets/icons/erase.svg";
import ulIcon from "../../../assets/icons/ul.svg";
import olIcon from "../../../assets/icons/ol.svg";
import indentIcon from "../../../assets/icons/indent.svg";
import outdentIcon from "../../../assets/icons/outdent.svg";
import undoIcon from "../../../assets/icons/undo.svg";
import redoIcon from "../../../assets/icons/redo.svg";

type RichTextEditorProps = {
  value: string; // HTML
  onChange: (html: string) => void;
  placeholder?: string;
  error?: string;
  id?: string;
  "aria-labelledby"?: string;
};

type MenuName = "color" | "case" | null;
type CommandName =
  | "bold"
  | "italic"
  | "underline"
  | "strikeThrough"
  | "insertUnorderedList"
  | "insertOrderedList";

// Giữ vùng chọn trong editor khi bấm nút trên thanh công cụ
const keepSelection = (e: React.MouseEvent) => e.preventDefault();

/** Nút trên thanh công cụ (khai báo ngoài component để không bị tạo lại mỗi lần render) */
const ToolButton: React.FC<{
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}> = ({ label, onClick, active = false, children }) => (
  <button
    type="button"
    className={`${styles.tool} ${active ? styles["tool--active"] : ""}`}
    title={label}
    aria-label={label}
    aria-pressed={active}
    onMouseDown={keepSelection}
    onClick={onClick}
  >
    {children}
  </button>
);

/**
 * Trình soạn thảo văn bản đơn giản (B/I/U/S, màu, cỡ chữ, xóa định dạng, danh sách, thụt lề, hoàn tác).
 * Giá trị là HTML; chưa có component chung nên làm riêng trong feature Notification.
 */
const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = "Say something",
  error,
  id,
  "aria-labelledby": ariaLabelledBy,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null); // tránh reset nội dung (nhảy con trỏ) khi chính editor vừa phát ra giá trị
  const [empty, setEmpty] = useState(!hasHtmlText(value));
  const [menu, setMenu] = useState<MenuName>(null);
  const [selectedColor, setSelectedColor] = useState(editorColors[0]);
  const [activeCommands, setActiveCommands] = useState<Set<CommandName>>(
    new Set(),
  );

  // Đổ giá trị từ ngoài vào editor (lần đầu hoặc khi form được nạp lại)
  useEffect(() => {
    const el = editorRef.current;
    if (!el || value === lastEmitted.current) return;
    el.innerHTML = sanitizeHtml(value);
    setEmpty(!hasHtmlText(value));
  }, [value]);

  // Đóng menu màu / cỡ chữ khi bấm ra ngoài thanh công cụ
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!toolbarRef.current?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const emit = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    lastEmitted.current = html;
    setEmpty(!hasHtmlText(html) && !el.querySelector("li"));
    onChange(html);
  };

  const updateActiveCommands = () => {
    const commands: CommandName[] = [
      "bold",
      "italic",
      "underline",
      "strikeThrough",
      "insertUnorderedList",
      "insertOrderedList",
    ];
    setActiveCommands(
      new Set(
        commands.filter((command) => document.queryCommandState(command)),
      ),
    );
  };

  useEffect(() => {
    const update = () => {
      if (document.activeElement === editorRef.current) {
        updateActiveCommands();
      }
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    updateActiveCommands();
    emit();
  };

  const transformSelection = (transform: (text: string) => string) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed)
      return;
    const range = selection.getRangeAt(0);
    if (!editorRef.current?.contains(range.commonAncestorContainer)) return;

    const walker = document.createTreeWalker(
      editorRef.current,
      NodeFilter.SHOW_TEXT,
    );
    const textNodes: Text[] = [];
    let node = walker.nextNode();
    while (node) {
      if (range.intersectsNode(node)) textNodes.push(node as Text);
      node = walker.nextNode();
    }

    textNodes.forEach((textNode) => {
      const start = textNode === range.startContainer ? range.startOffset : 0;
      const end =
        textNode === range.endContainer
          ? range.endOffset
          : textNode.data.length;
      textNode.data =
        textNode.data.slice(0, start) +
        transform(textNode.data.slice(start, end)) +
        textNode.data.slice(end);
    });
    emit();
  };

  const isLetter = (character: string) =>
    character.toLocaleUpperCase() !== character.toLocaleLowerCase();
  const toTitleCase = (text: string) => {
    const characters = Array.from(text.toLowerCase());
    let capitalize = true;
    return characters
      .map((character) => {
        if (isLetter(character)) {
          const result = capitalize ? character.toUpperCase() : character;
          capitalize = false;
          return result;
        }
        capitalize = /[\s([{]/.test(character);
        return character;
      })
      .join("");
  };
  const toSentenceCase = (text: string) => {
    const characters = Array.from(text.toLowerCase());
    let capitalize = true;
    return characters
      .map((character) => {
        if (isLetter(character)) {
          const result = capitalize ? character.toUpperCase() : character;
          capitalize = false;
          return result;
        }
        if (/[.!?]/.test(character)) capitalize = true;
        return character;
      })
      .join("");
  };

  // Dán: chỉ lấy chữ thường để không kéo theo định dạng lạ
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    emit();
  };

  return (
    <div className={`${styles.editor} ${error ? styles["editor--error"] : ""}`}>
      <div
        className={styles.toolbar}
        ref={toolbarRef}
        role="toolbar"
        aria-label="Định dạng nội dung"
      >
        <ToolButton
          label="In đậm"
          active={activeCommands.has("bold")}
          onClick={() => exec("bold")}
        >
          <img src={boldIcon} alt="" />
        </ToolButton>
        <ToolButton
          label="In nghiêng"
          active={activeCommands.has("italic")}
          onClick={() => exec("italic")}
        >
          <img src={italicIcon} alt="" />
        </ToolButton>
        <ToolButton
          label="Gạch chân"
          active={activeCommands.has("underline")}
          onClick={() => exec("underline")}
        >
          <img src={underlineIcon} alt="" />
        </ToolButton>
        <ToolButton
          label="Gạch ngang"
          active={activeCommands.has("strikeThrough")}
          onClick={() => exec("strikeThrough")}
        >
          <img src={strikethroughIcon} alt="" />
        </ToolButton>

        <span className={styles.divider} aria-hidden="true" />

        {/* Màu chữ */}
        <div className={styles.menuWrap}>
          <button
            type="button"
            className={styles.tool}
            title="Màu chữ"
            aria-label="Màu chữ"
            aria-expanded={menu === "color"}
            onMouseDown={keepSelection}
            onClick={() => setMenu((m) => (m === "color" ? null : "color"))}
          >
            <span
              className={styles.colorA}
              style={{ borderBottomColor: selectedColor }}
            >
              A
            </span>
          </button>
          {menu === "color" && (
            <div className={`${styles.menu} ${styles["menu--colors"]}`}>
              {editorColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={styles.swatch}
                  style={{ background: color }}
                  aria-label={`Màu ${color}`}
                  onMouseDown={keepSelection}
                  onClick={() => {
                    exec("foreColor", color);
                    setSelectedColor(color);
                    setMenu(null);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Kiểu chữ */}
        <div className={styles.menuWrap}>
          <button
            type="button"
            className={styles.tool}
            title="Kiểu chữ"
            aria-label="Kiểu chữ"
            aria-expanded={menu === "case"}
            onMouseDown={keepSelection}
            onClick={() => setMenu((m) => (m === "case" ? null : "case"))}
          >
            <img src={letterCaseIcon} alt="" className={styles.caseIcon} />
          </button>
          {menu === "case" && (
            <div className={styles.menu}>
              {[
                ["Uppercase", (text: string) => text.toUpperCase()],
                ["Lowercase", (text: string) => text.toLowerCase()],
                ["Title Case", toTitleCase],
                ["Sentence case", toSentenceCase],
              ].map(([label, transform]) => (
                <button
                  key={label as string}
                  type="button"
                  className={styles.menuItem}
                  onMouseDown={keepSelection}
                  onClick={() => {
                    transformSelection(transform as (text: string) => string);
                    setMenu(null);
                  }}
                >
                  {label as string}
                </button>
              ))}
            </div>
          )}
        </div>

        <ToolButton label="Xóa định dạng" onClick={() => exec("removeFormat")}>
          <img src={eraseIcon} alt="" />
        </ToolButton>

        <span className={styles.divider} aria-hidden="true" />

        <ToolButton
          label="Danh sách chấm"
          active={activeCommands.has("insertUnorderedList")}
          onClick={() => exec("insertUnorderedList")}
        >
          <img src={ulIcon} alt="" />
        </ToolButton>
        <ToolButton
          label="Danh sách số"
          active={activeCommands.has("insertOrderedList")}
          onClick={() => exec("insertOrderedList")}
        >
          <img src={olIcon} alt="" />
        </ToolButton>
        <ToolButton label="Thụt lề" onClick={() => exec("indent")}>
          <img src={indentIcon} alt="" />
        </ToolButton>
        <ToolButton label="Giảm thụt lề" onClick={() => exec("outdent")}>
          <img src={outdentIcon} alt="" />
        </ToolButton>

        <span className={styles.divider} aria-hidden="true" />

        <ToolButton label="Hoàn tác" onClick={() => exec("undo")}>
          <img src={undoIcon} alt="" />
        </ToolButton>
        <ToolButton label="Làm lại" onClick={() => exec("redo")}>
          <img src={redoIcon} alt="" />
        </ToolButton>
      </div>

      <div className={styles.area}>
        {empty && (
          <span className={styles.placeholder} aria-hidden="true">
            {placeholder}
          </span>
        )}
        <div
          ref={editorRef}
          id={id}
          className={styles.content}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-labelledby={ariaLabelledBy}
          aria-invalid={Boolean(error)}
          onInput={emit}
          onBlur={emit}
          onPaste={handlePaste}
        />
      </div>

      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
};

export default RichTextEditor;
