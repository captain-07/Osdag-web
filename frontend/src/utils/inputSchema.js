/**
 * Typed access to the backend request schemas (`INPUT_SCHEMAS`, generated from the Pydantic
 * `DesignInput` models). The JSDoc below points at `constants/generated/inputSchemas.d.ts`, so an
 * editor completes module ids and key names and flags a key a module does not have. The file stays
 * JavaScript; nothing here is checked at build time.
 */
import { INPUT_SCHEMAS } from "../constants/generated/inputSchemas";

/** @typedef {import("../constants/generated/inputSchemas").ModuleId} ModuleId */
/** @typedef {import("../constants/generated/inputSchemas").FieldKind} FieldKind */
/** @typedef {import("../constants/generated/inputSchemas").InputSchemas} InputSchemas */

/**
 * The request schema of a module: its model name and its required and optional keys with their kinds.
 * Throws for an id the backend has no request model for (Purlin has none yet).
 *
 * @template {ModuleId} M
 * @param {M} moduleId a module's `designType`
 * @returns {InputSchemas[M]}
 */
export const getInputSchema = (moduleId) => {
  const schema = INPUT_SCHEMAS[moduleId];
  if (!schema) throw new Error(`No request schema for module "${moduleId}"`);
  return schema;
};

/**
 * The keys a module's request must carry.
 *
 * @template {ModuleId} M
 * @param {M} moduleId
 * @returns {Array<import("../constants/generated/inputSchemas").RequiredKeys<M>>}
 */
export const requiredKeysOf = (moduleId) => /** @type {any} */ (Object.keys(getInputSchema(moduleId).required));
