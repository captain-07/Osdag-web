/**
 * The request each module builds against the backend's request model (`INPUT_SCHEMAS`, generated from the
 * Pydantic `DesignInput` classes): every required key is sent, with a value of the kind the model takes.
 *
 * Keys the backend fills in before it validates are not sent by the form: the Additional Inputs rows
 * (`fill_request_prefs`), which every module's tabs list in `DESIGN_PREF_TABLES`.
 *
 * The declared core-key map (`config.coreKeys`, see coreKeyMap.test.js) is held to the same contract: every
 * required key is declared by a form field, and a field that feeds a required key is flagged required in the
 * form, except the ones in `OPTIONAL_IN_FORM`.
 */
import { describe, expect, it } from "vitest";

import { DESIGN_PREF_TABLES } from "../constants/generated/designPrefTables";
import { INPUT_SCHEMAS } from "../constants/generated/inputSchemas";
import { getInputSchema, requiredKeysOf } from "../utils/inputSchema";
import { MODULES } from "./cases";
import { LISTS, allSelectedFor, initialExtraState, wire } from "./cases/shared";

const isEmpty = (value) => value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

const KIND_CHECKS_INT = (v) => typeof v === "string" && /^\s*[-+]?\d+\s*$/.test(v);
const KIND_CHECKS_FLOAT = (v) => typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v));

/** One test per kind of value in `INPUT_SCHEMAS`; the model takes strings only (numbers are sent as text). */
const KIND_CHECKS = {
  text: (v) => typeof v === "string" && v.length > 0,
  present: (v) => !isEmpty(v),
  int: (v) => typeof v === "string" && /^\s*[-+]?\d+\s*$/.test(v),
  float: (v) => typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)),
  yesNo: (v) => v === "Yes" || v === "No",
  number: (v) => (typeof v === "number" && Number.isFinite(v)) || KIND_CHECKS_FLOAT(v),
  textOrList: (v) => (typeof v === "string" && v.trim() !== "") || (Array.isArray(v) && v.some((item) => typeof item === "string" && item.trim() !== "")),
  intOrList: (v) => KIND_CHECKS_INT(v) || (Array.isArray(v) && v.length > 0 && v.every(KIND_CHECKS_INT)),
};

const matchesKind = (value, kind) => {
  if (kind.endsWith("List") && !(kind in KIND_CHECKS)) {
    const check = KIND_CHECKS[kind.slice(0, -4)];
    return Array.isArray(value) && value.length > 0 && value.every(check);
  }
  return KIND_CHECKS[kind](value);
};

const requestsOf = (module, blank = []) => {
  const { config } = module;
  const connectivities = module.connectivities || [null];
  const variants = [
    ...connectivities.map((connectivity) => ({ selection: "all", connectivity })),
    { selection: "customized", connectivity: connectivities[0] },
  ];
  return variants.map(({ selection, connectivity }) => {
    const allSelected = allSelectedFor(config, selection === "all");
    let inputs = { ...config.defaultInputs, ...(module.fill || {}) };
    if (connectivity) inputs[module.connectivityKey || "connectivity"] = connectivity;
    if (selection === "customized") inputs = { ...inputs, ...(module.custom || {}) };
    for (const field of blank) inputs[field] = "";
    return {
      label: `${selection}${connectivity ? ` / ${connectivity}` : ""}`,
      payload: wire(config.buildSubmissionParams(inputs, allSelected, LISTS, initialExtraState(config))),
    };
  });
};

describe("request models against the requests the forms build", () => {
  it("has a model for every module", () => {
    for (const { config } of MODULES) expect(INPUT_SCHEMAS[config.designType], config.designType).toBeDefined();
  });

  it("has no model that no module config uses", () => {
    const used = new Set(MODULES.map((module) => module.config.designType));
    expect(Object.keys(INPUT_SCHEMAS).filter((id) => !used.has(id))).toEqual([]);
  });

  it.each(MODULES.map((m) => [m.name, m]))("%s: every key the model requires is sent, of the right kind", (_name, module) => {
    const schema = getInputSchema(module.config.designType);
    const filledByBackend = new Set((DESIGN_PREF_TABLES[module.config.designType].prefTabs || []).flatMap((tab) => tab[2]));
    for (const { label, payload } of requestsOf(module)) {
      for (const [key, kind] of Object.entries(schema.required)) {
        if (filledByBackend.has(key)) continue;
        expect(key in payload, `${label}: ${key} is missing`).toBe(true);
        expect(matchesKind(payload[key], kind), `${label}: ${key} should be ${kind}, is ${JSON.stringify(payload[key])}`).toBe(true);
      }
    }
  });

  it.each(MODULES.map((m) => [m.name, m]))("%s: an optional key that is sent is of the right kind", (_name, module) => {
    const schema = getInputSchema(module.config.designType);
    for (const { label, payload } of requestsOf(module)) {
      for (const [key, kind] of Object.entries(schema.optional)) {
        if (!(key in payload)) continue;
        expect(matchesKind(payload[key], kind), `${label}: ${key} should be ${kind}, is ${JSON.stringify(payload[key])}`).toBe(true);
      }
    }
  });
});

