import { useEffect, useState, useMemo } from "react";
import { deriveListKeys } from "../utils/fieldLists";

const CUSTOM_SECTION_EVENT = "osdag:custom-section-added";

const SECTION_TABLE_TO_LIST_KEYS = {
  Columns: ["columnList", "sectionDesignation"],
  Beams: ["beamList", "sectionDesignation"],
  Angles: ["angleList", "topAngleList"],
  Channels: ["channelList"],
};

const appendUnique = (list = [], value) => {
  if (!value) return list || [];
  const safeList = Array.isArray(list) ? list : [];
  const stringValue = String(value);
  if (safeList.some((item) => String(item) === stringValue)) return safeList;
  return [...safeList, value];
};

const mergeLocalCustomSections = (data, localCustomSections) => {
  const next = { ...data };
  Object.entries(localCustomSections || {}).forEach(([table, designations]) => {
    const listKeys = SECTION_TABLE_TO_LIST_KEYS[table] || [];
    listKeys.forEach((key) => {
      designations.forEach((designation) => {
        next[key] = appendUnique(next[key], designation);
      });
    });
  });
  return next;
};

/**
 * The module data as it is before the options arrive and when one list is missing from them: an
 * empty list for each list the module's fields read.
 */
const emptyLists = (listKeys) => Object.fromEntries(listKeys.map((key) => [key, []]));

/**
 * Data layer for engineering modules.
 * Fetches the dropdown/static lists of a module. The module data holds everything the options
 * endpoint sends, and an empty list for each list the module's input fields read that it does not send.
 */
export const useModuleData = (getModuleData, getOutputLayout, moduleConfig, optionsRefetchKey = 0) => {
  const designType = moduleConfig?.designType;
  const listKeys = useMemo(() => deriveListKeys(moduleConfig || {}), [moduleConfig]);
  const [baseModuleData, setBaseModuleData] = useState(() => emptyLists(listKeys));
  const [localCustomSections, setLocalCustomSections] = useState({});
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [emptyOutputLayout, setEmptyOutputLayout] = useState(null);

  useEffect(() => {
    const handleCustomSectionAdded = (event) => {
      const { table, designation } = event.detail || {};
      if (!table || !designation || !SECTION_TABLE_TO_LIST_KEYS[table]) return;
      setLocalCustomSections((prev) => ({
        ...prev,
        [table]: appendUnique(prev[table], designation),
      }));
    };

    window.addEventListener(CUSTOM_SECTION_EVENT, handleCustomSectionAdded);
    return () => window.removeEventListener(CUSTOM_SECTION_EVENT, handleCustomSectionAdded);
  }, []);

  useEffect(() => {
    const loadModuleData = async () => {
      if (!designType) return;
      setLoadingOptions(true);
      try {
        const result = await getModuleData(designType);
        if (result && result.success && result.data) {
          const data = result.data || {};
          const next = { ...data };
          listKeys.forEach((key) => {
            next[key] = data[key] ?? [];
          });
          setBaseModuleData(next);
        }
      } catch (error) {
        console.error("Failed to load module data:", error);
      } finally {
        setLoadingOptions(false);
      }
    };

    loadModuleData();
  }, [designType, listKeys, getModuleData, optionsRefetchKey]);

  // The output dock as it stands before a design. It does not change with the options.
  useEffect(() => {
    if (!designType) return undefined;
    let cancelled = false;
    setEmptyOutputLayout(null);
    getOutputLayout(designType)
      .then((result) => {
        if (!cancelled && result?.success) setEmptyOutputLayout(result.data);
      })
      .catch((error) => console.error("Failed to load the output layout:", error));
    return () => {
      cancelled = true;
    };
  }, [designType, getOutputLayout]);

  const mergedOptions = useMemo(() => {
    return {
      ...mergeLocalCustomSections(baseModuleData, localCustomSections),
      loadingOptions,
      emptyOutputLayout,
    };
  }, [baseModuleData, localCustomSections, loadingOptions, emptyOutputLayout]);

  return mergedOptions;
};

export const notifyCustomSectionAdded = ({ table, designation }) => {
  window.dispatchEvent(
    new CustomEvent(CUSTOM_SECTION_EVENT, {
      detail: { table, designation },
    })
  );
};
