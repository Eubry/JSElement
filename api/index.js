/**
 * @file Side-effect-free public API barrel.
 * @module JSElement/api
 * @description Re-exports the runtime and type-only API intended for consumers.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
/**
 * @typedef {import('../element/element_type.js').JsTag} JsTag
 * @typedef {import('../element/element_type.js').JsPanel} JsPanel
 * @typedef {import('../element/element_type.js').JsButton} JsButton
 */
export { ElementAttribute } from '../creator/creator_mgr.js';