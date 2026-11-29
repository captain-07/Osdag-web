/**
 * The design request is the only CAD-generation request. It must carry the module
 * config's `cadOptions` as `sections`, so the frontend list decides what gets built.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiClient, subscribeToTask } = vi.hoisted(() => ({
  apiClient: vi.fn(),
  subscribeToTask: vi.fn(),
}));

vi.mock("../utils/apiClient", () => ({ apiClient, subscribeToTask }));

import { createDesign } from "../datasources/modulesDataSource";
import { MODULES } from "./cases";

const MODULE_KEY = "shear-connection/fin-plate";
const INPUTS = { "Bolt.Diameter": 20 };

beforeEach(() => {
  apiClient.mockReset();
  subscribeToTask.mockReset();
  apiClient.mockResolvedValue({
    status: 200,
    json: async () => ({ success: true, data: {} }),
  });
});

describe("createDesign", () => {
  it("sends the given CAD sections alongside the inputs", async () => {
    await createDesign(MODULE_KEY, INPUTS, { sections: ["Model", "Beam", "Plate"] });

    expect(apiClient).toHaveBeenCalledTimes(1);
    const [url, options] = apiClient.mock.calls[0];
    expect(url).toBe("api/modules/shear-connection/fin-plate/design/");
    expect(JSON.parse(options.body)).toEqual({
      inputs: INPUTS,
      sections: ["Model", "Beam", "Plate"],
    });
  });

  it("omits the field when no sections were given", async () => {
    await createDesign(MODULE_KEY, INPUTS);
    expect(JSON.parse(apiClient.mock.calls[0][1].body)).toEqual({ inputs: INPUTS });
  });

  it("sends the project id alongside the inputs when given", async () => {
    await createDesign(MODULE_KEY, INPUTS, { project_id: 5 });
    expect(JSON.parse(apiClient.mock.calls[0][1].body)).toEqual({
      inputs: INPUTS,
      project_id: 5,
    });
  });

  it("omits the project id for an unsaved design", async () => {
    await createDesign(MODULE_KEY, INPUTS, { project_id: null });
    expect(JSON.parse(apiClient.mock.calls[0][1].body)).toEqual({ inputs: INPUTS });
  });
});

describe("module CAD sections", () => {
  it.each(MODULES)("$name declares its CAD sections", ({ config }) => {
    expect(Array.isArray(config.cadOptions)).toBe(true);
    expect(config.cadOptions.length).toBeGreaterThan(0);
    expect(config.cadOptions.every((name) => typeof name === "string" && name.length > 0)).toBe(true);
  });

  it("uses the backend's section names", () => {
    const options = (name) => MODULES.find((module) => module.name === name).config.cadOptions;
    expect(options("cleat angle")).toContain("cleatAngle");
    for (const name of ["beam-beam end plate", "beam-column end plate", "column-column end plate"]) {
      expect(options(name)).toContain("Connector");
      expect(options(name)).not.toContain("EndPlate");
    }
    expect(options("struts bolted")).toContain("Plate");
    for (const name of ["tension bolted", "tension welded"]) {
      expect(options(name)).not.toContain("Endplate");
    }
  });
});
