/** Log downloads use the logs carried by the unified design result, without re-running design. */
import { describe, expect, it } from "vitest";

import { buildLogFileContent } from "../modules/shared/utils/logExport";

describe("buildLogFileContent", () => {
  it("formats the unified result's log rows", () => {
    const logs = [
      { message: "Starting design", type: "info", timestamp: "2026-11-30 10:00:00" },
      { message: "Section too slender", type: "warning", timestamp: "2026-11-30 10:00:01" },
    ];
    expect(buildLogFileContent(logs)).toBe(
      "[INFO] Starting design 2026-11-30 10:00:00\n[WARNING] Section too slender 2026-11-30 10:00:01",
    );
  });

  it("accepts plain string logs and skips empty rows", () => {
    expect(buildLogFileContent(["plain line", null, { type: "info" }, ""])).toBe("plain line");
  });

  it("gives an empty file for empty or unavailable logs", () => {
    expect(buildLogFileContent([])).toBe("");
    expect(buildLogFileContent(undefined)).toBe("");
  });
});
