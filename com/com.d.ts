declare class is {
    /** Validates an object's constructor name or common function type. */
    static a(
        type: string,
        object: unknown | Callable
    ): boolean;
    /** Checks whether a value is an HTML element. */
    static Html(object: unknown): object is HTMLElement;
    /** Checks whether a value is a boolean. */
    static Boolean(object: unknown): object is boolean;
    /** Checks whether a value is a string. */
    static String(object: unknown): object is string;
    /** Checks whether a value is a number. */
    static Number(object: unknown): object is number;
    /** Checks whether a value is an array. */
    static Array(object: object): object is unknown[];
    /** Checks whether a value is an object. */
    static Object(object: unknown): object is object;
    /** Checks whether a value is a Map. */
    static Map(object: unknown): object is Map<unknown, unknown>;
    /** Checks whether a value is a function. */
    static Function(object: unknown): object is Callable;
    /** Checks whether a value is a regular expression. */
    static RegExp(object: object): object is RegExp;
    /** Checks whether a value is a CSS style rule. */
    static CSSStyleRule(object: unknown): object is CSSStyleRule;
    /** Checks whether a value is a CSS property rule. */
    static CssPropertyRule(object: unknown): object is CSSPropertyRule;
    /** Checks whether a value is a CSS style declaration. */
    static CSSStyleDeclaration(
        object: unknown
    ): object is CSSStyleDeclaration;
}

declare class Com {}

declare function rgba(
    r: number,
    g: number,
    b: number,
    a?: number
): string;
declare function rgb(r: number, g: number, b: number): string;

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

    namespace is {
        function a(type: string, object: unknown | Callable): boolean;
        /** Checks whether a value is an HTML element. */
        function Html(object: unknown): object is HTMLElement;
        /** Checks whether a value is a boolean. */
        function Boolean(object: unknown): object is boolean;
        /** Checks whether a value is a string. */
        function String(object: unknown): object is string;
        /** Checks whether a value is a number. */
        function Number(object: unknown): object is number;
        /** Checks whether a value is an array. */
        function Array(object: object): object is unknown[];
        /** Checks whether a value is an object. */
        function Object(object: unknown): object is object;
        /** Checks whether a value is a Map. */
        function Map(object: unknown): object is Map<unknown, unknown>;
        /** Checks whether a value is a function. */
        function Function(object: unknown): object is Callable;
        /** Checks whether a value is a regular expression. */
        function RegExp(object: object): object is RegExp;
        /** Checks whether a value is a CSS style rule. */
        function CSSStyleRule(object: unknown): object is CSSStyleRule;
        /** Checks whether a value is a CSS property rule. */
        function CssPropertyRule(object: unknown): object is CSSPropertyRule;
        /** Checks whether a value is a CSS style declaration. */
        function CSSStyleDeclaration(
            object: unknown
        ): object is CSSStyleDeclaration;
    }

    namespace Com {
        namespace type {
            export {}
        }
    }

    interface Window {
        /** Global type-checking utility. */
        is: typeof is;
        /** Global JSElement composition API. */
        Com: typeof Com;
        /** Creates an RGBA color string. */
        rgba: typeof rgba;
        /** Creates an RGB color string. */
        rgb: typeof rgb;
    }
}
export { is, Com, rgba, rgb };
