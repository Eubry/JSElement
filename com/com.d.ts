export {}

type rgba = (r: number, g: number, b: number, a?: number) => string;
type rgb = (r: number, g: number, b: number) => string;
declare global {
	// ************** CSS Rule Types **************************************
    /** Represents the possible types for a CSS rule value.*/
    type RuleValue = string | number;
    /** Represents the collection of types for a CSS rule data object.*/ 
    type RuleData = Record<string, RuleValue>;
    /** Represents the collection of types for a CSS rule data object.*/
    type RuleCollection = Record<string, RuleData>;
    /** Represents the mapping of CSS selectors to their corresponding rule collections.*/
    type SelectorMap = Map<string, RuleCollection>;
    /** Represents the mapping of CSS rule names to their corresponding numeric values.*/
    type RuleMap = Map<string,number>;
    /** Represents the CSS style data, including classes, IDs, tags, and properties mapped to their corresponding rule maps.*/
    type CSSStyleData = {
        classes: RuleMap;
        ids: RuleMap;
        tags: RuleMap;
        properties: RuleMap;
    };
    /** Represents the CSS style value, including the associated stylesheet and its corresponding CSS style data. */
    type CSSStyleParameters = {
        sheet: CSSStyleSheet;
        data: CSSStyleData;
    };
    /** Represents a callable CSS style accessor supporting names and rule collections. */
    interface CSSStyleMethod {
        (name?: string | RuleCollection, attr?: RuleData): CSSStyleMethod | CSSStyleDeclaration | null;
        //(rules: RuleCollection): CSSStyleMethod | CSSStyleDeclaration | null;
    }
    // ********************************************************************
    // ************** Event Handling Types ********************************
	/** Represents a callable function. */
    type Callable = (...args: any[]) => unknown;
	
    // ********************************************************************
	/** Event names for elements. */
	type EventName = 
		| 'abort'
		| 'afterprint'
		| 'animationcancel'
		| 'animationend'
		| 'animationiteration'
		| 'animationstart'
		| 'auxclick'
		| 'beforecopy'
		| 'beforecut'
		| 'beforeinput'
		| 'beforematch'
		| 'beforepaste'
		| 'beforeprint'
		| 'beforetoggle'
		| 'beforeunload'
		| 'beforexrselect'
		| 'blur'
		| 'cancel'
		| 'canplay'
		| 'canplaythrough'
		| 'change'
		| 'click'
		| 'close'
		| 'command'
		| 'contentvisibilityautostatechange'
		| 'contextlost'
		| 'contextmenu'
		| 'contextrestored'
		| 'copy'
		| 'cuechange'
		| 'cut'
		| 'dblclick'
		| 'drag'
		| 'dragend'
		| 'dragenter'
		| 'dragleave'
		| 'dragover'
		| 'dragstart'
		| 'drop'
		| 'durationchange'
		| 'emptied'
		| 'ended'
		| 'error'
		| 'focus'
		| 'formdata'
		| 'fullscreenchange'
		| 'fullscreenerror'
		| 'gamepadconnected'
		| 'gamepaddisconnected'
		| 'gotpointercapture'
		| 'hashchange'
		| 'input'
		| 'invalid'
		| 'keydown'
		| 'keypress'
		| 'keyup'
		| 'languagechange'
		| 'load'
		| 'loadeddata'
		| 'loadedmetadata'
		| 'loadstart'
		| 'lostpointercapture'
		| 'message'
		| 'messageerror'
		| 'mousedown'
		| 'mouseenter'
		| 'mouseleave'
		| 'mousemove'
		| 'mouseout'
		| 'mouseover'
		| 'mouseup'
		| 'mousewheel'
		| 'offline'
		| 'online'
		| 'pagehide'
		| 'pageshow'
		| 'paste'
		| 'pause'
		| 'play'
		| 'playing'
		| 'pointercancel'
		| 'pointerdown'
		| 'pointerenter'
		| 'pointerleave'
		| 'pointermove'
		| 'pointerout'
		| 'pointerover'
		| 'pointerrawupdate'
		| 'pointerup'
		| 'popstate'
		| 'progress'
		| 'ratechange'
		| 'rejectionhandled'
		| 'reset'
		| 'resize'
		| 'scroll'
		| 'scrollend'
		| 'scrollsnapchange'
		| 'scrollsnapchanging'
		| 'search'
		| 'securitypolicyviolation'
		| 'seeked'
		| 'seeking'
		| 'select'
		| 'selectionchange'
		| 'selectstart'
		| 'slotchange'
		| 'stalled'
		| 'storage'
		| 'submit'
		| 'suspend'
		| 'timeupdate'
		| 'toggle'
		| 'transitioncancel'
		| 'transitionend'
		| 'transitionrun'
		| 'transitionstart'
		| 'unhandledrejection'
		| 'unload'
		| 'volumechange'
		| 'waiting'
		| 'webkitanimationend'
		| 'webkitanimationiteration'
		| 'webkitanimationstart'
		| 'webkitfullscreenchange'
		| 'webkitfullscreenerror'
		| 'webkittransitionend'
		| 'wheel';
	/** Namespace containing type-checking utility functions. */
	namespace is {
		/** Checks if the given object matches the specified type. */
		function a(type: string, object: unknown | Callable): boolean;
		/** Checks if the given object is an HTML element. */
		function Html(object: unknown): object is HTMLElement;
		/** Checks if the given object is a boolean. */
		function Boolean(object: unknown): object is boolean;
		/** Checks if the given object is a string. */
		function String(object: unknown): object is string;
		/** Checks if the given object is a number. */
		function Number(object: unknown): object is number;
		/** Checks if the given object is an array. */
		function Array(object: object): object is unknown[];
		/** Checks if the given object is an object. */
		function Object(object: unknown): object is object;
		/** Checks if the given object is a Map. */
		function Map(object: unknown): object is Map<unknown, unknown>;
		/** Checks if the given object is a function. */
		function Function(object: unknown): object is Callable;
		/** Checks if the given object is a regular expression. */
		function RegExp(object: object): object is RegExp;
		/** Checks if the given object is a CSS style rule. */
		function CSSStyleRule(object: unknown): object is CSSStyleRule;
		/** Checks if the given object is a CSS property rule. */
		function CssPropertyRule(object: unknown): object is CSSPropertyRule;
		/** Checks if the given object is a CSS style declaration. */
		function CSSStyleDeclaration(object: unknown): object is CSSStyleDeclaration;
	}
	namespace Com {
		namespace type{
			export {}
		}
	}
    interface Window {
		is: typeof is;
		Com: typeof Com;
		/** Converts RGBA color values to a CSS color string.*/
		rgba: rgba;
		/** Converts RGB color values to a CSS color string.*/
		rgb: rgb;
	}
}