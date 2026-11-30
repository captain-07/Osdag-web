// @vitest-environment jsdom
/** 3D model exports read the CAD files carried by the design result; no new design is run. */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../datasources/sectionsDataSource", () => ({
  triggerBrowserDownload: vi.fn(),
  parseContentDispositionFilename: vi.fn(() => null),
}));

import { triggerBrowserDownload } from "../datasources/sectionsDataSource";
import {
  downloadCadSectionsAsStl,
  downloadCachedModelByFormat,
} from "../modules/shared/utils/cadExport";

const dataUrl = `data:application/octet-stream;base64,${btoa("solid model")}`;
const message = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };

beforeEach(() => vi.clearAllMocks());

describe("downloadCachedModelByFormat", () => {
  it("uses the design result's cached model data for STL", async () => {
    const done = await downloadCachedModelByFormat({
      cadModelPaths: { Model: dataUrl },
      format: "stl",
      moduleId: "Fin Plate Connection",
      message,
    });

    expect(done).toBe(true);
    expect(triggerBrowserDownload).toHaveBeenCalledTimes(1);
    expect(triggerBrowserDownload.mock.calls[0][1]).toBe("Fin Plate Connection_Model.stl");
    expect(message.error).not.toHaveBeenCalled();
  });

  it("uses a nested BREP from the design result when present", async () => {
    const done = await downloadCachedModelByFormat({
      cadModelPaths: { Model: { brep: dataUrl } },
      format: "brep",
      moduleId: "Fin Plate Connection",
      message,
    });
    expect(done).toBe(true);
    expect(triggerBrowserDownload.mock.calls[0][1]).toBe("Fin Plate Connection_Model.brep");
  });

  it("reports that it cannot use the cache, so the caller can convert the stored BREP", async () => {
    const done = await downloadCachedModelByFormat({
      cadModelPaths: { Model: dataUrl },
      format: "step",
      moduleId: "Fin Plate Connection",
      message,
    });
    expect(done).toBe(false);
    expect(triggerBrowserDownload).not.toHaveBeenCalled();
  });
});

describe("downloadCadSectionsAsStl", () => {
  it("warns and downloads nothing when the design has no CAD files", async () => {
    await downloadCadSectionsAsStl({}, message);
    expect(message.warning).toHaveBeenCalled();
    expect(triggerBrowserDownload).not.toHaveBeenCalled();
  });
});
