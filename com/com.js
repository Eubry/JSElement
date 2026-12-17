/**
 *@author Eubry Gomez
 *@version 1.0.0
 *@class is
 *@description Class to check if an object is of a specific type.
 *@example is.Number(12); //It returns True
 * is.Number("Hello") //It returns False
*/
const Is = class is{
	constructor(){}
	
	/**
	 * Method to validate a data type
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
	/** Checks if the given object is an HTML element. @param {unknown} object @returns {object is HTMLElement} */static Html(object){return this.a("Html",object);}
	/** Checks if the given object is a boolean @param {unknown} object @returns {object is Boolean} */static Boolean(object){return this.a("Boolean",object);}
	/** Checks if the given object is a string @param {unknown} object @returns {object is String} */static String(object){return this.a("String",object);}
	/** Checks if the given object is a number @param {unknown} object @returns {object is Number} */static Number(object){return this.a("Number",object);}
	/** Checks if the given object is an array @param {object} object @returns {object is Array<*>} */static Array(object){return this.a("Array",object);}
	/** Checks if the given object is an object @param {unknown} object @returns {object is object} */static Object(object){return this.a("Object",object);}
	/** Checks if the given object is a Map @param {unknown} object @returns {object is Map<*,*>} */static Map(object){return this.a("Map",object);}
	/** Checks if the given object is a function @param {unknown} object @returns {object is Callable} */static Function(object){return this.a("Function",object);}
	/** Checks if the given object is a regular expression @param {object} object @returns {object is RegExp} */static RegExp(object){return this.a("RegExp",object);}
	/** Checks if the given object is a CSS style rule @param {unknown} object @returns {object is CSSStyleRule} */static CSSStyleRule(object){return this.a("CSSStyleRule",object);}
	/** Checks if the given object is a CSS property rule. @param {unknown} object @returns {object is CSSPropertyRule} */static CssPropertyRule(object){return this.a("CSSPropertyRule",object);}
	/** Checks if the given object is a CSS style declaration. @param {unknown} object @returns {object is CSSStyleDeclaration} */static CSSStyleDeclaration(object){return this.a("CSSStyleDeclaration",object);}
};

/** Global utility object class.*/
const com = class Com{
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
window.rgba=rgba;
window.rgb=rgb;
// Origin modules augment this object after the core class is installed.
window.is = /** @type {typeof window.is} */ (/** @type {unknown} */ (Is));
/** Global utility object instance.
 * @type {typeof window.Com}
*/
window.Com = /** @type {typeof window.Com} */ (/** @type {unknown} */ (com));
