import { apiClient, subscribeToTask } from "../utils/apiClient";
import { MODULES, CAD, MATERIALS, DESIGN_PREFERENCES, REPORTS } from "./endpoints";
import { getModuleSlug } from "../modules/registry";
import { getErrorMessage } from "../utils/apiError";
import { fromSyncResponse, toSyncRequest } from "../modules/shared/utils/prefSyncKeys";

// Status the design task sends once the design is calculated, before its 3D model is built.
const DESIGN_READY_STATUS = "DESIGN_READY";

/**
 * Fetch module options / lists for a given module key.
 */
export async function fetchModuleOptions(moduleKey, { connectivity } = {}) {
  if (!moduleKey) return { success: false, error: "Module name is required" };

  const slug = getModuleSlug(moduleKey);
  let url = MODULES.options(slug);

  const params = new URLSearchParams();
  if (connectivity) params.append("connectivity", connectivity);
  const qs = params.toString();
  if (qs) url += `?${qs}`;

  const res = await apiClient(url, { method: "GET" });
  const data = await res.json();
  return { success: true, data };
}

/**
 * Fetch the module's output dock as the desktop app builds it when the module opens:
 * the sections and fields, with empty values and no popups.
 */
export async function fetchOutputLayout(moduleKey) {
  if (!moduleKey) return { success: false, error: "Module name is required" };

  const res = await apiClient(MODULES.outputLayout(getModuleSlug(moduleKey)), { method: "GET" });
  if (!res.ok) return { success: false, error: `Output layout request failed (${res.status})` };
  return { success: true, data: await res.json() };
}

/**
 * Create design calculation for a module. The result also carries the 3D model
 * (`files`, `hover_dict`, `warnings`, or `cad_error` when it could not be built).
 *
 * `onDesignReady(body)` is called with the calculated design (same shape as `body`, no 3D
 * model yet) as soon as it is ready, if the client is connected in time. The returned
 * `body` always has everything.
 *
 * `sections` is the module config's `cadOptions`: the CAD sections the design task builds.
 * `project_id` is the saved project whose inputs the backend should update on submission.
 */
