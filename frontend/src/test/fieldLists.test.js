import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyFieldLists, deriveListKeys } from "../modules/shared/utils/fieldLists";
import { seatedAngleConfig } from "../modules/shearConnection/seatAngle/configs/seatedAngleConfig";
import { plateGirderConfig } from "../modules/flexuralMember/plateGirder/configs/plateGirderConfig";
import { MODULES } from "./cases";

const customizable = (config) =>
  config.inputSections.flatMap((section) => section.fields).filter((field) => field.selectionKey || field.modalKey);

describe("lists derived from the input fields", () => {
  it("builds the selection, modal and list entries of a config from its fields", () => {
    const config = applyFieldLists({
      inputSections: [
        {
          fields: [
            { key: "bolt_diameter", selectionKey: "boltSelect", modalKey: "boltModal", dataSource: "boltDiameterList" },
            { key: "section_designation", selectionKey: "sectionSelect", modalKey: "sectionModal" },
            { key: "material" },
          ],
        },
      ],
    });
    expect(config.selectionConfig).toEqual([
      { key: "boltSelect", inputKey: "bolt_diameter", defaultValue: "All" },
      { key: "sectionSelect", inputKey: "section_designation", defaultValue: "All" },
    ]);
    expect(config.modalConfig).toEqual([
      { key: "boltModal", inputKey: "bolt_diameter", dataSource: "boltDiameterList" },
      { key: "sectionModal", inputKey: "section_designation", dataSource: null },
    ]);
    expect(config.inputKeyToList).toEqual({ bolt_diameter: "boltDiameterList" });
  });

  it("adds the extra selections a module names after the ones its fields declare", () => {
    const config = applyFieldLists({ inputSections: [] }, { extraSelections: [{ key: "xSelect", inputKey: "x" }] });
    expect(config.selectionConfig).toEqual([{ key: "xSelect", inputKey: "x", defaultValue: "All" }]);
  });

  describe.each(MODULES.map((module) => [module.name, module.config]))("%s", (_name, config) => {
    it("has a selection and a dialog for every customizable field", () => {
      const fields = customizable(config);
      for (const field of fields) {
        expect(field.selectionKey, `${field.key} selectionKey`).toBeTruthy();
        expect(field.modalKey, `${field.key} modalKey`).toBeTruthy();
        expect(config.selectionConfig).toContainEqual({ key: field.selectionKey, inputKey: field.key, defaultValue: "All" });
        expect(config.modalConfig.find((modal) => modal.key === field.modalKey)?.inputKey).toBe(field.key);
      }
    });

    it("names the list of every customizable field that has a data source", () => {
      for (const field of customizable(config)) {
        if (field.dataSource && field.autoFill !== false) expect(config.inputKeyToList[field.key]).toBe(field.dataSource);
        else expect(config.inputKeyToList[field.key]).toBeUndefined();
      }
    });
  });

  it("keeps the selection of the secondary beam, which no field of the seated angle form declares", () => {
    expect(seatedAngleConfig.selectionConfig).toContainEqual({ key: "secondaryBeamSelect", inputKey: "secondary_beam", defaultValue: "All" });
    expect(customizable(seatedAngleConfig).some((field) => field.key === "secondary_beam")).toBe(false);
  });

  it("does not fill an empty All of the plate girder stiffener thickness lists", () => {
    expect(plateGirderConfig.inputKeyToList.intermediate_stiffener_thickness_val).toBeUndefined();
    expect(plateGirderConfig.inputKeyToList.longitudinal_stiffener_thickness_val).toBeUndefined();
    expect(plateGirderConfig.inputKeyToList.web_thickness).toBe("thicknessList");
    const keys = plateGirderConfig.modalConfig.map((m) => m.key);
    expect(keys).toContain("intermediateStiffenerThicknessValues");
    expect(keys).toContain("longitudinalStiffenerThicknessValues");
  });
});

describe("the module data lists the fields read", () => {
  it("names the data source, the named options and the fallback list of the field type, once each", () => {
    const config = {
      inputSections: [
        {
          fields: [
            { key: "bolt_diameter", dataSource: "boltDiameterList", options: "boltDiameterList" },
            { key: "material", options: "materialList" },
            { key: "type", options: ["A", "B"] },
            { key: "connectivity", type: "connectivitySelect" },
            { key: "profile", type: "sectionProfileList" },
            { key: "text", type: "text" },
          ],
        },
        {},
      ],
    };
    expect(deriveListKeys(config)).toEqual(["boltDiameterList", "materialList", "connectivityList", "sectionProfileList"]);
    expect(deriveListKeys({})).toEqual([]);
  });

  // The names the options endpoints of the backend send, read from their views.
  const backendListNames = () => {
    const root = fileURLToPath(new URL("../../../backend/apps/modules", import.meta.url));
    const names = new Set();
    for (const dir of readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
      const file = join(root, dir.name, "views.py");
      if (!existsSync(file)) continue;
      const source = readFileSync(file, "utf8");
      for (const [, name] of source.matchAll(/'([A-Za-z]+(?:List|Designation))':/g)) names.add(name);
    }
    return names;
  };

  it.each(MODULES.map((module) => [module.name, module.config]))("%s reads only lists its options endpoint sends", (_name, config) => {
    const sent = backendListNames();
    expect(sent.size).toBeGreaterThan(20);
    const explicit = config.inputSections
      .flatMap((section) => section.fields || [])
      .flatMap((field) => [field.dataSource, typeof field.options === "string" ? field.options : null])
      .filter(Boolean);
    for (const name of explicit) expect(sent, name).toContain(name);
  });
});
