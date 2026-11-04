/**
 * Làm sạch HTML của trình soạn thảo trước khi hiển thị lại (chống chèn script / sự kiện / link độc hại).
 * Chỉ giữ các thẻ định dạng cơ bản, các thẻ lạ bị gỡ (giữ lại chữ bên trong), thẻ nguy hiểm bị bỏ hẳn.
 */

const ALLOWED_TAGS = new Set([
  "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "DEL", "FONT", "SPAN", "DIV", "P",
  "BR", "UL", "OL", "LI", "BLOCKQUOTE",
]);

// Thẻ bị loại bỏ cùng toàn bộ nội dung bên trong
const DROP_TAGS = new Set([
  "SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "LINK", "META", "SVG", "MATH", "TEMPLATE",
]);

const ALLOWED_STYLE_PROPS = new Set([
  "color", "font-size", "margin-left", "text-align", "text-decoration", "font-weight", "font-style",
]);

const SAFE_STYLE_VALUE = /^[#\w\s.,()%-]+$/;
const UNSAFE_STYLE_VALUE = /url\s*\(|expression|javascript|@import/i;

/** Giữ lại các khai báo style an toàn */
const cleanStyle = (style: string): string =>
  style
    .split(";")
    .map((decl) => decl.trim())
    .filter((decl) => {
      const [prop, ...rest] = decl.split(":");
      const value = rest.join(":").trim();
      return (
        ALLOWED_STYLE_PROPS.has(prop.trim().toLowerCase()) &&
        SAFE_STYLE_VALUE.test(value) &&
        !UNSAFE_STYLE_VALUE.test(value)
      );
    })
    .join("; ");

const cleanNode = (node: Node, doc: Document): Node | null => {
  if (node.nodeType === Node.TEXT_NODE) return doc.createTextNode(node.textContent ?? "");
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const el = node as Element;
  const tag = el.tagName.toUpperCase();
  if (DROP_TAGS.has(tag)) return null;

  const fragment = doc.createDocumentFragment();
  el.childNodes.forEach((child) => {
    const cleaned = cleanNode(child, doc);
    if (cleaned) fragment.appendChild(cleaned);
  });

  // Thẻ không cho phép: gỡ thẻ, giữ nội dung
  if (!ALLOWED_TAGS.has(tag)) return fragment;

  const clean = doc.createElement(tag.toLowerCase());
  if (tag === "FONT") {
    const color = el.getAttribute("color");
    const size = el.getAttribute("size");
    if (color && /^#[0-9a-f]{3,8}$/i.test(color)) clean.setAttribute("color", color);
    if (size && /^[1-7]$/.test(size)) clean.setAttribute("size", size);
  }
  const style = el.getAttribute("style");
  if (style) {
    const safe = cleanStyle(style);
    if (safe) clean.setAttribute("style", safe);
  }
  clean.appendChild(fragment);
  return clean;
};

export const sanitizeHtml = (html: string): string => {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out = doc.createElement("div");
  doc.body.childNodes.forEach((child) => {
    const cleaned = cleanNode(child, doc);
    if (cleaned) out.appendChild(cleaned);
  });
  return out.innerHTML;
};

/** Nội dung HTML có chữ hay không (dùng để kiểm tra bắt buộc nhập) */
export const hasHtmlText = (html: string): boolean => {
  if (!html) return false;
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent ?? "").replace(/ /g, " ").trim() !== "";
};