export async function createDesign(moduleKey, inputs, { onDesignReady, sections, project_id } = {}) {
  const slug = getModuleSlug(moduleKey);
  const url = MODULES.design(slug);
  const payload = { inputs };
  if (sections) payload.sections = sections;
  if (project_id != null) payload.project_id = project_id;
  const res = await apiClient(url, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  
  if (res.status === 202) {
    const acceptedBody = await res.json();
    const taskId = acceptedBody.task_id;
    const withProjectInfo = (taskResult) => ({
      ...taskResult,
      project_saved: acceptedBody.project_saved,
      project_id: acceptedBody.project_id,
      project_error: acceptedBody.project_error
    });
    try {
      const taskResult = await subscribeToTask(taskId, {
        onProgress: onDesignReady
          ? (message) => {
              if (message.status === DESIGN_READY_STATUS && message.result) {
                onDesignReady(withProjectInfo(message.result));
              }
            }
          : undefined,
      });
      return { status: 200, body: withProjectInfo(taskResult) };
    } catch (err) {
      return { status: 400, body: { success: false, error: err.message } };
    }
  }

  const body = await res.json();
  return { status: res.status, body };
}

/**
 * Download CAD model in the specified format.
 */
export async function downloadCad(format) {
  const res = await apiClient(CAD.download, {
    method: "POST",
    body: JSON.stringify({ format, section: "Model" }),
  });
  const blob = await res.blob();
  return { success: true, blob };
}

/**
 * Export CAD for requested format. When `requestId` names the design run that
 * produced the model, the backend converts the stored geometry instead of
 * recalculating the design.
 */
export async function exportCad(module_id, input_values, format, section = "Model", requestId = null) {
  const body = {
    module_id,
    section,
    format,
    input_values,
  };
  if (requestId) body.request_id = requestId;

  const res = await apiClient(CAD.export, {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errorMsg = "CAD export failed";
    try {
      const errorJson = await res.json();
      errorMsg = getErrorMessage(errorJson, errorMsg);
    } catch {
      // Response body isn't JSON; keep the default message
    }
    return { success: false, error: errorMsg };
  }

  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition");
  return { success: true, blob, disposition };
}

/**
 * Add a custom material via materialDetails API.
 */
export async function addCustomMaterial(materialData) {
  const { grade, inputs } = materialData;
  const res = await apiClient(MATERIALS.customMaterial, {
    method: "POST",
    body: JSON.stringify({
      materialName: grade,
      fy_20: parseInt(inputs.fy_20),
      fy_20_40: parseInt(inputs.fy_20_40),
      fy_40: parseInt(inputs.fy_40),
      fu: parseInt(inputs.fu),
    }),
  });
  const data = await res.json();
  return { success: true, data };
}

/**
 * Get design preferences for connections.
 */
/**
 * Server-resolved design-preference sync. The request goes out in core keys with the module id
 * and the answer comes back in the module's form field names (see utils/prefSyncKeys.js).
 * @param {object} config - the module config (`designType`, `coreKeys`)
 * @param {object} request - { state, operation, draft? }: the dock inputs merged with the current
 *   Additional Inputs values, one of open/refresh/save/reset, and the values to apply
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ success: boolean, data?: object, error?: string }>}
 */
export async function fetchDesignPrefSync(config, request, signal) {
  try {
    const { body, context } = toSyncRequest(config, request);
    const res = await apiClient(DESIGN_PREFERENCES.sync, {
      method: "POST",
      body: JSON.stringify(body),
      signal,
    });
    const data = await res.json();
    if (!data.success) {
      return { success: false, error: data.error || "Preference sync failed" };
    }
    return {
      success: true,
      data: fromSyncResponse(config, context, {
        ...data,
        resolved_inputs: data.resolved_inputs || {},
        section_details: data.section_details || { supporting: {}, supported: {} },
      }),
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { success: false, error: "aborted", aborted: true };
    }
    return { success: false, error: err.message || String(err) };
  }
}

/**
 * Resolve Additional Inputs defaults for a module + dock state (core keys out, field names back).
 * @param {object} config - the module config (`designType`, `coreKeys`)
 * @param {object} request - { state }
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ success: boolean, data?: object, error?: string }>}
 */
export async function fetchDesignPrefDefaults(config, request, signal) {
  try {
    const { body, context } = toSyncRequest(config, request);
    const res = await apiClient(DESIGN_PREFERENCES.defaults, {
      method: "POST",
      body: JSON.stringify(body),
      signal,
    });
    const data = await res.json();
    if (!data.success) {
      return { success: false, error: data.error || "Preference defaults failed" };
    }
    return {
      success: true,
      data: fromSyncResponse(config, context, {
        ...data,
        default_pref_inputs: data.default_pref_inputs || {},
        section_details: data.section_details || { supporting: {}, supported: {} },
      }),
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { success: false, error: "aborted", aborted: true };
    }
    return { success: false, error: err.message || String(err) };
  }
}

export async function fetchDesignPreferences(params = {}) {
  let url = DESIGN_PREFERENCES.list;
  const { supported_section, supporting_section, connectivity } = params;
  const qs = new URLSearchParams();
  if (supported_section) qs.append("supported_section", supported_section);
  if (supporting_section) qs.append("supporting_section", supporting_section);
  if (connectivity) qs.append("connectivity", connectivity);
  const query = qs.toString();
  if (query) url += `?${query}`;

  const res = await apiClient(url, { method: "GET" });
  const data = await res.json();
  return { success: true, data };
}

// ----------------------
// Design report
// ----------------------

/**
 * Generate initial report with metadata, module info and inputs.
 *
 * Uses slug-based module endpoints only:
 *   POST /api/modules/{module_slug}/report/generate-initial/
 */
export async function generateInitialReport(moduleKey, reportData) {
  const slug = moduleKey ? getModuleSlug(moduleKey) : null;
  if (!slug) {
    return {
      success: false,
      error: "Missing or invalid module key for slug-based report endpoint",
    };
  }

  const url = MODULES.reportGenerateInitial(slug);
  const res = await apiClient(url, {
    method: "POST",
    body: JSON.stringify(reportData),
  });

  if (res.status === 202) {
    const acceptedBody = await res.json();
    const taskId = acceptedBody.task_id;
    try {
      const taskResult = await subscribeToTask(taskId);
      const payload = taskResult.payload || {};
      const statusCode = taskResult.status_code || 200;
      
      if (statusCode >= 200 && statusCode < 300 && payload.success) {
        return {
          success: true,
          report_id: payload.report_id,
          sections: payload.sections,
        };
      }
      return { success: false, error: payload.error || "Failed to generate report" };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  const result = await res.json();
  if (res.ok && result.success) {
    return {
      success: true,
      report_id: result.report_id,
      sections: result.sections,
    };
  }

  return { success: false, error: result.error || "Failed to generate report" };
}

/**
 * Customize report and generate PDF blob.
 */
export async function customizeReport(reportId, selectedSections) {
  const res = await apiClient(REPORTS.customize, {
    method: "POST",
    body: JSON.stringify({
      report_id: reportId,
      selected_sections: selectedSections,
    }),
  });
  const blob = await res.blob();
  return { success: true, blob };
}
