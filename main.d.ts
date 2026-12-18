import './com/com.js';
import { default as ContainerManager, DataElement, DataEvent } from './container/container_mgr.js';
import { ElementAttribute } from './creator/creator_mgr.js';
import { JsTag, JsPanel, JsButton } from './element/element_type.js';
import type {
    JsElementCollection,
    JsButtonCollection,
    JsElementType
} from './element/element_type.js';
import StyleManager from './style/style_mgr.js';

declare global {
    /** Library-specific type-checking extensions. */
    interface IsGlobal {
        /** Checks whether a value is a JsTag. */
        JsTag(object: unknown): object is JsTag;
        /** Checks whether a value is a JsButton. */
        JsButton(object: unknown): object is JsButton;
        /** Checks whether a value is a JsPanel. */
        JsPanel(object: unknown): object is JsPanel;
        /** Checks whether a value is a DataElement. */
        DataElement(object: unknown): object is DataElement;
        /** Checks whether a value is a DataEvent. */
        DataEvent(object: unknown): object is DataEvent;
        /** Checks whether a value is an ElementAttribute. */
        ElementAttribute(object: unknown): object is ElementAttribute;
    }

    /** Library-specific JSElement composition members. */
    namespace Com {
        /** Container manager constructor. */
        const Container: typeof ContainerManager;
        /** Main style manager instance. */
        const Style: StyleManager;
        /** Main document body wrapper. */
        const body: JsTag;
        /** Available JSElement constructors. */
        const Element: {
            JsTag: typeof JsTag;
            JsPanel: typeof JsPanel;
            JsButton: typeof JsButton;
        };
        namespace type {
            export type {
                JsElementCollection,
                JsButtonCollection,
                JsElementType,
                JsTag,
                JsPanel,
                JsButton
            };
        }
    }
}

export {
    ContainerManager,
    StyleManager,
    JsTag,
    JsPanel,
    JsButton,
    ElementAttribute
};
export type { JsElementCollection, JsButtonCollection, JsElementType };
