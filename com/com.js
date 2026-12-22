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
class IsProvider{
	constructor(){}
	
	/**
	 * Checks whether a value is of the specified type.
	 *
	 * @static
	 * @param {string} type 
	 * @param {unknown | Callable} object 
	 * @returns {boolean} 
	 */
	static a(type,object){
		let res=false;
		(object===null||object===undefined)?false:(
			object.constructor.name===type?res=true:false,
			(type==="Object"||type==="Html")?((object.constructor.name.match(/HTML([A-Za-z]+)?Element/))?res=true:false):false,
			(type==="Function")?((typeof object ==='function')?res=true:false):false
		);
		return res;
	}
	/** Checks whether a value is an HTML element. @param {unknown} object @returns {object is HTMLElement} */static Html(object){return this.a("Html",object);}
	/** Checks whether a value is a boolean @param {unknown} object @returns {object is Boolean} */static Boolean(object){return this.a("Boolean",object);}
	/** Checks whether a value is a string @param {unknown} object @returns {object is String} */static String(object){return this.a("String",object);}
	/** Checks whether a value is a number @param {unknown} object @returns {object is Number} */static Number(object){return this.a("Number",object);}
	/** Checks whether a value is an array @param {object} object @returns {object is Array<*>} */static Array(object){return this.a("Array",object);}
	/** Checks whether a value is an object @param {unknown} object @returns {object is object} */static Object(object){return this.a("Object",object);}
	/** Checks whether a value is a Map @param {unknown} object @returns {object is Map<*,*>} */static Map(object){return this.a("Map",object);}
	/** Checks whether a value is a function @param {unknown} object @returns {object is Callable} */static Function(object){return this.a("Function",object);}
	/** Checks whether a value is a regular expression @param {object} object @returns {object is RegExp} */static RegExp(object){return this.a("RegExp",object);}
	/** Checks whether a value is a CSS style rule @param {unknown} object @returns {object is CSSStyleRule} */static CSSStyleRule(object){return this.a("CSSStyleRule",object);}
	/** Checks whether a value is a CSS property rule. @param {unknown} object @returns {object is CSSPropertyRule} */static CssPropertyRule(object){return this.a("CSSPropertyRule",object);}
	/** Checks whether a value is a CSS style declaration. @param {unknown} object @returns {object is CSSStyleDeclaration} */static CSSStyleDeclaration(object){return this.a("CSSStyleDeclaration",object);}
}

/**
 * Provides the base object extended with JSElement global members.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class ComProvider{
	constructor(){}
}

/**
 * Returns a CSS color string in the RGBA format.
 * @param {number} r - The red component (0-255).
 * @param {number} g - The green component (0-255).
 * @param {number} b - The blue component (0-255).
 * @param {number} a - The alpha component (0-1).
 * @returns {string} The CSS RGBA color string.
 */
const rgba=(r,g,b,a=1)=>"rgba("+r+","+g+","+b+","+a+")";
/**
 * Returns a CSS color string in the RGB format.
 * @param {number} r - The red component (0-255).
 * @param {number} g - The green component (0-255).
 * @param {number} b - The blue component (0-255).
 * @returns {string} The CSS RGB color string.
 */
const rgb=(r,g,b)=>"rgb("+r+","+g+","+b+")";
window.rgba = rgba;
window.rgb = rgb;
window.is = /** @type {typeof window.is} */ (/** @type {unknown} */ (IsProvider));
window.Com = /** @type {typeof window.Com} */ (/** @type {unknown} */ (ComProvider));
export { IsProvider as Is, ComProvider as Com, rgba, rgb };
