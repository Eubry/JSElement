import { default as ContainerManager, DataElement, DataEvent } from './container/container_mgr.js';
import { ElementAttribute } from './creator/creator_mgr.js';
import { JsTag, JsPanel, JsButton } from './element/element_type.js';
import type {
    JsElementCollection,
    JsButtonCollection,
    JsElementType
} from './element/element_type.js';
import { rgba, rgb } from './com/com.js';
import StyleManager from './style/style_mgr.js';

declare global {
    /** Represents the possible types for a CSS rule value. */
    type RuleValue = string | number;
    /** Represents a CSS rule data object. */
    type RuleData = Record<string, RuleValue>;
    /** Represents a collection of CSS rule data objects. */
    type RuleCollection = Record<string, RuleData>;
    /** Maps CSS selectors to rule collections. */
    type SelectorMap = Map<string, RuleCollection>;
    /** Maps CSS rule names to numeric indexes. */
    type RuleMap = Map<string, number>;
    /** Stores CSS rule indexes by selector category. */
    type CSSStyleData = {
        classes: RuleMap;
        ids: RuleMap;
        tags: RuleMap;
        properties: RuleMap;
    };
    /** Stores a CSS stylesheet and its indexed data. */
    type CSSStyleParameters = {
        sheet: CSSStyleSheet;
        data: CSSStyleData;
    };
    /** Callable CSS style accessor. */
    interface CSSStyleMethod {
        (name?: string | RuleCollection, attr?: RuleData):
            CSSStyleMethod | CSSStyleDeclaration | null;
    }

    /** Represents a generic callable. */
    type Callable = (...args: any[]) => unknown;
    /** Event names supported by element event declarations. */
    type EventName =
        | 'abort' | 'afterprint' | 'animationcancel' | 'animationend'
        | 'animationiteration' | 'animationstart' | 'auxclick'
        | 'beforecopy' | 'beforecut' | 'beforeinput' | 'beforematch'
        | 'beforepaste' | 'beforeprint' | 'beforetoggle' | 'beforeunload'
        | 'beforexrselect' | 'blur' | 'cancel' | 'canplay'
        | 'canplaythrough' | 'change' | 'click' | 'close' | 'command'
        | 'contentvisibilityautostatechange' | 'contextlost'
        | 'contextmenu' | 'contextrestored' | 'copy' | 'cuechange'
        | 'cut' | 'dblclick' | 'drag' | 'dragend' | 'dragenter'
        | 'dragleave' | 'dragover' | 'dragstart' | 'drop'
        | 'durationchange' | 'emptied' | 'ended' | 'error' | 'focus'
        | 'formdata' | 'fullscreenchange' | 'fullscreenerror'
        | 'gamepadconnected' | 'gamepaddisconnected'
        | 'gotpointercapture' | 'hashchange' | 'input' | 'invalid'
        | 'keydown' | 'keypress' | 'keyup' | 'languagechange' | 'load'
        | 'loadeddata' | 'loadedmetadata' | 'loadstart'
        | 'lostpointercapture' | 'message' | 'messageerror'
        | 'mousedown' | 'mouseenter' | 'mouseleave' | 'mousemove'
        | 'mouseout' | 'mouseover' | 'mouseup' | 'mousewheel'
        | 'offline' | 'online' | 'pagehide' | 'pageshow' | 'paste'
        | 'pause' | 'play' | 'playing' | 'pointercancel'
        | 'pointerdown' | 'pointerenter' | 'pointerleave'
        | 'pointermove' | 'pointerout' | 'pointerover'
        | 'pointerrawupdate' | 'pointerup' | 'popstate' | 'progress'
        | 'ratechange' | 'rejectionhandled' | 'reset' | 'resize'
        | 'scroll' | 'scrollend' | 'scrollsnapchange'
        | 'scrollsnapchanging' | 'search' | 'securitypolicyviolation'
        | 'seeked' | 'seeking' | 'select' | 'selectionchange'
        | 'selectstart' | 'slotchange' | 'stalled' | 'storage'
        | 'submit' | 'suspend' | 'timeupdate' | 'toggle'
        | 'transitioncancel' | 'transitionend' | 'transitionrun'
        | 'transitionstart' | 'unhandledrejection' | 'unload'
        | 'volumechange' | 'waiting' | 'webkitanimationend'
        | 'webkitanimationiteration' | 'webkitanimationstart'
        | 'webkitfullscreenchange' | 'webkitfullscreenerror'
        | 'webkittransitionend' | 'wheel';

    /** Global type-checking utility namespace. */
    namespace is {
        function a(type: string, object: unknown | Callable): boolean;
        function Html(object: unknown): object is HTMLElement;
        function Boolean(object: unknown): object is boolean;
        function String(object: unknown): object is string;
        function Number(object: unknown): object is number;
        function Array(object: object): object is unknown[];
        function Object(object: unknown): object is object;
        function Map(object: unknown): object is Map<unknown, unknown>;
        function Function(object: unknown): object is Callable;
        function RegExp(object: object): object is RegExp;
        function CSSStyleRule(object: unknown): object is CSSStyleRule;
        function CssPropertyRule(object: unknown): object is CSSPropertyRule;
        function CSSStyleDeclaration(
            object: unknown
        ): object is CSSStyleDeclaration;
        function JsTag(object: unknown): object is JsTag;
        function JsButton(object: unknown): object is JsButton;
        function JsPanel(object: unknown): object is JsPanel;
        function DataElement(object: unknown): object is DataElement;
        function DataEvent(object: unknown): object is DataEvent;
        function ElementAttribute(
            object: unknown
        ): object is ElementAttribute;
    }

    /** Global JSElement composition namespace. */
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

    interface Window {
        is: typeof is;
        Com: typeof Com;
        rgba: typeof rgba;
        rgb: typeof rgb;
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
