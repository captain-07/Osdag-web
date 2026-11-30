// Every backend path the frontend calls, in one place. The paths are relative to apiBase and are
// used by the datasources (modulesDataSource, userDataSource, sectionsDataSource, catalogDataSource)
// and by the few pages that call the API themselves. Nothing else spells a path out.

const API_PREFIX = "api/";

// ----------------------
// Projects
// ----------------------
export const PROJECTS = {
  list: `${API_PREFIX}projects/`, // GET
  create: `${API_PREFIX}projects/`, // POST
  detail: (id) => `${API_PREFIX}projects/${id}/`, // GET/PUT/DELETE
  osi: (id) => `${API_PREFIX}projects/${id}/osi`, // GET (the project as an .osi file)
};

// ----------------------
// OSI / input files
// ----------------------
export const OSI = {
  saveFromInputs: `${API_PREFIX}save-osi-from-inputs/`, // POST
  openUpload: `${API_PREFIX}open-osi/`, // POST (multipart)
};

// ----------------------
// Reports
// ----------------------
export const REPORTS = {
  customize: `${API_PREFIX}report/customize/`, // POST (returns PDF stream)
};

// ----------------------
// Modules (design + CAD)
// ----------------------
export const MODULES = {
  options: (slug) => `${API_PREFIX}modules/${slug}/options/`, // GET
  // GET - the output dock before any design has run
  outputLayout: (slug) => `${API_PREFIX}modules/${slug}/output-layout/`,
  design: (slug) => `${API_PREFIX}modules/${slug}/design/`, // POST
  reportGenerateInitial: (slug) =>
    `${API_PREFIX}modules/${slug}/report/generate-initial/`, // POST
};

// ----------------------
// CAD helper
// ----------------------
export const CAD = {
  download: `${API_PREFIX}design/downloadCad/`, // POST
  export: `${API_PREFIX}design/exportCad`, // POST (binary attachment)
};

// ----------------------
// Materials & design preferences
// ----------------------
export const MATERIALS = {
  customMaterial: `${API_PREFIX}materialDetails/`, // POST
  detail: (id) => `${API_PREFIX}materialDetails/${id}/`, // PUT/DELETE
};

export const DESIGN_PREFERENCES = {
  list: `${API_PREFIX}design-preferences/`, // GET with query
  // POST - resolve Additional Inputs defaults from dock context.
  defaults: `${API_PREFIX}design-preferences/defaults/`,
  // POST - server-resolved design preference sync.
  sync: `${API_PREFIX}design-preferences/sync/`,
};

// ----------------------
// User custom sections (catalog-shaped rows; auth for mutations)
// ----------------------
export const SECTIONS = {
  /** GET xlsx — query: table=Columns|Beams|Angles|Channels */
  template: `${API_PREFIX}sections/template/`,
  /** GET xlsx — query: table=Columns|Beams|Angles|Channels (full global catalog rows) */
  catalogExport: `${API_PREFIX}sections/catalog-export/`,
  /** POST multipart — form: file, table */
  import: `${API_PREFIX}sections/import/`,
  /** POST JSON — query: table=… */
  customCreate: `${API_PREFIX}sections/custom/`,
  /** DELETE — delete all custom rows for current user */
  customDeleteAll: `${API_PREFIX}sections/custom/all/`,
  /** DELETE — query: table=…&designation=… */
  customDelete: `${API_PREFIX}sections/custom/`,
};

// ----------------------
// Company logo (design report)
// ----------------------
export const COMPANY_LOGO = {
  upload: `${API_PREFIX}company-logo/`, // POST (multipart)
};

// ----------------------
// Background tasks (long design and report requests)
// ----------------------
export const TASKS = {
  detail: (id) => `${API_PREFIX}tasks/${id}/`, // GET
};

// ----------------------
// Auth / Firebase sync
// ----------------------
export const AUTH = {
  firebaseLogin: `${API_PREFIX}auth/firebase-login/`, // POST
  deleteAccount: `${API_PREFIX}auth/delete-account/`, // DELETE
  exportData: `${API_PREFIX}auth/export-data/`, // GET
  myData: `${API_PREFIX}auth/my-data/`, // GET
};

// ----------------------
// Public catalog (no auth)
// ----------------------
export const CATALOG = {
  root: "osdag-web/", // GET
  designTypes: (conn) => `osdag-web/${conn}`,
  subDesignTypes: (designType, name) =>
    `osdag-web/${designType}/${name.toLowerCase().replaceAll("_", "-")}`,
  leafDesignType: (designType, prev, name) =>
    `osdag-web/${designType}/${prev
      .toLowerCase()
      .replaceAll("_", "-")}/${name.toLowerCase().replaceAll("_", "-")}`,
};

