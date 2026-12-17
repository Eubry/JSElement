/** Represents the function signature for handling events associated with JavaScript elements. */
type EventFunction = (jsObject: JsElementType, dataContainer: object, event: Event, eventName: string) => void;
/** Represents a collection of events associated with JavaScript elements. */
type EventCollection = Record<EventName, EventFunction | string>;
/** Represents a mapping of event names to their corresponding event functions. */
type EventFunctionMap = Map<string, Partial<EventCollection>> | null;

import type { JsBase } from '../element/element.js';
import type {
	JsElementType,
	JsElementCollection,
	JsButtonCollection
} from '../element/element_type.js';
import EventElement from '../event/event.js';
import EventAction from '../event/eventaction.js';
import type StyleManager from '../style/style_mgr.js';

/** Represents the auxiliary data for an event, including current and previous states, a log, and associated data.*/
declare class DataEventAttribute {
    current: string | null;
    previous: string | null;
    log: Record<string, number> | null;
    data: EventFunctionMap;
}
/** Represents the data event interface, which extends the auxiliary data event with methods to set and clear event data.*/
declare class DataEvent extends DataEventAttribute {
    setData(): NonNullable<EventFunctionMap>;
    clear(): void;
}

/** Data element attributes for the JsBase elements */
declare class DataElementAttribute {
	/** The event controller associated with this element. */
	object: EventElement | EventAction | null;
	/** The identifier of this data element. */
	idn: string | null;
	/** The type of this data element. */
	type: string;
	/** The subtype of this data element. */
	subtype: string | null;
	/** The HTML element associated with this data element. */
	element: HTMLElement | undefined | null;
	/** The data associated with this data element. */
	data: object | null;
	/** The parent element of this data element. */
	parent: JsElementType | null;
	/** The child elements associated with this data element. */
	child: JsElementCollection | HTMLCollection | null;
	/** The button elements associated with this data element. */
	button: JsButtonCollection | null;
	/** The event data associated with this data element. */
	event: DataEvent | null;
}
/** Represents a data element, which extends the data element attributes with methods to set data and events. */
declare class DataElement extends DataElementAttribute {
    setData(): object;
    setEvent(): DataEvent;
}
/** Represents a storage tool for managing JsBase elements and their associated data and events. */
declare class StrgTool{
	get CSSStyle(): Map<StyleManager, CSSStyleParameters>;
	get Event(): Map<EventElement | EventAction, JsElementType>;
	
    add(element: JsBase): DataElement;
    element(element: JsBase | null): HTMLElement | null;
    data(element: JsBase | null): DataElement | null;
    event(element: JsBase): DataEvent | null;
    del(element: JsBase): boolean;
}
/** Represents a storage element, which extends the storage tool with additional capabilities. */
declare class ContainerManager extends StrgTool {}

declare global {
	namespace Com {
		const Container: typeof ContainerManager;
	}
	namespace is {
		function DataElement(object: unknown): object is DataElement;
		function DataEvent(object: unknown): object is DataEvent;
	}
}

/** Storage element manager. */
export declare const strgElem: ContainerManager;
export default ContainerManager;
export { DataEvent, DataElement };
export type { EventFunction, EventFunctionMap, EventCollection };