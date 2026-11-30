// @vitest-environment jsdom
/** One design per load: the auto-design hook reuses submitDesign and dedupes by load token. */
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useAutoDesign } from "../modules/shared/hooks/useAutoDesign";

const state = {
  inputs: { "Bolt.Diameter": ["20"], module: "Fin Plate Connection" },
  designPrefOverrides: { bolt_hole_type: "Over-sized" },
  selectionStates: { boltDiameterSelect: "Customized" },
  allSelected: { bolt_diameter: false },
  extraState: { selectedOption: "Column Web Beam Web" },
};

const setup = (loadingOptions = false) => {
  const submitDesign = vi.fn();
  const clearDesignResults = vi.fn();
  const moduleData = { boltDiameterList: ["20"], loadingOptions };
  const view = renderHook((props) => useAutoDesign(props), {
    initialProps: { submitDesign, clearDesignResults, moduleData },
  });
  return { ...view, submitDesign, clearDesignResults };
};

describe("useAutoDesign", () => {
  it("submits the loaded state once and clears stale results first", () => {
    const { result, submitDesign, clearDesignResults } = setup();
    act(() => result.current("project:5", state));

    expect(clearDesignResults).toHaveBeenCalledTimes(1);
    expect(submitDesign).toHaveBeenCalledTimes(1);
    expect(submitDesign.mock.calls[0][0]).toEqual({
      inputs: { "Bolt.Diameter": ["20"], module: "Fin Plate Connection", bolt_hole_type: "Over-sized" },
      selectionStates: state.selectionStates,
      allSelected: state.allSelected,
      moduleData: { boltDiameterList: ["20"], loadingOptions: false },
      extraState: state.extraState,
    });
  });

  it("ignores a repeated load token and accepts a different one", () => {
    const { result, submitDesign } = setup();
    act(() => {
      result.current("osi:1", state);
      result.current("osi:1", state);
      result.current("osi:2", state);
    });
    expect(submitDesign).toHaveBeenCalledTimes(2);
  });

  it("does nothing without a state snapshot", () => {
    const { result, submitDesign } = setup();
    act(() => result.current("project:5", undefined));
    expect(submitDesign).not.toHaveBeenCalled();
  });

  it("waits for option lists instead of submitting too early", () => {
    const { result, rerender, submitDesign } = setup(true);
    act(() => result.current("project:5", state));
    expect(submitDesign).not.toHaveBeenCalled();

    rerender({
      submitDesign,
      clearDesignResults: vi.fn(),
      moduleData: { boltDiameterList: ["20"], loadingOptions: false },
    });
    expect(submitDesign).toHaveBeenCalledTimes(1);
  });
});
