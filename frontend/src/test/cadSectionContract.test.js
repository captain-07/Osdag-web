/**
 * `cadOptions` is the viewer's button list; the backend's `SECTION_MAPPINGS` is the list of
 * parts the design task builds. A view that maps to a part the task never builds shows
 * nothing, so the two lists are checked together here.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { MODULES as REGISTRY, loadModuleConfigs } from "../modules/registry";
import { DEFAULT_VIEW_MAPPINGS } from "../modules/shared/components/cad/config/viewMappings";

const BACKEND = fileURLToPath(new URL("../../../backend/apps", import.meta.url));
const CAD_HELPERS = join(BACKEND, "core", "utils", "cad_helpers.py");
const MODULES_DIR = join(BACKEND, "modules");

/** Every section list in the backend's SECTION_MAPPINGS, keyed family -> slug -> parts. */
function sectionMappings() {
  const source = readFileSync(CAD_HELPERS, "utf8");
  const block = source.match(/SECTION_MAPPINGS\s*=\s*\{([\s\S]*?)\n\}/)[1];
  const lists = {};
  let family = null;
  for (const line of block.split("\n")) {
    const opened = line.match(/^\s*["']([^"']+)["']:\s*\{\s*$/);
    if (opened) {
      family = opened[1];
      lists[family] = {};
      continue;
    }
    const entry = line.match(/^\s*["']([^"']+)["']:\s*\[([^\]]*)\]/);
    if (!family || !entry) continue;
    lists[family][entry[1]] = [...entry[2].matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
  }
  return lists;
}

const SECTIONS = sectionMappings();

/** True when the family's adapters write a `.parts.json` beside the merged Model. */
function writesPartsManifest(family) {
  const root = join(MODULES_DIR, family.replaceAll("-", "_"));
  const scan = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      if (entry.name === "__pycache__") return [];
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return scan(path);
      const source = entry.name.endsWith(".py") ? readFileSync(path, "utf8") : "";
      return source.includes(".parts.json") ? [path] : [];
    });
  return scan(root).length > 0;
}

/**
 * The same part under different module vocabularies, so a view may name any of them and
 * still be satisfied by the name the module actually builds.
 */
const SAME_PART = [
  ["Bolt", "Bolts"],
  ["Weld", "Welds"],
  [
    "Connector",
    "Plate",
    "CoverPlate",
    "Cover Plate",
    "EndPlate",
    "Endplate",
    "CleatAngle",
    "cleatAngle",
    "SeatedAngle",
  ],
  ["Stiffeners", "Stiffener"],
];

const aliasesOf = (part) =>
  SAME_PART.find((group) => group.some((name) => name.toLowerCase() === part.toLowerCase())) || [part];

// The Model manifest delivers these loose parts, so they need not be in the build list.
const MANIFEST_FASTENERS = new Set(["Bolt", "Bolts", "Weld", "Welds"]);

describe("CAD view and build-list contract", () => {
  it.each(REGISTRY.map((module) => [module.id, module]))(
    "%s builds every part its views show",
    async (_id, module) => {
      const { moduleConfig } = await loadModuleConfigs(module.id);
      const [family, submodule] = module.apiSlug.split("/");
      const slug = (submodule || family).replaceAll("_", "-");
      const build = SECTIONS[family]?.[slug];
      expect(build, `${family}/${slug} has no build list`).toBeTruthy();

      const mappings = moduleConfig.viewMappings || DEFAULT_VIEW_MAPPINGS;
      const hasManifest = writesPartsManifest(family);
      for (const view of moduleConfig.cadOptions) {
        if (view === "Model") continue;
        const parts = mappings[view];
        expect(Array.isArray(parts), `${family}/${slug}: ${view} has no view mapping`).toBe(true);
        for (const part of parts) {
          const built = aliasesOf(part).some((name) => build.includes(name));
          const fromManifest = hasManifest && MANIFEST_FASTENERS.has(part);
          expect(
            built || fromManifest,
            `${family}/${slug}: the ${view} view shows ${part}, which the task does not build`,
          ).toBe(true);
        }
      }
    },
  );
});
