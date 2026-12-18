import { default as ContainerManager, DataElement, DataEvent } from './container/container_mgr.js';
export type { JsTag, JsPanel, JsButton } from './element/element_type.js';
export type { JsElementCollection, JsButtonCollection, JsElementType} from './element/element_type.js';

declare global {
    namespace Com {
        const Container: typeof ContainerManager;
    }
    namespace is {
        function DataElement(object: unknown): object is DataElement;
        function DataEvent(object: unknown): object is DataEvent;
    }
}