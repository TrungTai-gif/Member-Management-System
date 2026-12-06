/**
 * Breakpoint dùng chung cho 3 nhóm màn hình (Mobile / Tablet / Desktop).
 * Dùng đuôi .98px ở cận trên để khớp liền mạch với min-width (768px / 1200px / 1600px)
 * khi trình duyệt zoom hoặc thiết bị có DPR lẻ, tránh khoảng trống 1px giữa 2 màn hình.
 *
 * Lưu ý CSS chuẩn & CRA 5 chưa hỗ trợ var() trong @media, nên các file CSS dùng
 * trực tiếp cùng giá trị .98px này và đồng bộ với variables.css.
 */
export const BREAKPOINTS = {
  mobileMax: 767.98,
  tabletMin: 768,
  tabletMax: 1199.98,
  desktopMin: 1200,
  desktopStdMax: 1599.98,
  desktopLargeMin: 1600,
} as const;

export const MEDIA_QUERIES = {
  mobile: `(max-width: ${BREAKPOINTS.mobileMax}px)`,
  tabletOnly: `(min-width: ${BREAKPOINTS.tabletMin}px) and (max-width: ${BREAKPOINTS.tabletMax}px)`,
  tabletAndMobile: `(max-width: ${BREAKPOINTS.tabletMax}px)`,
  desktop: `(min-width: ${BREAKPOINTS.desktopMin}px)`,
  desktopStdMax: `(max-width: ${BREAKPOINTS.desktopStdMax}px)`,
  desktopLarge: `(min-width: ${BREAKPOINTS.desktopLargeMin}px)`,
} as const;

