/**
 * Every section a module asks the backend to build must be renderable, and the connections
 * that build bolts and welds as separate parts must keep asking for them: the Model mesh is
 * skipped whenever named parts exist, so a part that is not requested never reaches the
 * viewer.
 */
import { describe, expect, it } from "vitest";

import { createViewMapper } from "../modules/shared/components/cad/config/viewMappings";
import { MODULES } from "./cases";

const configOf = (name) => MODULES.find((module) => module.name === name).config;

describe("CAD view parts", () => {
  it.each(MODULES)("$name renders the part each cad option selects", ({ name, config }) => {
    const shouldShowPart = createViewMapper(config);
    for (const option of config.cadOptions) {
      if (option === "Model") continue;
      expect(shouldShowPart(option, [option]), `${name}: ${option}`).toBe(true);
    }
  });

  it("requests the bolt and weld parts of the welded shear connections", () => {
    for (const name of ["fin plate", "header plate"]) {
      expect(configOf(name).cadOptions).toEqual(expect.arrayContaining(["Bolt", "Weld"]));
    }
    for (const name of ["cleat angle", "seated angle"]) {
      expect(configOf(name).cadOptions).toContain("Bolt");
    }
  });

  it("shows the bolts of a fin plate with the plate view", () => {
    const shouldShowPart = createViewMapper(configOf("fin plate"));
    expect(shouldShowPart("Bolt", ["Plate"])).toBe(true);
    expect(shouldShowPart("Weld", ["Weld"])).toBe(true);
    expect(shouldShowPart("Weld", ["Model"])).toBe(true);
    expect(shouldShowPart("Beam", ["Plate"])).toBe(false);
  });
});
