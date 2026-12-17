import EventElement from './event.js';
import type { JsElementType } from '../element/element_type.js';

/** Provides methods to manipulate the state of a JsElement (enable, disable, loading, dummy).*/
declare class EventAction extends EventElement{
    constructor(jsObject: JsElementType);
    /** Enables the JsElement.*/
    Enabled(): boolean;
    /** Disables the JsElement.*/
    Disabled(): boolean;
    /** Sets the JsElement to a loading state.*/
    Loading(): boolean;
    /** Sets the JsElement to a dummy state.*/
    Dummy(): boolean;
} 
export default EventAction;