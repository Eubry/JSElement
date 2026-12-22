/**
 * @file Public JSElement entry point.
 * @module JSElement/main
 * @description Installs the global API and re-exports the supported module API.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
// @ts-check
import './com/com.js';
import ContainerManager from './container/container_mgr.js';
import StyleManager from './style/style_mgr.js';
import { JsTag, JsPanel, JsButton } from './element/element_type.js';
export * from './api/index.js';
/**
 * @import { DataElement, DataEvent } from './container/container_mgr.js';
 * @import { ElementAttribute } from './creator/creator_mgr.js';
 */
/** Container manager class. Provides access to container-related functionality. */
Com.Container = ContainerManager;
/** Style manager instance. */
Com.Style = new StyleManager();
/** 
 * JsTag representing the body element.
 * @example
 * body.add({container:{id:'container', type:'div', attr:{className:'m_container'}}});
 * const wstd = (body.c?.container)??null;
 */
Com.Body = new JsTag(document.body);

/** JS Element types. */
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
