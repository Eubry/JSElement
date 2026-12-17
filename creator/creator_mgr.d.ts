import type { DataElement } from '../container/container_mgr.js';
import type { JsEvents } from '../event/event.js';
import type { JsElementType } from '../element/element_type.js';

type AttributeCollection = Record<string, unknown>;
type ElementAttributeInput = Partial<ElementAttribute> & AttributeCollection;
/** Represents attributes for a JavaScript element, including its ID, type, tag, attributes, additional elements, events, and event listeners. */
type JsElementData = {
    id?: string,
    type: string,
    tag?: string|null,
    attr?: ElementAttributeInput | ElementAttribute,
    add?: RawJsElementCollection | null,
    event?: JsEvents | null,
    addEventListener?: Record<string, EventListener>
};

/** Represents the class for handling element attributes.*/
declare class ElementAttribute extends Object {
    constructor(dta: AttributeCollection | null | undefined);
    id: {} | undefined;
    name: {} | undefined;
    type: string | undefined;
    className: {} | undefined;
    title: {} | undefined;
    ariaLabel: {} | undefined;
    value: {} | undefined;
    innerText: {} | undefined;
    set: AttributeCollection | null | undefined;
    style: RuleData | null | undefined;
}

/** Represents a raw collection of JavaScript element data, which can be either a collection or an array of data objects.*/
type RawJsElementCollection = Record<string, JsElementData> | JsElementData[];

/** Provides methods to create new HTML elements and set their properties for handling the HTML object.*/
declare class ElementManager {
    constructor(parent: JsElementType, dta: JsElementData);
    /** Method to check and set properties for a JavaScript element based on the provided data.*/
    static chkProperty(jsElement: JsElementType, jsData: DataElement, jsAttribute: JsElementData, subType: string | null, adjustProperty?: Record<string, number> | null): void;
    /** Method to set HTML attributes for an HTML element based on the provided property collection.*/
    static setSet(element: HTMLElement, property: AttributeCollection | null): void;
    /** Method to set HTML attributes into an HTMLElement */
    static setAttr(jsObject: JsElementType | null, attr: ElementAttributeInput | ElementAttribute, adjustProperty?: Record<string, number> | null): void;
}

declare global {
    namespace is {
        function ElementAttribute(object: unknown): object is ElementAttribute;
    }
}

export type {
    JsElementData,
    RawJsElementCollection,
    AttributeCollection,
    ElementAttributeInput
};
export { ElementAttribute }
export default ElementManager;