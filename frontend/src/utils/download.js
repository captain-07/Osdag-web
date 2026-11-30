/**
 * Saving a response body as a file in the browser.
 */

/**
 * Parse RFC5987 filename* or quoted filename from Content-Disposition.
 * @param {string | null} header
 * @returns {string | null}
 */
export function parseContentDispositionFilename(header) {
  if (!header || typeof header !== "string") return null;
  const star = /filename\*\s*=\s*[^']*''([^;]+)|filename\*\s*=\s*UTF-8''([^;]+)/i.exec(
    header
  );
  if (star) {
    const raw = (star[1] || star[2] || "").trim();
    try {
      return decodeURIComponent(raw.replace(/"/g, ""));
    } catch {
      return raw.replace(/"/g, "");
    }
  }
  const m = /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;\s]+)/i.exec(header);
  if (m) return (m[1] || m[2] || "").trim();
  return null;
}

export function triggerBrowserDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
