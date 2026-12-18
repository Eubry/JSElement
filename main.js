// @ts-check
/**
 * @module main
 * Utility module for handling DOM elements, attributes, and type checking.
 */
import { Is, com, rgba, rgb } from './com/com.js';
import { JsTag, JsPanel, JsButton } from './element/element_type.js';
import ContainerManager from './container/container_mgr.js';
import StyleManager from './style/style_mgr.js';
import { ElementAttribute } from './creator/creator_mgr.js';
/**
 * @import { DataElement, DataEvent } from './container/container_mgr.js';
 */
//----------------------------------------------------------------------------------------------------------------------
window.rgba = rgba;
window.rgb = rgb;
window.is = /** @type {typeof window.is} */ (/** @type {unknown} */ (Is));
window.Com = /** @type {typeof window.Com} */ (/** @type {unknown} */ (com));

/** Storage element management class. */
Com.Container = ContainerManager;
/** Main style manager object. */
Com.Style = new StyleManager();
/** Main body element. */
Com.body = new JsTag(document.body);
Com.Element = { JsTag, JsPanel, JsButton };

/** Checks if the given object is a JsTag. @param {unknown} object @returns {object is JsTag} */
is.JsTag=object=>is.a("JsTag",object);
/** Checks if the given object is a JsButton. @param {unknown} object @returns {object is JsButton} */
is.JsButton=object=>is.a("JsButton",object);
/** Checks if the given object is a JsPanel. @param {unknown} object @returns {object is JsPanel} */
is.JsPanel=object=>is.a("JsPanel",object);
/** Checks if the given object is a DataElement. @param {unknown} object @returns {object is DataElement} */
is.DataElement=object=>is.a("DataElement",object);
/** Checks if the given object is a DataEvent. @param {unknown} object @returns {object is DataEvent} */
is.DataEvent=object=>is.a("DataEvent",object);
/** Checks if the given object is an ElementAttribute. @param {unknown} object @returns {object is ElementAttribute} */
is.ElementAttribute=object=>is.a("ElementAttribute",object);

export { ContainerManager, StyleManager, JsTag, JsPanel, JsButton, ElementAttribute };
