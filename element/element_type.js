import { strgElem } from '../container/container_mgr.js';
import { JsBase, JsContainer } from './element.js';
import EventAction from '../event/eventaction.js';

/** 
 * @import { DataElement } from '../container/container_mgr.js';
 * @typedef {Record<string, JsTag | JsPanel>} JsElementCollection
 * @typedef {Record<string, JsButton>} JsButtonCollection
 * @typedef {JsTag | JsPanel | JsButton} JsElementType
 */
/** Element of type JsButton - General representation of a button element in the DOM */
class JsButton extends JsBase{
	constructor(){super();}
	/**
	 * Returns the HTML element associated with this JsButton.
	 *
	 * @type {HTMLElement | null}
	 */
	get body(){
		/** @type {DataElement | null} */
		let elem=strgElem.data(this)
		return /** @type {HTMLElement | null} */ (/** @type {HTMLCollection} */ (elem?.child)?.[0]??null);
	}
	/**
	 * Returns the event action setter for this JsButton.
	 *
	 * @type {EventAction}
	 */
	get set(){
		let cached = strgElem.data(this)?.object;
		return (cached instanceof EventAction)?cached:new EventAction(this);
	}

	get value(){
		let elem=strgElem.data(this)??null;
		if(!elem)return '';

		return /** @type {HTMLElement} */(/** @type {HTMLCollection} */ (elem?.child)[0]).innerText;
	}
	/**
	 * Sets the value of the HTML element associated with this JsButton.
	 *
	 * @param {string} value
	 */
	set value(value){
		let elem=strgElem.data(this)??null;
		value=String(value);
		if(elem){	
			/** @type {HTMLElement} */(/** @type {HTMLCollection} */ (elem.child)[0]).innerText=value;
		}
	}
	/**
	 * Casts a JsElementType to a JsButton.
	 *
	 * @param {JsElementType} value
	 * @returns {JsButton}
	 */
	static cast(value){
		return /** @type {JsButton} */(value);
	}
}
/** Element of type JsPanel - General representation of a panel element in the DOM */
class JsPanel extends JsContainer{
	constructor(){super();}
	/**
	 * Casts a JsElementType to a JsPanel.
	 *
	 * @param {JsElementType} value
	 * @returns {JsPanel}
	 */
	static cast(value){
		return /** @type {JsPanel} */(value);
	}
}
/**
 * Element of type JsTag - General representation of a tag element in the DOM.
 * @param {JsElementType} value
 * @returns {value is JsTag}
 */
class JsTag extends JsContainer{
	
	/**
	 * Creates an instance of JsTag.
	 *
	 * @constructor
	 * @param {HTMLElement} [jsObject] 
	 */
	constructor(jsObject){
		super();
		if(is.Html(jsObject)){
			let cpar=strgElem.data(this.parent);
			if(!cpar){
				cpar=strgElem.add(this);
				cpar.element=jsObject;
			}
		}
	}
	/**
	 * Casts a JsElementType to a JsTag.
	 *
	 * @param {JsElementType} value
	 * @returns {JsTag}
	 */
	static cast(value){
		return /** @type {JsTag} */(value);
	}
}
export { JsButton, JsPanel, JsTag };