import type { EventCollection, DataEvent, DataElement } from '../container/container_mgr.js'
import { EventData, JsEvents } from './event.js';
import type { JsElementType } from '../element/element_type.js';

declare class addEvent {
    constructor(jsObject: JsElementType | null, eventDataOrName: EventData);
    static init(jsObject: JsElementType | null, name: string, event: JsEvents | null): void;
    static exe(jsObject: JsElementType, dta: DataElement, type: keyof EventCollection, dataEv: DataEvent): ((o: Event) => void) | null;
}

export default addEvent;