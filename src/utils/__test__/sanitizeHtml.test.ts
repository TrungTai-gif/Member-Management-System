import { hasHtmlText, sanitizeHtml } from "../sanitizeHtml";

const ALLOWED_TAGS = [
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "strike",
  "del",
  "font",
  "span",
  "div",
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "blockquote",
];

const parse = (html: string): Document =>
  new DOMParser().parseFromString(html, "text/html");

// Kiểm tra HTML đã làm sạch: chỉ còn thẻ cho phép, thuộc tính cho phép, style an toàn.
const expectSafe = (html: string): void => {
  parse(html)
    .body.querySelectorAll("*")
    .forEach((el) => {
      expect(ALLOWED_TAGS).toContain(el.tagName.toLowerCase());
      Array.from(el.attributes).forEach((attr) => {
        expect(["style", "color", "size"]).toContain(attr.name);
      });
      expect(el.getAttribute("style") ?? "").not.toMatch(
        /url\s*\(|expression|javascript|@import|[<>]/i,
      );
    });
};

// Đọc style của thẻ đầu tiên thành dạng { thuộc tính: giá trị }.
const styleOf = (html: string, selector = "*"): Record<string, string> => {
  const el = parse(html).body.querySelector(selector);
  const result: Record<string, string> = {};
  (el?.getAttribute("style") ?? "")
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .forEach((decl) => {
      const [prop, ...rest] = decl.split(":");
      result[prop.trim().toLowerCase()] = rest.join(":").trim();
    });
  return result;
};

// Chữ như người dùng nhìn thấy: các thẻ khối và <br> được tách bằng xuống dòng.
const visibleText = (html: string): string => {
  const blocks = ["DIV", "P", "UL", "OL", "LI", "BLOCKQUOTE"];
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as Element;
    if (el.tagName === "BR") return "\n";
    const inner = Array.from(el.childNodes).map(walk).join("");
    return blocks.includes(el.tagName) ? `\n${inner}\n` : inner;
  };
  return walk(parse(html).body);
};

