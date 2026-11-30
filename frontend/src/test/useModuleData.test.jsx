// @vitest-environment jsdom
/**
 * `useModuleData`: the option lists of a module page. The lists it starts empty are the ones the
 * module's input fields read (there is no global list of names), what the options endpoint sends is
 * kept as it is, and a custom section added in the session joins its lists.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { notifyCustomSectionAdded, useModuleData } from "../modules/shared/hooks/useModuleData";
import { deriveListKeys } from "../modules/shared/utils/fieldLists";
import { MODULES } from "./cases";
import { LISTS } from "./cases/shared";

const config = {
  designType: "Test Module",
  inputSections: [
    {
      fields: [
        { key: "bolt_diameter", type: "select", dataSource: "boltDiameterList" },
        { key: "material", type: "select", options: "materialList" },
        { key: "connectivity", type: "connectivitySelect" },
        { key: "type", type: "select", options: ["A", "B"] },
      ],
    },
  ],
};

const outputLayout = () => Promise.resolve({ success: false });

const render = (getModuleData, moduleConfig = config) =>
  renderHook(() => useModuleData(getModuleData, outputLayout, moduleConfig));

/** The module data without the loading flag and the output layout. */
const listsOf = (data) => Object.fromEntries(Object.entries(data).filter(([, value]) => Array.isArray(value)));

describe("useModuleData", () => {
  it("starts with an empty list for each list the fields read, and no other", async () => {
    const view = render(() => new Promise(() => {}));
    expect(view.result.current.loadingOptions).toBe(true);
    expect(view.result.current.emptyOutputLayout).toBeNull();
    expect(listsOf(view.result.current)).toEqual({ boltDiameterList: [], materialList: [], connectivityList: [] });
  });

  it("asks for the options of the module's design type", async () => {
    const getModuleData = vi.fn().mockResolvedValue({ success: true, data: {} });
    render(getModuleData);
    await waitFor(() => expect(getModuleData).toHaveBeenCalledWith("Test Module"));
  });

  it("keeps what the endpoint sends and fills in an empty list for a list it leaves out", async () => {
    const data = { boltDiameterList: ["12", "16"], materialList: null, designMethodList: ["Limit State Design"] };
    const view = render(() => Promise.resolve({ success: true, data }));
    await waitFor(() => expect(view.result.current.loadingOptions).toBe(false));
    expect(view.result.current.boltDiameterList).toEqual(["12", "16"]);
    expect(view.result.current.materialList).toEqual([]);
    expect(view.result.current.connectivityList).toEqual([]);
    expect(view.result.current.designMethodList).toEqual(["Limit State Design"]);
  });

  it("keeps the empty lists when the options cannot be loaded", async () => {
    const view = render(() => Promise.resolve({ success: false, error: "no" }));
    await waitFor(() => expect(view.result.current.loadingOptions).toBe(false));
    expect(view.result.current.boltDiameterList).toEqual([]);
  });

  it("adds a custom section to the lists it belongs to", async () => {
    const view = render(() => Promise.resolve({ success: true, data: { beamList: ["MB 300"] } }));
    await waitFor(() => expect(view.result.current.loadingOptions).toBe(false));
    act(() => notifyCustomSectionAdded({ table: "Beams", designation: "My Beam" }));
    expect(view.result.current.beamList).toEqual(["MB 300", "My Beam"]);
    expect(view.result.current.sectionDesignation).toEqual(["My Beam"]);
  });

  describe("on the modules", () => {
    it.each(MODULES.map((module) => [module.name, module.config]))("%s starts with the lists its fields read", (_name, moduleConfig) => {
      const view = render(() => new Promise(() => {}), moduleConfig);
      const lists = listsOf(view.result.current);
      expect(Object.keys(lists).sort()).toEqual([...deriveListKeys(moduleConfig)].sort());
      for (const list of Object.values(lists)) expect(list).toEqual([]);
    });

    it("gives the form every list a case reads when the endpoint sends the sample lists", async () => {
      const [{ config: finPlate }] = MODULES;
      const view = render(() => Promise.resolve({ success: true, data: LISTS }), finPlate);
      await waitFor(() => expect(view.result.current.loadingOptions).toBe(false));
      for (const key of deriveListKeys(finPlate)) expect(view.result.current[key]).toEqual(LISTS[key]);
    });
  });
});
