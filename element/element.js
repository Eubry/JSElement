/**
 * @file Base JSElement wrappers.
 * @module JSElement/element
 * @description Defines shared element metadata, container, and lifecycle behavior.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
import { strgElem } from '../container/container_mgr.js'
import ElementManager from '../creator/creator_mgr.js'
import EventElement from '../event/event.js'
/**
 * @import { JsElementType, JsElementCollection, JsButtonCollection } from './element_type.js'
 * @import { JsElementAttributeCollection } from '../creator/creator_mgr.js'
 */

/**
 * Provides the shared metadata and lifecycle API for wrapped elements.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class JsBase{
	constructor(){}
	
	/**
	 * Gets the parent element of this JsElement.
	 *
	 * @type {JsElementType | null}
	 */
	get parent(){
		return /** @type {JsElementType | null} */ (
			/** @type {unknown} */ (strgElem.data(this)?.parent)
		)??null;
	}
	/**
	 * Gets the type of this JsElement.
	 *
	 * @type {string | null}
	 */
	get type(){
		return strgElem.data(this)?.type??null;
	}
	/**
	 * Gets the subtype of this JsElement.
	 *
	 * @type {string | null}
	 */
	get subtype(){
		return strgElem.data(this)?.subtype??null;
	}
	/**
	 * Deletes this JsElement from the DOM and the internal storage.
	 *
	 * @returns {boolean} - Returns true if the element was successfully deleted.
	 */
	del(){
		const data = strgElem.data(this);
		const controller = data?.object;
		if(controller){
			strgElem.Event.delete(controller);
			data.object=null;
		}
		strgElem.element(this)?.remove();
		strgElem.del(this);
		return true;
	}
}
/**
 * Extends a wrapped element with child, button, DOM, and controller access.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class JsContainer extends JsBase{
	constructor(){super();}
	/**
	 * Adds a child element or elements to this container.
	 *
	 * @param {JsElementAttributeCollection} element - The child element(s) to add.
	 */
	add(element){
		if(is.Array(element)){
			if(element.length>0){
				let cQty=strgElem.element(this)?.childElementCount;
				strgElem.data(this)?.child
				for(let idx in element){
					let {id:idn= null, type}=element[idx];
					if(idn==null || idn===''){
						idn=(Number(idx)*1)+(cQty??0) + '';
						element[idx].id=idn;
					}
					/** Check if the element with the specified id already exists */
					let f_exists=true;
					if(type==='jsbutton'){
						if(!/** @type {JsButtonCollection}*/(this.btn)?.[idn]){
							f_exists=false;
							new ElementManager(this,element[idx]);// Adds the ddnew element into the object, name with the id outside the attrib property
						}

					}else if(!/** @type {JsElementCollection}*/(this.c)?.[idn]){
						f_exists=false;
						new ElementManager(this,element[idx]);// Adds the ddnew element into the object, name with the id outside the attrib property
					}
					if(f_exists){
						throw new Error("The id \""+idn+"\" already exists in the element!");
					}
				}
			}
		}else{
			if(is.Object(element)){
				if(Object.keys(element).length>0){
					for(let idx in element){
						element[idx].id=idx + ''
						if(!/** @type {JsElementCollection}*/(this.c)?.[idx]){
							new ElementManager(this,element[idx]);// Adds the new element into the object, name with the id outside the attrib property
						}else{
							throw new Error("The id \""+idx+"\" already exists in the element!");
						}
					}
				}
			}else{
				throw new Error("Invalid child element(s) provided!");
			}
		}
		
	}
	/**
	 * @type {JsElementCollection | null}
	*/
	get c(){
		return /** @type {JsElementCollection} */(strgElem.data(this)?.child)??null;
	}
	/**
	 * Returns the HTML element associated with this JsContainer.
	 *
	 * @type {HTMLElement | null}
	 */
	get body(){
		return strgElem.element(this);
	}
	/**
	 * Returns the event action setter for this JsElement.
	 *
	 * @type {EventElement}
	 */
	get set(){
		let cached = strgElem.data(this)?.object;
		return (cached instanceof EventElement)?cached:new EventElement(this);
	}
	/**
	 * @type {JsButtonCollection | null}
	 */
	get btn(){
		return /** @type {JsButtonCollection | null} */ (
			/** @type {unknown} */ (strgElem.data(this)?.button)
		)??null;
	}
}

export { JsBase, JsContainer };