import type { ElementAttributeInput } from '../creator/creator_mgr.js';
import { EventCollection } from '../container/container_mgr.js';
import type { JsElementType } from '../element/element_type.js';

/** Represents the possible events for a JavaScript element.*/
type JsEvents = Partial<EventCollection> | string | null;
/** Represents the data associated with an event, including its name and the event itself.*/
type EventData = { name: string; event: JsEvents } | string | null;

/** Provides the base functionality for event handling and attribute management of JsElements.*/
declare class EventElement {
    constructor(jsObject: JsElementType);
    /** Setter for the event data. Sets an event for the JsElement.*/
    set event(dta: EventData);
    /** Setter for the attribute data. Sets the attributes for the JsElement.*/
    set attr(attrCollection: ElementAttributeInput);

    /** Adds an event listener to the JsElement.*/
    eventListener(type: string, listener: EventListener, options?: boolean | AddEventListenerOptions): void;
    /** Removes an event listener from the JsElement.*/
    removeEventListener(type: string, listener: EventListener, options?: boolean | EventListenerOptions): void;
}
export type { EventData, JsEvents }
export default EventElement;