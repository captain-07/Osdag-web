/**
 * The design dictionary: the content of a saved `.osi` file and the `inputs_json` of a project,
 * from `toDesignDictionary`.
 *
 * One function builds it for the save in `EngineeringModule`, `UnifiedDropdownMenu` and the
 * project save. The snapshots pin it for every module (all lists on "All"; and an explicit
 * selection with Additional Inputs overrides), so a change to the request keys shows up as a diff.
 */
import { describe, expect, it, vi } from "vitest";

import {
  KEY_DISP_BASE_PLATE,
  KEY_DISP_BB_EP_SPLICE,
  KEY_DISP_BCENDPLATE,
  KEY_DISP_BEAMCOVERPLATE,
  KEY_DISP_BEAMCOVERPLATEWELD,
  KEY_DISP_BUTTJOINTBOLTED,
  KEY_DISP_BUTTJOINTWELDED,
  KEY_DISP_CLEATANGLE,
  KEY_DISP_COLUMNCOVERPLATE,
  KEY_DISP_COLUMNCOVERPLATEWELD,
  KEY_DISP_COLUMNENDPLATE,
  KEY_DISP_COMPRESSION_COLUMN,
  KEY_DISP_FINPLATE,
  KEY_DISP_FLEXURE,
  KEY_DISP_FLEXURE2,
  KEY_DISP_HEADERPLATE,
  KEY_DISP_LAPJOINTBOLTED,
  KEY_DISP_LAPJOINTWELDED,
  KEY_DISP_PLATE_GIRDER_WELDED,
  KEY_DISP_SEATED_ANGLE,
  KEY_DISP_STRUT_BOLTED_END_GUSSET,
  KEY_DISP_STRUT_WELDED_END_GUSSET,
  KEY_DISP_TENSION_BOLTED,
  KEY_DISP_TENSION_WELDED,
} from "../constants/generated/coreKeys";
import { MODULES } from "./cases";
import { LISTS, caseState, designRequest, wire } from "./cases/shared";
import { toDesignDictionary, getOsiSaveIdentity } from "../modules/shared/utils/osiSave";

// Additional Inputs as the form keeps them (web field names), and one name no field declares.
const PREFS = { bolt_hole_type: "Over-sized", detailing_gap: "5", leftover_state: "x" };

describe("toDesignDictionary", () => {
  for (const module of MODULES) {
    describe(module.name, () => {
      const connectivity = (module.connectivities || [null])[0];

      it("all", () => {
        const { inputs, allSelected, extraState } = caseState(module, "all", connectivity);
        const content = toDesignDictionary({
          moduleConfig: module.config, inputs, allSelected, contextData: LISTS, extraState, designPrefOverrides: {},
        });
        expect(wire(content)).toMatchSnapshot();
      });

      it("customized, with Additional Inputs overrides", () => {
        const { inputs, allSelected, extraState } = caseState(module, "customized", connectivity);
        const content = toDesignDictionary({
          moduleConfig: module.config, inputs, allSelected, contextData: LISTS, extraState, designPrefOverrides: PREFS,
        });
        expect(wire(content)).toMatchSnapshot();
        expect(content["Detailing.Gap"]).toBe("5");
      });
    });
  }

  it("is the design request with the overrides merged in, plus the overrides the request does not carry", () => {
    const module = MODULES[0];
    const { inputs, allSelected, extraState } = caseState(module, "all", module.connectivities[0]);
    const withPrefs = toDesignDictionary({
      moduleConfig: module.config, inputs, allSelected, contextData: LISTS, extraState, designPrefOverrides: PREFS,
    });
    const request = designRequest(module.config, { inputs, allSelected, extraState, designPrefOverrides: PREFS });
    // Everything the Design button sends is in the dictionary, with the same value.
    expect(wire(withPrefs)).toMatchObject(request);
    expect(withPrefs["Bolt.Bolt_Hole_Type"]).toBe("Over-sized");
    expect(withPrefs["Detailing.Gap"]).toBe("5");
    // A web name no field declares is not saved.
    expect(Object.keys(withPrefs)).not.toContain("leftover_state");
  });

  it("has no prefix, no {dock, pref} shape and no web field names", () => {
    for (const module of MODULES) {
      const { inputs, allSelected, extraState } = caseState(module, "customized", (module.connectivities || [null])[0]);
      const dictionary = toDesignDictionary({
        moduleConfig: module.config, inputs, allSelected, contextData: LISTS, extraState, designPrefOverrides: PREFS,
      });
      expect(Object.keys(dictionary).filter((key) => key.startsWith("Pref.") || key === "dock" || key === "pref"), module.name).toEqual([]);
    }
  });

  it("saves an override the request does not carry under the core key its field declares", () => {
    const config = { buildSubmissionParams: () => ({ Material: "E 250" }), coreKeys: { anchor_pref: "Anchor Bolt.Pref", ui_only: null, material: "Material" } };
    const dictionary = toDesignDictionary({
      moduleConfig: config, inputs: {}, allSelected: {}, contextData: {}, extraState: {},
      designPrefOverrides: { anchor_pref: "12", ui_only: "x", material: "ignored: the request already carries Material" },
    });
    expect(dictionary).toEqual({ Material: "E 250", "Anchor Bolt.Pref": "12" });
  });

  it("falls back to the inputs when the module has no builder, or its builder throws", () => {
    const inputs = { a: "1", bolt_diameter: [] };
    const none = toDesignDictionary({ moduleConfig: {}, inputs, allSelected: {}, contextData: {}, extraState: {} });
    expect(none).toEqual(inputs);

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const broken = { buildSubmissionParams: () => { throw new Error("boom"); } };
    const content = toDesignDictionary({ moduleConfig: broken, inputs, allSelected: {}, contextData: {}, extraState: {} });
    expect(content).toEqual(inputs);
    warn.mockRestore();
  });
});

