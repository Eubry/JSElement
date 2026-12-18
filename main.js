// @ts-check
/**
 * @module main
 * Utility module for handling DOM elements, attributes, and type checking.
 */
import './element/element_type.js';
import ContainerManager from './container/container_mgr.js';
/**
 * @import { DataElement, DataEvent } from './container/container_mgr.js';
 */
//----------------------------------------------------------------------------------------------------------------------
/** Storage element management class. */
Com.Container = ContainerManager;
/** Checks if the given object is a DataElement. @param {unknown} object @returns {object is DataElement} */
is.DataElement=object=>is.a("DataElement",object);
/** Checks if the given object is a DataEvent. @param {unknown} object @returns {object is DataEvent} */
is.DataEvent=object=>is.a("DataEvent",object);
