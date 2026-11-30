import { useCallback, useEffect, useRef } from "react";

/**
 * Runs the existing design submission once per load operation.
 *
 * `token` identifies the load (a project id, an .osi file load counter or a prefill key),
 * so repeated renders and StrictMode effects cannot submit the same load twice. The state
 * snapshot comes from the loader, not from component state, so no React commit or timeout
 * is needed before submitting.
 */
export const useAutoDesign = ({ submitDesign, clearDesignResults, moduleData }) => {
  const handledTokenRef = useRef(null);
  const pendingRef = useRef(null);

  const runAutoDesign = useCallback((token, state) => {
    if (!token || !state || handledTokenRef.current === token) return;
    if (moduleData?.loadingOptions) {
      pendingRef.current = { token, state };
      return;
    }
    handledTokenRef.current = token;
    clearDesignResults?.();
    submitDesign({
      inputs: { ...(state.inputs || {}), ...(state.designPrefOverrides || {}) },
      selectionStates: state.selectionStates,
      allSelected: state.allSelected,
      moduleData,
      extraState: state.extraState,
    });
  }, [moduleData, clearDesignResults, submitDesign]);

  useEffect(() => {
    if (moduleData?.loadingOptions || !pendingRef.current) return;
    const pending = pendingRef.current;
    pendingRef.current = null;
    runAutoDesign(pending.token, pending.state);
  }, [moduleData?.loadingOptions, runAutoDesign]);

  return runAutoDesign;
};
