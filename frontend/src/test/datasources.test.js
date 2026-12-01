// @vitest-environment jsdom
/**
 * The frontend's calls to the backend: which files make them, where the paths are spelled out, and
 * the paths themselves (the contract with the backend routes, so a move of a call cannot change one).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import process from "node:process";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import * as catalogDataSource from "../datasources/catalogDataSource";
import * as modulesDataSource from "../datasources/modulesDataSource";
import * as sectionsDataSource from "../datasources/sectionsDataSource";
import * as userDataSource from "../datasources/userDataSource";
import {
  AUTH,
  CAD,
  CATALOG,
  COMPANY_LOGO,
  DESIGN_PREFERENCES,
  MATERIALS,
  MODULES,
  OSI,
  PROJECTS,
  REPORTS,
  SECTIONS,
  TASKS,
} from "../datasources/endpoints";

// Vitest runs from the frontend folder.
const SRC = join(process.cwd(), "src");
const DATASOURCES = join(SRC, "datasources");

const sourceFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "test" ? [] : sourceFiles(path);
    return /\.(js|jsx)$/.test(name) ? [path] : [];
  });

describe("datasource files", () => {
  it("are the endpoint paths and one file for each kind of call", () => {
    expect(readdirSync(DATASOURCES).sort()).toEqual([
      "catalogDataSource.js",
      "endpoints.js",
      "modulesDataSource.js",
      "sectionsDataSource.js",
      "userDataSource.js",
    ]);
  });

  it("export no name twice", () => {
    const owners = {};
    const files = { catalogDataSource, modulesDataSource, sectionsDataSource, userDataSource };
    for (const [file, exported] of Object.entries(files)) {
      for (const name of Object.keys(exported)) (owners[name] ??= []).push(file);
    }
    expect(Object.entries(owners).filter(([, list]) => list.length > 1)).toEqual([]);
    expect(Object.keys(owners).length).toBeGreaterThan(25);
  });

  it("make every call through the one api client, not through fetch", () => {
    for (const file of readdirSync(DATASOURCES).filter((name) => name.endsWith("DataSource.js"))) {
      expect(readFileSync(join(DATASOURCES, file), "utf8"), file).not.toMatch(/\bfetch\(/);
    }
  });
});

describe("endpoint paths", () => {
  it("are spelled out only in endpoints.js", () => {
    // Header.jsx imports an .osi file with a plain fetch of the page's own origin; it is not an apiClient call.
    const allowed = new Map([["homepage/components/Header.jsx", ["/api/open-osi/"]]]);
    const found = [];
    for (const path of sourceFiles(SRC)) {
      const name = relative(SRC, path).replaceAll("\\", "/");
      if (name === "datasources/endpoints.js") continue;
      const source = readFileSync(path, "utf8");
      for (const [literal] of source.matchAll(/["'`]\/?api\/[^"'`]*/g)) {
        const text = literal.slice(1);
        if (!(allowed.get(name) || []).includes(text)) found.push(`${name}: ${text}`);
      }
    }
    expect(found).toEqual([]);
  });

  it("are the routes of the backend", () => {
    expect({
      projects: [PROJECTS.list, PROJECTS.create, PROJECTS.detail(7), PROJECTS.osi(7)],
      osi: [OSI.saveFromInputs, OSI.openUpload],
      reports: [REPORTS.customize],
      modules: [MODULES.options("a/b"), MODULES.outputLayout("a/b"), MODULES.design("a/b"), MODULES.reportGenerateInitial("a/b")],
      cad: [CAD.download, CAD.export],
      materials: [MATERIALS.customMaterial, MATERIALS.detail(3)],
      designPreferences: [DESIGN_PREFERENCES.list, DESIGN_PREFERENCES.defaults, DESIGN_PREFERENCES.sync],
      sections: Object.values(SECTIONS),
      auth: Object.values(AUTH),
      companyLogo: [COMPANY_LOGO.upload],
      tasks: [TASKS.detail("t1")],
    }).toEqual({
      projects: ["api/projects/", "api/projects/", "api/projects/7/", "api/projects/7/osi"],
      osi: ["api/save-osi-from-inputs/", "api/open-osi/"],
      reports: ["api/report/customize/"],
      modules: [
        "api/modules/a/b/options/",
        "api/modules/a/b/output-layout/",
        "api/modules/a/b/design/",
        "api/modules/a/b/report/generate-initial/",
      ],
      cad: ["api/design/downloadCad/", "api/design/exportCad"],
      materials: ["api/materialDetails/", "api/materialDetails/3/"],
      designPreferences: ["api/design-preferences/", "api/design-preferences/defaults/", "api/design-preferences/sync/"],
      sections: [
        "api/sections/template/",
        "api/sections/catalog-export/",
        "api/sections/import/",
        "api/sections/custom/",
        "api/sections/custom/all/",
        "api/sections/custom/",
      ],
      auth: ["api/auth/firebase-login/", "api/auth/delete-account/", "api/auth/export-data/", "api/auth/my-data/"],
      companyLogo: ["api/company-logo/"],
      tasks: ["api/tasks/t1/"],
    });
  });

  it("build the public catalog paths from the names", () => {
    expect(CATALOG.root).toBe("osdag-web/");
    expect(CATALOG.designTypes("Shear")).toBe("osdag-web/Shear");
    expect(CATALOG.subDesignTypes("Shear", "Fin_Plate")).toBe("osdag-web/Shear/fin-plate");
    expect(CATALOG.leafDesignType("Shear", "Fin_Plate", "Column_Flange")).toBe("osdag-web/Shear/fin-plate/column-flange");
  });
});
