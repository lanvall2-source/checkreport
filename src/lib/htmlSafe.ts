/**
 * HTML 및 이미지 URL 안전 이스케이프 유틸리티 (인쇄창·PDF 오프스크린 렌더링 XSS 방지)
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif)(?:;charset=[^;,]+)?;base64,[A-Za-z0-9+/=]+$/i;
const DISALLOWED_URL_CHARS_RE = /[\s"'<>\\]/;

/**
 * img src 속성에 안전하게 삽입할 수 있는 URL만 허용하고 HTML 이스케이프하여 반환합니다.
 * 허용 대상: https://, http://, base64 data:image/(png|jpeg|jpg|webp|gif), 단일 슬래시 상대 경로(/path)
 */
export function sanitizeImageUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || DISALLOWED_URL_CHARS_RE.test(trimmed)) return "";

  if (trimmed.startsWith("/")) {
    // 프로토콜 상대 URL(//evil.com) 차단
    if (trimmed.startsWith("//")) return "";
    return escapeHtml(trimmed);
  }

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return escapeHtml(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return escapeHtml(parsed.toString());
    }
    return "";
  } catch {
    return "";
  }
}