describe("getOsiSaveIdentity", () => {
  it("prefers the config's design type and names the project from the inputs", () => {
    expect(getOsiSaveIdentity({ moduleConfig: { designType: "Fin Plate Connection", defaultProjectName: "s" }, inputs: { module: "x", name: "My" } }))
      .toEqual({ moduleId: "Fin Plate Connection", projectName: "My" });
    expect(getOsiSaveIdentity({ moduleConfig: { defaultProjectName: "s" }, inputs: { module: "x" } }))
      .toEqual({ moduleId: "x", projectName: "s" });
    expect(getOsiSaveIdentity({ moduleConfig: null, inputs: {} }).projectName).toBe("project");
  });

  it("names the project after the module id when the config has no default name", () => {
    expect(getOsiSaveIdentity({ moduleConfig: { designType: "Fin Plate Connection" }, inputs: {} }))
      .toEqual({ moduleId: "Fin Plate Connection", projectName: "Fin Plate Connection" });
  });

  // The default name is part of what the save sends and what the .osi file is called, so each module keeps the one it had.
  it("keeps the default project name of each module", () => {
    expect(Object.fromEntries(MODULES.map(({ config }) => [config.designType, getOsiSaveIdentity({ moduleConfig: config, inputs: {} }).projectName])))
      .toEqual({
      [KEY_DISP_FINPLATE]: "Fin Plate Connection",
      [KEY_DISP_CLEATANGLE]: "Cleat Angle Connection",
      [KEY_DISP_HEADERPLATE]: "Header Plate Connection",
      [KEY_DISP_SEATED_ANGLE]: "Seated Angle Connection",
      [KEY_DISP_BEAMCOVERPLATE]: "Beam Cover Plate Bolted Connection",
      [KEY_DISP_COLUMNCOVERPLATE]: "Column Cover Plate Bolted Connection",
      [KEY_DISP_BEAMCOVERPLATEWELD]: "Beam Cover Plate Welded Connection",
      [KEY_DISP_COLUMNCOVERPLATEWELD]: "Column Cover Plate Welded Connection",
      [KEY_DISP_BB_EP_SPLICE]: "Beam Beam End Plate Connection",
      [KEY_DISP_BCENDPLATE]: "Beam to Column End Plate Connection",
      [KEY_DISP_COLUMNENDPLATE]: "Column Column End Plate Connection",
      [KEY_DISP_TENSION_BOLTED]: "Tension Member Bolted Design",
      [KEY_DISP_TENSION_WELDED]: "Tension Member Welded Design",
      [KEY_DISP_BASE_PLATE]: "Base Plate",
      [KEY_DISP_LAPJOINTBOLTED]: "Lap Joint Bolted",
      [KEY_DISP_LAPJOINTWELDED]: "Lap Joint Welded",
      [KEY_DISP_BUTTJOINTBOLTED]: "Butt Joint Bolted",
      [KEY_DISP_BUTTJOINTWELDED]: "Butt Joint Welded",
      [KEY_DISP_COMPRESSION_COLUMN]: "Axially Loaded Column",
      [KEY_DISP_STRUT_BOLTED_END_GUSSET]: "Struts Bolted to End Gusset",
      [KEY_DISP_STRUT_WELDED_END_GUSSET]: "Struts Welded to End Gusset",
      [KEY_DISP_FLEXURE]: "Simply Supported Beam Design",
      [KEY_DISP_FLEXURE2]: "On Cantilever Beam Design",
      [KEY_DISP_PLATE_GIRDER_WELDED]: "Plate Girder Design",
      });
  });
});
