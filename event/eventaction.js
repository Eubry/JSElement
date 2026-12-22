/**
 * @file Element state actions.
 * @module JSElement/event-action
 * @description Adds enabled, disabled, loading, and dummy states to controls.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
import EventElement from './event.js';
import { strgElem } from '../container/container_mgr.js'
/** @import { JsElementType } from '../element/element_type.js' */

/**
 * Provides state actions for a wrapped JSElement control.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 * @extends {EventElement}
 */
class EventAction extends EventElement{
	
	/**
	 * Creates an instance of EventAction.
	 *
	 * @constructor
	 * @param {JsElementType} jsObject
	 */
	constructor(jsObject){super(jsObject);}

	/**
	 * Enables the JsElement
	 *
	 * @returns {boolean} 
	 */
	Enabled(){
		let jsObject=strgElem.Event?.get(this)??null;
		let tmpDta=strgElem.data(jsObject);
		let tmpEv=tmpDta?.event;
		
		if(tmpEv){
			tmpEv.current=tmpEv.previous??tmpEv.current;
			tmpEv.previous=null;
		}
		
		if(tmpDta?.element){
			tmpDta.element.removeAttribute("aria-disabled");
			tmpDta.element.removeAttribute("stloading");
		}
		return true;
	}
	
	/**
	 * Sets the JsElement to a loading state
	 *
	 * @returns {boolean} 
	 */
	Loading(){
		let jsObject=strgElem.Event?.get(this);
		if(!jsObject)return false;
		let tmpDta=strgElem.data(jsObject);
		let tmpEv=tmpDta?.event;
		
		jsObject.set.attr={set:{"stloading":""}};
		if(tmpEv){
			tmpEv.previous=tmpEv.previous??tmpEv.current;
			tmpEv.current=null;
		}
		if(tmpDta?.element){
			tmpDta.element.removeAttribute("aria-disabled");
		}
		return true;
	}
	
	/**
	 * Disables the JsElement
	 *
	 * @returns {boolean} 
	 */
	Disabled(){
		let jsObject=strgElem.Event?.get(this)??null;
		if(!jsObject)return false;
		let tmpDta=strgElem.data(jsObject);
		let tmpEv=tmpDta?.event;
		
		jsObject.set.attr={set:{"aria-disabled":true}};
		if(tmpEv){
			tmpEv.previous=tmpEv.previous??tmpEv.current;
			tmpEv.current=null;
		}
		if(tmpDta?.element){
			tmpDta.element.removeAttribute("stloading");
		}
		return true;
	}
	
	/**
	 * Sets the JsElement to a dummy state (the element does nothing).
	 *
	 * @returns {boolean} 
	 */
	Dummy(){
		let jsObject=strgElem.Event?.get(this)??null;
		if(!jsObject)return false;
		let tmpDta=strgElem.data(jsObject);
		let tmpEv=tmpDta?.event;
		
		if(tmpEv){
			tmpEv.previous=tmpEv.previous??tmpEv.current;
			tmpEv.current=null;
		}
		if(tmpDta?.element){
			tmpDta.element.removeAttribute("aria-disabled");
			tmpDta.element.removeAttribute("stloading");
		}
		return true;
	}
}

export default EventAction;