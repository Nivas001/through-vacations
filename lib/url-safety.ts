const SAFE_HTTP_PROTOCOLS = new Set(["http:", "https:"]);
const SAFE_MEDIA_PATH_RE = /^\/media\/[A-Za-z0-9._/-]+$/;
const UPLOADED_PHOTO_RE = /^\/api\/media\/m_[a-f0-9]{32}$/;
const SAFE_RASTER_DATA_RE = /^data:image\/(webp|jpeg|png|avif);base64,[A-Za-z0-9+/=]+$/i;

/** Allows only http(s) URLs (or safe same-origin relative paths when `allowRelative` is true). */
export function isSafeHttpUrl(raw: string | null | undefined, allowRelative = false): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f-\u009f]/.test(trimmed)) return false;
  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_HTTP_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/** Allows only internal `/media/...` paths (no `..` segments), photos uploaded by the team, or compressed raster image base64 data URLs. */
export function isSafeTestimonialPhoto(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (UPLOADED_PHOTO_RE.test(trimmed)) return true;
  if (SAFE_MEDIA_PATH_RE.test(trimmed)) {
    return !trimmed.split("/").some((seg) => seg === "." || seg === "..");
  }
  return SAFE_RASTER_DATA_RE.test(trimmed);
}
