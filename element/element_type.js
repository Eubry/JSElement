/**
 * @file Concrete JSElement wrapper types.
 * @module JSElement/element-type
 * @description Defines button, panel, and generic tag wrappers.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
import { strgElem } from '../container/container_mgr.js';
import { JsBase, JsContainer } from './element.js';
import EventAction from '../event/eventaction.js';

/** 
 * @import { DataElement } from '../container/container_mgr.js';
 * @typedef {Record<string, JsTag | JsPanel>} JsElementCollection
 * @typedef {Record<string, JsButton>} JsButtonCollection
 * @typedef {JsTag | JsPanel | JsButton} JsElementType
 */
/**
 * Represents a managed button wrapper with value and state actions.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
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
/**
 * Represents a container panel in the JSElement tree.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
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
 * Represents a generic DOM tag in the JSElement tree.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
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