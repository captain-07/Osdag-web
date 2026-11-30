// @vitest-environment jsdom
/**
 * The output dock's exports read the unified design result. Saving the outputs CSV uses the
 * `raw_csv` the design task already produced, so it never submits the design again and never
 * asks the service for a second calculation.
 */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { downloadRawOutputsCsv, exportToCSV, submitDesign, warning, designState } = vi.hoisted(() => ({
  downloadRawOutputsCsv: vi.fn(() => ({ success: true })),
  exportToCSV: vi.fn(),
  submitDesign: vi.fn(),
  warning: vi.fn(),
  designState: { rawCsvData: { "Bolt.Diameter": 20, Utilization: 0.72 } },
}));

vi.mock("antd", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, message: { ...actual.message, error: vi.fn(), warning, success: vi.fn() } };
});

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => vi.fn() };
});

vi.mock("../modules/shared/utils/groupedCsvExport", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, downloadRawOutputsCsv };
});

vi.mock("../modules/shared/hooks/useEngineeringService", () => ({
  useEngineeringService: () => ({
    getModuleData: vi.fn(),
    getOutputLayout: vi.fn(),
    getDesignPreferences: vi.fn(),
    exportToCSV,
  }),
}));

vi.mock("../modules/shared/hooks/useModuleData", () => ({ useModuleData: () => ({}) }));
vi.mock("../modules/shared/hooks/useDesignPrefSync", () => ({ useDesignPrefSync: vi.fn() }));
vi.mock("../modules/shared/hooks/useAutoDesign", () => ({ useAutoDesign: vi.fn() }));
vi.mock("../modules/shared/hooks/useDependentData", () => ({ useDependentData: vi.fn() }));
vi.mock("../modules/shared/hooks/useNavigationGuard", () => ({ useNavigationGuard: () => ({}) }));
vi.mock("../modules/shared/hooks/useDesignReport", () => ({ useDesignReport: () => ({}) }));

vi.mock("../modules/shared/hooks/useDesignSubmission", () => ({
  useDesignSubmission: () => ({
    submitDesign,
    cadData: null,
    output: { "Bolt.Diameter": 20 },
    outputLayout: {},
    designSafe: true,
    logs: [],
    rawCsvData: designState.rawCsvData,
    loading: false,
    renderBoolean: true,
    modelKey: 1,
    status: "safe",
    setStatus: vi.fn(),
    resetDesignState: vi.fn(),
    clearDesignResults: vi.fn(),
    screenshotTrigger: false,
    setScreenshotTrigger: vi.fn(),
    loadSavedOutputs: vi.fn(),
    loadOutputs: vi.fn(),
    loadCadModel: vi.fn(),
  }),
}));

vi.mock("../modules/shared/hooks/useModuleForm", () => ({
  useModuleForm: () => ({
    inputs: { bolt_diameter: "20" },
    setInputs: vi.fn(),
    extraState: {},
    setExtraState: vi.fn(),
    selectionStates: {},
    setSelectionStates: vi.fn(),
    allSelected: { bolt: true },
    setAllSelected: vi.fn(),
    selectedItems: {},
    setSelectedItems: vi.fn(),
    modalStates: {},
    modalDynamicSrc: null,
    setModalDynamicSrc: vi.fn(),
    designPrefModalStatus: null,
    setDesignPrefModalStatus: vi.fn(),
    confirmationModal: null,
    setConfirmationModal: vi.fn(),
    displaySaveInputPopup: false,
    saveInputFileName: "",
    designPrefOverrides: {},
    setDesignPrefOverrides: vi.fn(),
    updateModalState: vi.fn(),
    updateSelectionState: vi.fn(),
    updateSelectedItems: vi.fn(),
    toggleAllSelected: vi.fn(),
    resetFormState: vi.fn(),
  }),
}));

import { ModuleContext } from "../context/ModuleState";
import { useEngineeringModule } from "../modules/shared/hooks/useEngineeringModule";

beforeEach(() => vi.clearAllMocks());

const moduleConfig = {
  designType: "Fin Plate Connection",
  cameraKey: "finPlate",
  validateInputs: () => ({ isValid: true }),
  buildSubmissionParams: () => ({ "Bolt.Diameter": ["20"] }),
};

const mount = () => {
  const resetModuleState = vi.fn();
  const view = renderHook(() => useEngineeringModule(moduleConfig), {
    wrapper: ({ children }) => (
      <ModuleContext.Provider
        value={{
          resetModuleState,
          applyStrictLinkedReseed: vi.fn(),
          setLastKnownGoodDesignPrefSnapshot: vi.fn(),
        }}
      >
        {children}
      </ModuleContext.Provider>
    ),
  });
  return { ...view, resetModuleState };
};

describe("useEngineeringModule saveOutput", () => {
  it("downloads the design result's raw outputs without calculating the design again", async () => {
    const view = mount();
    await act(async () => {
      await view.result.current.actions.saveOutput();
    });

    expect(downloadRawOutputsCsv).toHaveBeenCalledTimes(1);
    expect(downloadRawOutputsCsv.mock.calls[0][0]).toMatchObject({
      inputsDict: { "Bolt.Diameter": ["20"] },
      rawCsvData: { "Bolt.Diameter": 20, Utilization: 0.72 },
      filename: "Fin Plate Connection_Outputs.csv",
    });
    expect(submitDesign).not.toHaveBeenCalled();
    expect(exportToCSV).not.toHaveBeenCalled();
  });

  it("warns and downloads nothing when the design result has no outputs", async () => {
    designState.rawCsvData = {};
    const view = mount();
    await act(async () => {
      await view.result.current.actions.saveOutput();
    });

    expect(warning).toHaveBeenCalledWith("No design outputs available. Run the design first.");
    expect(downloadRawOutputsCsv).not.toHaveBeenCalled();
    expect(submitDesign).not.toHaveBeenCalled();
    designState.rawCsvData = { "Bolt.Diameter": 20, Utilization: 0.72 };
  });
});
