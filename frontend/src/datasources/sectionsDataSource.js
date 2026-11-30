import { apiClient } from "../utils/apiClient";
import { SECTIONS } from "./endpoints";
import { parseContentDispositionFilename, triggerBrowserDownload } from "../utils/download";

async function fetchBlobWithFilename(url) {
  const res = await apiClient(url, { method: "GET" });
  const blob = await res.blob();
  const fromHeader = parseContentDispositionFilename(
    res.headers.get("Content-Disposition")
  );
  return { blob, filename: fromHeader };
}

/**
 * @param {string} table - Columns | Beams | Angles | Channels
 */
export async function downloadSectionTemplate(table) {
  const url = `${SECTIONS.template}?${new URLSearchParams({ table }).toString()}`;
  const { blob, filename } = await fetchBlobWithFilename(url);
  triggerBrowserDownload(blob, filename || `${table}_SectionTemplate.xlsx`);
  return { success: true };
}

/**
 * Download full global catalog data for `table`.
 * @param {string} table - Columns | Beams | Angles | Channels
 */
export async function downloadSectionCatalog(table) {
  const url = `${SECTIONS.catalogExport}?${new URLSearchParams({ table }).toString()}`;
  const { blob, filename } = await fetchBlobWithFilename(url);
  triggerBrowserDownload(blob, filename || `${table}_Catalog.xlsx`);
  return { success: true };
}

/**
 * @param {string} table
 * @param {File} file
 * @returns {Promise<{ success: true, data: object } | { success: false, error: string }>}
 */
export async function importSectionXlsx(table, file) {
  const formData = new FormData();
  formData.append("table", table);
  formData.append("file", file);
  const res = await apiClient(SECTIONS.import, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  return { success: true, data };
}

/**
 * @param {string} table
 * @param {Record<string, unknown>} payload - one row (matches API / serializer fields)
 */
export async function addCustomSection(table, payload) {
  const url = `${SECTIONS.customCreate}?${new URLSearchParams({ table }).toString()}`;
  const res = await apiClient(url, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { success: true, status: res.status, data };
}

/**
 * Delete all custom sections for current user (all tables).
 * @returns {Promise<{success: true, data: {success: boolean, deleted: object, total_deleted: number}}>}
 */
export async function deleteAllCustomSections() {
  const res = await apiClient(SECTIONS.customDeleteAll, { method: "DELETE" });
  const data = await res.json();
  return { success: true, status: res.status, data };
}