const asList = (declared) => (declared == null ? [] : Array.isArray(declared) ? declared : [declared]);

const AXIAL_BLANK = "The axial force is optional in the form and the builder sends '0' when it is blank.";

/**
 * Fields the form flags `required: false` although a key they feed is required by the request model.
 * Each has a reason, and the test below sends the request with the field blank to prove the reason: the
 * required key is still sent, of the right kind. Keyed by the module's name in cases/index.js.
 */
const OPTIONAL_IN_FORM = {
  "fin plate": { load_axial: AXIAL_BLANK },
  "header plate": { load_axial: AXIAL_BLANK },
  "beam-beam cover plate bolted": { load_axial: AXIAL_BLANK },
  "column-column cover plate bolted": { load_axial: AXIAL_BLANK },
  "beam-beam cover plate welded": { load_axial: AXIAL_BLANK },
  "column-column cover plate welded": { load_axial: AXIAL_BLANK },
  "beam-beam end plate": { load_axial: AXIAL_BLANK },
  "beam-column end plate": { load_axial: AXIAL_BLANK },
  "column-column end plate": { load_axial: AXIAL_BLANK },
  "base plate": { load_axial_tension: "The uplift is optional (shown for the moment base plate only) and the builder sends '0' when it is blank." },
  "lap joint bolted": { axial_force: AXIAL_BLANK },
  "lap joint welded": { axial_force: AXIAL_BLANK },
  "butt joint bolted": { axial_force: AXIAL_BLANK },
  "butt joint welded": { axial_force: AXIAL_BLANK },
};

/** Every form field of the module's input sections, by key. */
const sectionFields = (config) => {
  const fields = new Map();
  for (const section of config.inputSections || []) {
    for (const field of section.fields || []) if (field.key) fields.set(field.key, field);
  }
  return fields;
};

/** The schema's required keys that the form is responsible for (the backend fills the Additional Inputs rows). */
const requiredByForm = (config) => {
  const filledByBackend = new Set((DESIGN_PREF_TABLES[config.designType].prefTabs || []).flatMap((tab) => tab[2]));
  return requiredKeysOf(config.designType).filter((key) => !filledByBackend.has(key));
};

describe("request models against the declared core-key map", () => {
  it.each(MODULES.map((m) => [m.name, m]))("%s: a form field declares every required key", (_name, { config }) => {
    const declared = new Set([...Object.values(config.coreKeys).flatMap(asList), ...(config.computedCoreKeys || [])]);
    expect(requiredByForm(config).filter((key) => !declared.has(key))).toEqual([]);
  });

  it.each(MODULES.map((m) => [m.name, m]))("%s: a field that feeds a required key is required in the form", (name, { config }) => {
    const required = new Set(requiredByForm(config));
    const exceptions = OPTIONAL_IN_FORM[name] || {};
    const fields = sectionFields(config);
    const optional = [];
    for (const [field, declared] of Object.entries(config.coreKeys)) {
      const entry = fields.get(field);
      // Only a field the user can leave out is a disagreement; a disabled one holds a fixed value.
      if (!entry || entry.disabled || entry.required !== false) continue;
      if (asList(declared).some((key) => required.has(key))) optional.push(field);
    }
    expect(optional.filter((field) => !(field in exceptions)), "flagged optional but required by the model").toEqual([]);
    expect(Object.keys(exceptions).filter((field) => !optional.includes(field)), "listed in OPTIONAL_IN_FORM but no longer a disagreement").toEqual([]);
  });

  it.each(Object.entries(OPTIONAL_IN_FORM).map(([name, fields]) => [name, MODULES.find((m) => m.name === name), Object.keys(fields)]))(
    "%s: a request with the optional fields blank still carries every required key",
    (_name, module, blanked) => {
      const schema = getInputSchema(module.config.designType);
      const requests = requestsOf(module, blanked);
      expect(requests.length).toBeGreaterThan(0);
      for (const { label, payload } of requests) {
        for (const key of requiredByForm(module.config)) {
          expect(matchesKind(payload[key], schema.required[key]), `${label}: ${key} is ${JSON.stringify(payload[key])}`).toBe(true);
        }
      }
    },
  );

  it("lists only modules that exist", () => {
    const names = new Set(MODULES.map((module) => module.name));
    expect(Object.keys(OPTIONAL_IN_FORM).filter((name) => !names.has(name))).toEqual([]);
  });
});
