import { JsElementAttributeCollection } from '../creator/creator_mgr.js';
import EventElement from '../event/event.js';
import type {
    JsElementType,
    JsElementCollection,
    JsButtonCollection
} from './element_type.js';

/** Represents a generic JavaScript element in the DOM.*/
declare class JsBase {
    /** Gets the parent element of this JsElement. */
    get parent(): JsElementType | null;
    /** Gets the type of this JsElement. */
    get type(): string | null;
    /** Gets the subtype of this JsElement. */
    get subtype(): string | null;
    /** Deletes this JsElement from the DOM. */
    del(): boolean;
}

/** Represents a container for JsElement instances. */
declare class JsContainer extends JsBase {
    /** Adds a new child element to this container. */
    add(element: JsElementAttributeCollection): void;
    /** Gets the collection of child elements in this container. */
    readonly c: JsElementCollection | null;
    /** Gets the collection of buttons in this container. */
    readonly btn: JsButtonCollection | null;
    /** Gets the body element of this container. */
    readonly body: HTMLElement | null;
    /** Gets the event element associated with this container. */
    readonly set: EventElement;
}