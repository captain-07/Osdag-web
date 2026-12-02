/**
 * The viewer builds the Model view from named parts and hides the merged Model mesh whenever
 * named parts exist. Bolt and Weld have no button of their own; the views pull them in
 * through viewMappings. A part that the backend does not build therefore has to be caught by
 * the build-list contract in cadSectionContract.test.js, not by an extra cad option.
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

  it("keeps bolt and weld off the shear connection buttons", () => {
    for (const name of ["fin plate", "header plate", "cleat angle", "seated angle"]) {
      expect(configOf(name).cadOptions, name).not.toContain("Bolt");
      expect(configOf(name).cadOptions, name).not.toContain("Weld");
    }
  });

  it("shows the bolts and welds of a fin plate through the Model and Plate views", () => {
    const shouldShowPart = createViewMapper(configOf("fin plate"));
    expect(shouldShowPart("Bolt", ["Plate"])).toBe(true);
    expect(shouldShowPart("Weld", ["Model"])).toBe(true);
    expect(shouldShowPart("Beam", ["Plate"])).toBe(false);
  });
});