describe("sanitizeHtml.ts", () => {
  /* ======================================================================
     1. Nội dung hợp lệ được giữ nguyên
     ====================================================================== */
  describe("1. Nội dung hợp lệ được giữ nguyên", () => {
    test.each([
      "b",
      "strong",
      "i",
      "em",
      "u",
      "s",
      "strike",
      "del",
      "span",
      "div",
      "p",
      "blockquote",
    ])("1.1 thẻ <%s> được giữ nguyên", (tag) => {
      expect(sanitizeHtml(`<${tag}>Xin chào</${tag}>`)).toBe(
        `<${tag}>Xin chào</${tag}>`,
      );
    });

    test("1.2 danh sách không thứ tự và có thứ tự", () => {
      const html = "<ul><li>Một</li><li>Hai</li></ul><ol><li>A</li></ol>";
      expect(sanitizeHtml(html)).toBe(html);
    });

    test("1.3 thẻ <br> được giữ nguyên", () => {
      expect(sanitizeHtml("<p>a<br>b</p>")).toBe("<p>a<br>b</p>");
    });

    test("1.4 các thẻ lồng nhau", () => {
      const html = "<div><b>Đậm <i>và nghiêng</i></b> <u>gạch chân</u></div>";
      expect(sanitizeHtml(html)).toBe(html);
    });

    test("1.5 tên thẻ viết hoa được chuẩn thành chữ thường", () => {
      expect(sanitizeHtml("<B>x</B><DIV>y</DIV>")).toBe("<b>x</b><div>y</div>");
    });

    test("1.6 thẻ chưa đóng được tự đóng", () => {
      expect(sanitizeHtml("<b>đậm")).toBe("<b>đậm</b>");
    });

    test("1.7 nội dung do trình soạn thảo tạo ra (font + style + danh sách) không bị mất", () => {
      const html =
        '<div style="text-align: center">' +
        '<font color="#ff0000" size="5">Tiêu đề</font></div>' +
        "<ul><li>Mục 1</li></ul>";
      const out = sanitizeHtml(html);
      expect(parse(out).querySelector("font")?.getAttribute("color")).toBe(
        "#ff0000",
      );
      expect(parse(out).querySelector("font")?.getAttribute("size")).toBe("5");
      expect(styleOf(out, "div")["text-align"]).toBe("center");
      expect(out).toContain("<li>Mục 1</li>");
    });

    test("1.8 chữ tiếng Việt và emoji không bị đổi", () => {
      expect(sanitizeHtml("<p>Nguyễn Thị Hương 😀 Đà Nẵng</p>")).toBe(
        "<p>Nguyễn Thị Hương 😀 Đà Nẵng</p>",
      );
    });

    test("1.9 làm sạch hai lần cho kết quả giống làm sạch một lần", () => {
      const out = sanitizeHtml(
        '<div style="color:red"><b>a</b><script>x</script><a href="#">l</a></div>',
      );
      expect(sanitizeHtml(out)).toBe(out);
    });
  });

  /* ======================================================================
     2. Thẻ nguy hiểm bị bỏ cùng nội dung
     ====================================================================== */
  describe("2. Thẻ nguy hiểm bị bỏ cùng nội dung bên trong", () => {
    test.each([
      "<script>alert(1)</script>",
      "<SCRIPT>alert(1)</SCRIPT>",
      "<ScRiPt>alert(1)</ScRiPt>",
      '<script src="https://x.com/a.js"></script>',
      "<style>body{display:none}</style>",
      '<iframe src="javascript:alert(1)"></iframe>',
      '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
      '<object data="javascript:alert(1)"></object>',
      '<embed src="javascript:alert(1)">',
      '<link rel="stylesheet" href="https://x.com/a.css">',
      '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
      '<svg onload="alert(1)"><script>alert(1)</script></svg>',
      "<math><mtext>x</mtext></math>",
      "<template><img src=x onerror=alert(1)></template>",
    ])("2.1 '%s' bị bỏ hoàn toàn", (payload) => {
      expect(sanitizeHtml(payload)).toBe("");
    });

    test("2.2 thẻ nguy hiểm nằm giữa chữ chỉ làm mất phần nguy hiểm", () => {
      expect(sanitizeHtml("<p>trước<script>alert(1)</script>sau</p>")).toBe(
        "<p>trướcsau</p>",
      );
    });

    test("2.3 thẻ nguy hiểm lồng trong thẻ cho phép", () => {
      expect(
        sanitizeHtml(
          "<div><b><style>x{}</style>đậm</b><iframe></iframe></div>",
        ),
      ).toBe("<div><b>đậm</b></div>");
    });

    test("2.4 nội dung bên trong thẻ bị bỏ không rò rỉ ra ngoài dưới dạng chữ", () => {
      expect(sanitizeHtml("<script>alert('lộ')</script>")).not.toContain("lộ");
      expect(sanitizeHtml("<style>.lộ{}</style>")).not.toContain("lộ");
    });

    test.each([
      "<iframe>nội dung lộ</iframe>",
      "<svg><text>nội dung lộ</text></svg>",
      "<math><mtext>nội dung lộ</mtext></math>",
      "<object>nội dung lộ</object>",
      "<style>nội dung lộ</style>",
      "<script>nội dung lộ</script>",
    ])("2.5 chữ nằm trong thẻ bị bỏ ('%s') không rò rỉ ra kết quả", (html) => {
      expect(sanitizeHtml(html)).toBe("");
    });
  });

  /* ======================================================================
     3. Thẻ lạ: gỡ thẻ, giữ chữ
     ====================================================================== */
  describe("3. Thẻ không cho phép: gỡ thẻ, giữ chữ", () => {
    test("3.1 thẻ <a> chỉ còn chữ, mất đường dẫn", () => {
      expect(sanitizeHtml('<a href="https://x.com">Bấm vào đây</a>')).toBe(
        "Bấm vào đây",
      );
    });

    test("3.2 liên kết javascript: không còn sống sót", () => {
      const out = sanitizeHtml('<a href="javascript:alert(1)">bấm</a>');
      expect(out).toBe("bấm");
    });

    test("3.3 thẻ <img> bị bỏ hoàn toàn", () => {
      expect(sanitizeHtml('<img src="x" onerror="alert(1)">')).toBe("");
      expect(sanitizeHtml('<p>a<img src="x">b</p>')).toBe("<p>ab</p>");
    });

    test.each(["form", "button", "label", "small", "mark"])(
      "3.4 thẻ <%s> bị gỡ, chữ bên trong được giữ",
      (tag) => {
        expect(sanitizeHtml(`<${tag}>nội dung</${tag}>`)).toBe("nội dung");
      },
    );

    test("3.5 thẻ <input>, <textarea> không tạo ra phần tử điều khiển", () => {
      const out = sanitizeHtml(
        '<input onfocus="alert(1)" autofocus><textarea>abc</textarea>',
      );
      expectSafe(out);
      expect(out).not.toContain("<input");
      expect(out).not.toContain("<textarea");
    });

    test("3.6 nội dung <textarea> chứa thẻ được thoát ký tự, không thành thẻ thật", () => {
      const out = sanitizeHtml(
        "<textarea><img src=x onerror=alert(1)></textarea>",
      );
      expectSafe(out);
      expect(parse(out).querySelector("img")).toBeNull();
    });

    test("3.7 thẻ <noscript> chứa mã độc không sinh ra thẻ nguy hiểm", () => {
      expectSafe(
        sanitizeHtml(
          '<noscript><p title="</noscript><img src=x onerror=alert(1)>"></noscript>',
        ),
      );
    });

    test("3.8 thẻ <body onload>, <html>, <head> không làm lọt thuộc tính", () => {
      const out = sanitizeHtml(
        '<html onload="alert(1)"><head><script>x</script></head><body onload="alert(1)"><b>a</b></body></html>',
      );
      expect(out).toBe("<b>a</b>");
    });
  });

  /* ======================================================================
     4. Thuộc tính
     ====================================================================== */
  describe("4. Thuộc tính", () => {
    test.each([
      '<p onclick="alert(1)">a</p>',
      '<div onmouseover="alert(1)">a</div>',
      '<b onfocus="alert(1)" autofocus tabindex="0">a</b>',
      '<span ONCLICK="alert(1)">a</span>',
      '<p class="x" id="y" data-a="1" title="t" contenteditable="true">a</p>',
      '<p href="javascript:alert(1)" src="x" action="y">a</p>',
    ])(
      "4.1 mọi thuộc tính không nằm trong danh sách cho phép bị bỏ: %s",
      (html) => {
        expect(sanitizeHtml(html)).toMatch(
          /^<(p|div|b|span)>a<\/(p|div|b|span)>$/,
        );
      },
    );

    test("4.2 thẻ font giữ color dạng hex và size 1 đến 7", () => {
      const out = sanitizeHtml('<font color="#FF0000" size="7">x</font>');
      expect(out).toBe('<font color="#FF0000" size="7">x</font>');
    });

    test.each(["#fff", "#ffffff", "#ff000080"])(
      "4.3 color hex '%s' được giữ",
      (color) => {
        expect(sanitizeHtml(`<font color="${color}">x</font>`)).toBe(
          `<font color="${color}">x</font>`,
        );
      },
    );

    test.each([
      // eslint-disable-next-line no-script-url
      "javascript:alert(1)",
      "expression(alert(1))",
      "url(x)",
      "#zzz",
      "#ff",
      "#ff0000;x",
      "red;background:url(x)",
    ])("4.4 color không hợp lệ '%s' bị bỏ", (color) => {
      const out = sanitizeHtml(`<font color="${color}">x</font>`);
      expect(out).toBe("<font>x</font>");
    });

    test.each(["0", "8", "10", "abc", "5px", "+1", "-1", ""])(
      "4.5 size không hợp lệ '%s' bị bỏ",
      (size) => {
        expect(sanitizeHtml(`<font size="${size}">x</font>`)).toBe(
          "<font>x</font>",
        );
      },
    );

    test("4.6 thuộc tính color/size chỉ được giữ trên thẻ font", () => {
      expect(sanitizeHtml('<span color="#fff" size="3">x</span>')).toBe(
        "<span>x</span>",
      );
    });

    test("4.7 thuộc tính font không cho phép (face) bị bỏ", () => {
      expect(sanitizeHtml('<font face="Arial" color="#fff">x</font>')).toBe(
        '<font color="#fff">x</font>',
      );
    });
  });

  /* ======================================================================
     5. Style
     ====================================================================== */
  describe("5. Thuộc tính style", () => {
    test("5.1 giữ các thuộc tính style an toàn", () => {
      const out = sanitizeHtml(
        '<span style="color:#ff0000; font-size:12px; font-weight:bold; font-style:italic; text-decoration:underline; text-align:center; margin-left:40px">x</span>',
      );
      expect(styleOf(out)).toEqual({
        color: "#ff0000",
        "font-size": "12px",
        "font-weight": "bold",
        "font-style": "italic",
        "text-decoration": "underline",
        "text-align": "center",
        "margin-left": "40px",
      });
    });

    test.each(["rgb(255, 0, 0)", "rgba(255,0,0,0.5)", "red", "#f00"])(
      "5.2 giá trị màu '%s' được giữ",
      (color) => {
        expect(
          styleOf(sanitizeHtml(`<span style="color:${color}">x</span>`)),
        ).toEqual({
          color,
        });
      },
    );

    test.each([
      "position:fixed",
      "background:url(javascript:alert(1))",
      "background-image:url(x)",
      "behavior:url(x)",
      "-moz-binding:url(x)",
      "display:none",
      "z-index:9999",
      "width:100vw",
      "opacity:0",
      "content:'x'",
    ])("5.3 thuộc tính style không cho phép '%s' bị bỏ", (decl) => {
      const out = sanitizeHtml(`<span style="${decl}">x</span>`);
      expect(out).toBe("<span>x</span>");
    });

    test.each([
      "color:url(javascript:alert(1))",
      "color:URL(x)",
      "color:url (x)",
      "color:expression(alert(1))",
      "color:EXPRESSION(alert(1))",
      "color:javascript:alert(1)",
      "color:red;background:url(x)",
      "font-size:expression(alert(1))",
      "color:@import",
      "color:red !important",
      "color:red\\9",
      "color:\\75 rl(x)",
      "color:/*x*/red",
      'color:"red"',
      "color:red;}</style><script>alert(1)</script>",
    ])("5.4 giá trị nguy hiểm '%s' không lọt vào kết quả", (decl) => {
      const out = sanitizeHtml(`<span style="${decl}">x</span>`);
      expectSafe(out);
      const style = styleOf(out);
      Object.values(style).forEach((v) => {
        expect(v).not.toMatch(/url|expression|javascript|import|\\|\/\*|!|"/i);
      });
    });

    test("5.5 chỉ bỏ khai báo xấu, vẫn giữ khai báo tốt cùng thẻ", () => {
      const out = sanitizeHtml(
        '<span style="color:red;position:fixed;font-size:14px;background:url(x)">x</span>',
      );
      expect(styleOf(out)).toEqual({ color: "red", "font-size": "14px" });
    });

    test("5.6 tên thuộc tính viết hoa vẫn được nhận", () => {
      const out = sanitizeHtml(
        '<span style="COLOR: red; Font-Size: 12px">x</span>',
      );
      expect(Object.keys(styleOf(out)).map((k) => k.toLowerCase())).toEqual([
        "color",
        "font-size",
      ]);
    });

    test("5.7 style rỗng hoặc chỉ có khai báo bị bỏ thì không để lại thuộc tính style", () => {
      expect(sanitizeHtml('<span style="">x</span>')).toBe("<span>x</span>");
      expect(sanitizeHtml('<span style=";;;">x</span>')).toBe("<span>x</span>");
      expect(sanitizeHtml('<span style="position:fixed">x</span>')).toBe(
        "<span>x</span>",
      );
    });

    test("5.8 khai báo thiếu dấu hai chấm hoặc thiếu giá trị không văng lỗi", () => {
      expect(() =>
        sanitizeHtml('<span style="color; :red; font-size:">x</span>'),
      ).not.toThrow();
      expect(
        sanitizeHtml('<span style="color; :red; font-size:">x</span>'),
      ).toBe("<span>x</span>");
    });

    test("5.9 style áp dụng cả trên thẻ khối", () => {
      const out = sanitizeHtml('<div style="text-align:right">x</div>');
      expect(styleOf(out, "div")).toEqual({ "text-align": "right" });
    });
  });

  /* ======================================================================
     6. Bộ mã XSS thường gặp
     ====================================================================== */
  describe("6. Bộ mã XSS thường gặp", () => {
    const payloads = [
      "<script>alert(1)</script>",
      "<scr<script>ipt>alert(1)</scr</script>ipt>",
      "<img src=x onerror=alert(1)>",
      '<img src="x" onerror="alert(1)"//>',
      "<svg/onload=alert(1)>",
      "<svg><script>alert(1)</script></svg>",
      '<svg><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>',
      "<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>",
      '<a href="javascript:alert(1)">x</a>',
      '<a href="  javascript:alert(1)">x</a>',
      '<a href="java&#x09;script:alert(1)">x</a>',
      '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>',
      '<iframe src="javascript:alert(1)"></iframe>',
      "<body onload=alert(1)>",
      "<input onfocus=alert(1) autofocus>",
      "<select onfocus=alert(1) autofocus><option>x</option></select>",
      "<textarea onfocus=alert(1) autofocus></textarea>",
      '<video><source onerror="alert(1)"></video>',
      "<audio src=x onerror=alert(1)>",
      "<details open ontoggle=alert(1)>x</details>",
      "<marquee onstart=alert(1)>x</marquee>",
      '<p style="background:url(javascript:alert(1))">x</p>',
      '<p style="width:expression(alert(1))">x</p>',
      '<div style="color:red;x:expression(alert(1))">x</div>',
      '<form action="javascript:alert(1)"><button>x</button></form>',
      '<button formaction="javascript:alert(1)">x</button>',
      '<object data="javascript:alert(1)">',
      '<embed src="javascript:alert(1)">',
      '<base href="javascript:alert(1)//">',
      '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
      "<b><noscript></b><img src=x onerror=alert(1)></noscript>",
      "<xmp><img src=x onerror=alert(1)></xmp>",
      "<plaintext><img src=x onerror=alert(1)>",
      "<title><img src=x onerror=alert(1)></title>",
      '<!--<img src="--><img src=x onerror=alert(1)//">',
      "<![CDATA[<img src=x onerror=alert(1)>]]>",
      '<font color="red" onclick="alert(1)">x</font>',
      '<font color="#fff" size="7" face="x" style="position:fixed">x</font>',
      '<style>@import "javascript:alert(1)"</style>',
      '<link rel=stylesheet href="javascript:alert(1)">',
      '<meta http-equiv="refresh" content="0;javascript:alert(1)">',
      "<p>\u0000<img src=x onerror=alert(1)></p>",
      "<IMG SRC=JaVaScRiPt:alert(1)>",
      "<div><div><div><img src=x onerror=alert(1)></div></div></div>",
      "<table><tr><td><img src=x onerror=alert(1)></td></tr></table>",
      '<ul><li><a href="javascript:alert(1)">x</a></li></ul>',
    ];

    test.each(payloads)("6.1 kết quả an toàn với '%s'", (payload) => {
      expectSafe(sanitizeHtml(payload));
    });

    test.each(payloads)(
      "6.2 kết quả ổn định khi đưa vào trình duyệt lần nữa (chống mutation XSS) với '%s'",
      (payload) => {
        const out = sanitizeHtml(payload);
        const reparsed = parse(out).body.innerHTML;
        expect(reparsed).toBe(out);
        expect(sanitizeHtml(out)).toBe(out);
      },
    );

    test("6.3 kết quả không chứa đoạn mã chạy được khi gán vào innerHTML", () => {
      const host = document.createElement("div");
      let fired = false;
      (window as unknown as { __xss: () => void }).__xss = () => {
        fired = true;
      };
      payloads.forEach((p) => {
        host.innerHTML = sanitizeHtml(p).replace(/alert\(1\)/g, "__xss()");
      });
      expect(fired).toBe(false);
      expect(host.querySelector("script,img,iframe,svg,a,input")).toBeNull();
    });
  });

  /* ======================================================================
     7. Văn bản và ký tự đặc biệt
     ====================================================================== */
  describe("7. Văn bản và ký tự đặc biệt", () => {
    test("7.1 chữ có ký tự < > & được thoát đúng, không biến thành thẻ", () => {
      expect(sanitizeHtml("1 &lt; 2 &amp; 3 &gt; 0")).toBe(
        "1 &lt; 2 &amp; 3 &gt; 0",
      );
    });

    test("7.2 chữ trông như thẻ nhưng đã thoát vẫn là chữ", () => {
      const out = sanitizeHtml("&lt;script&gt;alert(1)&lt;/script&gt;");
      expect(out).toBe("&lt;script&gt;alert(1)&lt;/script&gt;");
      expect(parse(out).querySelector("script")).toBeNull();
    });

    test("7.3 khoảng trắng không ngắt (&nbsp;) được giữ", () => {
      expect(sanitizeHtml("<p>a&nbsp;b</p>")).toBe("<p>a&nbsp;b</p>");
    });

    test("7.4 chú thích HTML bị bỏ, kể cả chú thích chứa mã", () => {
      expect(sanitizeHtml("a<!-- <script>alert(1)</script> -->b")).toBe("ab");
    });

    test("7.5 dấu ngoặc kép và nháy đơn trong chữ không làm hỏng kết quả", () => {
      expect(sanitizeHtml(`<p>Anh "Tí" và O'Neil</p>`)).toBe(
        `<p>Anh "Tí" và O'Neil</p>`,
      );
    });

    test("7.6 xuống dòng và tab trong chữ được giữ", () => {
      expect(sanitizeHtml("<p>a\nb\tc</p>")).toBe("<p>a\nb\tc</p>");
    });

    test("7.7 văn bản thuần không có thẻ", () => {
      expect(sanitizeHtml("Xin chào")).toBe("Xin chào");
    });
  });

  /* ======================================================================
     8. Tách chữ khi gỡ thẻ khối
     ====================================================================== */
  describe("8. Chữ từ các khối khác nhau không bị dính vào nhau khi gỡ thẻ", () => {
    test("8.1 hai tiêu đề liên tiếp không bị dính chữ", () => {
      const text = visibleText(
        sanitizeHtml("<h1>Thông báo</h1><h2>Nội dung</h2>"),
      );
      expect(text).toMatch(/Thông báo\s+Nội dung/);
    });

    test.each([
      "h1",
      "h2",
      "h3",
      "section",
      "article",
      "pre",
      "header",
      "footer",
    ])("8.2 hai thẻ <%s> liên tiếp không bị dính chữ", (tag) => {
      const text = visibleText(
        sanitizeHtml(`<${tag}>AAA</${tag}><${tag}>BBB</${tag}>`),
      );
      expect(text).toMatch(/AAA\s+BBB/);
    });

    test("8.3 các ô của bảng dán từ Word/Excel không bị dính chữ", () => {
      const text = visibleText(
        sanitizeHtml(
          "<table><tr><td>Họ tên</td><td>Số điện thoại</td></tr><tr><td>An</td><td>0903</td></tr></table>",
        ),
      );
      expect(text).toMatch(/Họ tên\s+Số điện thoại/);
      expect(text).toMatch(/Số điện thoại\s+An/);
      expect(text).toMatch(/An\s+0903/);
    });

    test("8.4 thẻ khối bị gỡ nằm cạnh chữ thường vẫn xuống dòng", () => {
      const text = visibleText(
        sanitizeHtml("Dòng đầu<h1>Tiêu đề</h1>Dòng cuối"),
      );
      expect(text).toMatch(/Dòng đầu\s+Tiêu đề\s+Dòng cuối/);
    });
  });

  /* ======================================================================
     9. Giá trị bất thường
     ====================================================================== */
  describe("9. Giá trị đầu vào bất thường", () => {
    test.each(["", null, undefined])(
      "9.1 giá trị rỗng (%p) trả về chuỗi rỗng",
      (value) => {
        expect(sanitizeHtml(value as unknown as string)).toBe("");
      },
    );

    test("9.2 chuỗi chỉ có khoảng trắng không văng lỗi", () => {
      expect(() => sanitizeHtml("   \n\t ")).not.toThrow();
    });

    test("9.3 lồng thẻ sâu 300 cấp không văng lỗi", () => {
      const html = "<div>".repeat(300) + "x" + "</div>".repeat(300);
      expect(() => sanitizeHtml(html)).not.toThrow();
      expect(sanitizeHtml(html)).toContain("x");
    });

    test("9.4 nội dung dài 200.000 ký tự xử lý trong thời gian hợp lý", () => {
      const html = "<p>" + "Xin chào ".repeat(20000) + "</p>";
      const start = Date.now();
      const out = sanitizeHtml(html);
      expect(Date.now() - start).toBeLessThan(3000);
      expect(out.length).toBeGreaterThan(150000);
    });

    test("9.5 thẻ bị cắt dở không văng lỗi và không để lại thẻ sống", () => {
      [
        "<scr",
        "<img src=x onerror=",
        "<p style='color:red",
        "<<<>>>",
        "<",
      ].forEach((html) => {
        expect(() => sanitizeHtml(html)).not.toThrow();
        expectSafe(sanitizeHtml(html));
      });
    });

    test("9.6 không làm thay đổi tài liệu hiện tại của trang", () => {
      const before = document.body.innerHTML;
      sanitizeHtml('<img src="x" onerror="alert(1)"><script>alert(1)</script>');
      expect(document.body.innerHTML).toBe(before);
    });
  });
});

describe("sanitizeHtml.ts - hasHtmlText", () => {
  test.each(["", null, undefined])(
    "10.1 giá trị rỗng (%p) là không có chữ",
    (v) => {
      expect(hasHtmlText(v as unknown as string)).toBe(false);
    },
  );

  test.each([
    "<p></p>",
    "<p><br></p>",
    "<div><br><br></div>",
    "<p>   </p>",
    "<p>\t\n</p>",
    "<p>&nbsp;</p>",
    "<p>&nbsp;&nbsp; &nbsp;</p>",
    "<ul><li></li></ul>",
    "<b></b><i></i>",
  ])("10.2 '%s' không có chữ", (html) => {
    expect(hasHtmlText(html)).toBe(false);
  });

  test.each([
    "Xin chào",
    "<p>a</p>",
    "<div><b>đậm</b></div>",
    "<p>&nbsp;a&nbsp;</p>",
    "<p>0</p>",
    "<ul><li>Mục</li></ul>",
    "<p>😀</p>",
  ])("10.3 '%s' có chữ", (html) => {
    expect(hasHtmlText(html)).toBe(true);
  });

  test("10.4 nội dung chỉ có hình ảnh không tính là có chữ", () => {
    expect(hasHtmlText('<p><img src="x"></p>')).toBe(false);
  });

  test.each([
    "<p>​</p>",
    "<p>​‌‍</p>",
    "<p>⁠</p>",
    "<p>﻿</p>",
    "<p>​ &nbsp; ​</p>",
  ])("10.5 chỉ có ký tự vô hình '%j' không tính là có chữ", (html) => {
    expect(hasHtmlText(html)).toBe(false);
  });

  test.each([
    "<script>alert(1)</script>",
    "<style>p{color:red}</style>",
    "<p><script>alert(1)</script></p>",
    "<iframe>nội dung</iframe>",
  ])("10.6 nội dung bị làm sạch bỏ hết ('%s') không tính là có chữ", (html) => {
    expect(hasHtmlText(html)).toBe(false);
  });

  test("10.7 kết quả khớp với việc sanitizeHtml còn lại chữ hay không", () => {
    [
      "<script>alert(1)</script>",
      "<p>a</p>",
      "<p><br></p>",
      "<style>x</style>b",
    ].forEach((html) => {
      expect(hasHtmlText(html)).toBe(hasHtmlText(sanitizeHtml(html)));
    });
  });

  test("10.8 không làm thay đổi tài liệu hiện tại của trang", () => {
    const before = document.body.innerHTML;
    hasHtmlText('<img src="x" onerror="alert(1)"><script>alert(1)</script>');
    expect(document.body.innerHTML).toBe(before);
  });
});
