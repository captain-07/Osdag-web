/**
 * A module is known by one id, the desktop module name: the key of the registry, `designType` of its
 * config, the module id the backend and the saved files use, and the key of its Additional Inputs
 * dialog. A config carries no second name for the dialog.
 */
import { describe, expect, it } from "vitest";

import { MODULES as REGISTRY, loadModuleConfigs } from "../modules/registry";
import { getDesignPrefConfig } from "../modules/shared/config/designPrefModuleConfig";
import { KEY_DISP_FINPLATE, KEY_DISP_HEADERPLATE } from "../constants/generated/coreKeys";
import { MODULES } from "./cases";

// The shear connections that show the standard dialog, so have no entry of their own.
const STANDARD_DIALOG = [KEY_DISP_FINPLATE, KEY_DISP_HEADERPLATE];

describe("module ids", () => {
  it("are unique in the registry", () => {
    const ids = REGISTRY.map((module) => module.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("are unique across the module configs under test", () => {
    const ids = MODULES.map(({ config }) => config.designType);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("name a registry module for every config under test", () => {
    const registered = new Set(REGISTRY.map((module) => module.id));
    for (const { name, config } of MODULES) expect(registered, name).toContain(config.designType);
  });

  it.each(REGISTRY.map((module) => [module.id, module]))("the config the registry loads for %s has that id", async (id) => {
    const { moduleConfig } = await loadModuleConfigs(id);
    expect(moduleConfig.designType).toBe(id);
  });

  describe.each(MODULES.map((module) => [module.name, module.config]))("%s", (_name, config) => {
    it("has no session name", () => {
      expect(config).not.toHaveProperty("sessionName");
    });

    it("names its saved project differently from its id, or not at all", () => {
      expect(config.defaultProjectName ?? "").not.toBe(config.designType);
    });

    it("is keyed by its id in the Additional Inputs dialog config", () => {
      const own = getDesignPrefConfig(config.designType);
      const standard = getDesignPrefConfig("a module with no entry");
      if (STANDARD_DIALOG.includes(config.designType)) expect(own).toBe(standard);
      else expect(own).not.toBe(standard);
    });
  });
});
