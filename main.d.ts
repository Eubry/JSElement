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
    interface IsGlobal {
        JsTag(object: unknown): object is JsTag;
        JsButton(object: unknown): object is JsButton;
        JsPanel(object: unknown): object is JsPanel;
        DataElement(object: unknown): object is DataElement;
        DataEvent(object: unknown): object is DataEvent;
        ElementAttribute(object: unknown): object is ElementAttribute;
    }

    namespace Com {
        const Container: typeof ContainerManager;
        const Style: StyleManager;
        const body: JsTag;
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

export * from './api/index.js';
