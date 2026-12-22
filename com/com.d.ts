/**
 * @file Global utility providers and color helpers.
 * @module JSElement/com
 * @description Defines the base `is`, `Com`, `rgb`, and `rgba` globals.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
/**
 * Provides the runtime type guards exposed through the global `is` object.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 * @example
 * is.Number(12);
 * is.Number("Hello");
 */
declare class IsProvider {
    /**
     * Checks whether a value is of the specified type.
     *
     * @static
     * @param {string} type
     * @param {unknown | Callable} object
     * @returns {boolean}
     */
    static a(type: string, object: unknown | Callable): boolean;
    /** Checks whether a value is an HTML element. @param {unknown} object @returns {object is HTMLElement} */ static Html(object: unknown): object is HTMLElement;
    /** Checks whether a value is a boolean @param {unknown} object @returns {object is Boolean} */ static Boolean(object: unknown): object is boolean;
    /** Checks whether a value is a string @param {unknown} object @returns {object is String} */ static String(object: unknown): object is string;
    /** Checks whether a value is a number @param {unknown} object @returns {object is Number} */ static Number(object: unknown): object is number;
    /** Checks whether a value is an array @param {object} object @returns {object is Array<*>} */ static Array(object: object): object is Array<any>;
    /** Checks whether a value is an object @param {unknown} object @returns {object is object} */ static Object(object: unknown): object is object;
    /** Checks whether a value is a Map @param {unknown} object @returns {object is Map<*,*>} */ static Map(object: unknown): object is Map<any, any>;
    /** Checks whether a value is a function @param {unknown} object @returns {object is Callable} */ static Function(object: unknown): object is Callable;
    /** Checks whether a value is a regular expression @param {object} object @returns {object is RegExp} */ static RegExp(object: object): object is RegExp;
    /** Checks whether a value is a CSS style rule @param {unknown} object @returns {object is CSSStyleRule} */ static CSSStyleRule(object: unknown): object is CSSStyleRule;
    /** Checks whether a value is a CSS property rule. @param {unknown} object @returns {object is CSSPropertyRule} */ static CssPropertyRule(object: unknown): object is CSSPropertyRule;
    /** Checks whether a value is a CSS style declaration. @param {unknown} object @returns {object is CSSStyleDeclaration} */ static CSSStyleDeclaration(object: unknown): object is CSSStyleDeclaration;
}
/**
 * Provides the base object extended with JSElement global members.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
declare class ComProvider {
}
/**
 * Returns a CSS color string in the RGBA format.
 * @param {number} r - The red component (0-255).
 * @param {number} g - The green component (0-255).
 * @param {number} b - The blue component (0-255).
 * @param {number} a - The alpha component (0-1).
 * @returns {string} The CSS RGBA color string.
 */
export function rgba(r: number, g: number, b: number, a?: number): string;
/**
 * Returns a CSS color string in the RGB format.
 * @param {number} r - The red component (0-255).
 * @param {number} g - The green component (0-255).
 * @param {number} b - The blue component (0-255).
 * @returns {string} The CSS RGB color string.
 */
export function rgb(r: number, g: number, b: number): string;
export { IsProvider as Is, ComProvider as Com };

declare global {
    type RuleValue = string | number;
    type RuleData = Record<string, RuleValue>;
    type RuleCollection = Record<string, RuleData>;
    type SelectorMap = Map<string, RuleCollection>;
    type RuleMap = Map<string, number>;
    type CSSStyleData = {
        classes: RuleMap;
        ids: RuleMap;
        tags: RuleMap;
        properties: RuleMap;
    };
    type CSSStyleParameters = {
        sheet: CSSStyleSheet;
        data: CSSStyleData;
    };
    interface CSSStyleMethod {
        (name?: string | RuleCollection, attr?: RuleData):
            CSSStyleMethod | CSSStyleDeclaration | null;
    }

    type Callable = (...args: any[]) => unknown;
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

    interface IsGlobal {}
    var is: typeof import('./com.js').Is & IsGlobal;
    // class is extends IsProvider {}
    class Com extends ComProvider {}

    interface Window {
        /** Global type-checking utility. */
        // is: typeof is;
        is: typeof import('./com.js').Is & IsGlobal;
        /** Global JSElement composition API. */
        Com: typeof Com;
        /** Creates an RGBA color string. */
        rgba: typeof rgba;
        /** Creates an RGB color string. */
        rgb: typeof rgb;
    }
}
