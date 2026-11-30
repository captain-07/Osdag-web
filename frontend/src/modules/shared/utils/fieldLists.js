/**
 * The customizable lists of a module, read from its input fields.
 *
 * A field declares a list that can be "All" or "Customized" with `selectionKey` (the state that holds
 * the choice), `modalKey` (the state of its selection dialog) and `dataSource` (the module data list
 * that holds all of its options). From these a module's
 * - `selectionConfig` has one `{ key, inputKey, defaultValue }` entry for each `selectionKey`;
 * - `modalConfig` has one `{ key, inputKey, dataSource }` entry for each `modalKey` (`dataSource` is
 *   null when the options are computed by the field's `getDynamicDataSource`);
 * - `inputKeyToList` maps each such field's key to its `dataSource`.
 *
 * `deriveListKeys` names every module data list the fields read, which is what the module data hook
 * starts empty.
 */

import { FALLBACK_LIST_KEYS } from './fieldOptionUtils';

const declaredFields = (config) =>
  (config.inputSections || []).flatMap((section) => section.fields || []);

/** The `selectionConfig` entries the fields declare. */
export const deriveSelectionConfig = (config) =>
  declaredFields(config)
    .filter((field) => field.selectionKey)
    .map((field) => ({ key: field.selectionKey, inputKey: field.key, defaultValue: 'All' }));

/** The `modalConfig` entries the fields declare. */
export const deriveModalConfig = (config) =>
  declaredFields(config)
    .filter((field) => field.modalKey)
    .map((field) => ({ key: field.modalKey, inputKey: field.key, dataSource: field.dataSource ?? null }));

/**
 * The module data list of each customizable field that names one. A field with `autoFill: false` is
 * left out: its empty "All" is not filled with the whole list.
 */
export const deriveInputKeyToList = (config) =>
  Object.fromEntries(
    declaredFields(config)
      .filter((field) => (field.selectionKey || field.modalKey) && field.dataSource && field.autoFill !== false)
      .map((field) => [field.key, field.dataSource]),
  );

/**
 * The module data lists the fields of a config read: a field's `dataSource`, its `options` when that
 * names a list, and the list its type falls back to (`connectivityList` for a connectivity field).
 */
export const deriveListKeys = (config) => [
  ...new Set(
    declaredFields(config)
      .flatMap((field) => [
        field.dataSource,
        typeof field.options === 'string' ? field.options : null,
        FALLBACK_LIST_KEYS[field.type],
      ])
      .filter(Boolean),
  ),
];

/**
 * Give a module config the `selectionConfig`, `modalConfig` and `inputKeyToList` its fields declare.
 *
 * `extraSelections` lists selections that no field declares but the module still holds state for,
 * as `{ key, inputKey }` entries.
 *
 * @returns the same config object
 */
export function applyFieldLists(config, { extraSelections = [] } = {}) {
  config.selectionConfig = [
    ...deriveSelectionConfig(config),
    ...extraSelections.map((entry) => ({ defaultValue: 'All', ...entry })),
  ];
  config.modalConfig = deriveModalConfig(config);
  config.inputKeyToList = deriveInputKeyToList(config);
  return config;
}
