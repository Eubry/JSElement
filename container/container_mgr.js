/**
 * @file JSElement storage and event container management.
 * @module JSElement/container
 * @description Coordinates wrapped elements, event controllers, and shared data.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */

/**
 * @import { JsBase } from '../element/element.js';
 * @import { JsElementType, JsElementCollection, JsButtonCollection } from '../element/element_type.js';
 * @import EventElement from '../event/event.js';
 * @import EventAction from '../event/eventaction.js';
 * @import StyleManager from '../style/style_mgr.js';
 */
/** @typedef {(jsObject: JsElementType, dataContainer: object, event: Event, eventName: string) => void} EventFunction */
/** @typedef {Record<EventName, EventFunction | string>} EventCollection */
/** @typedef {Map<string, Partial<EventCollection>> | null} EventFunctionMap */

// css={data: new Map(), style: new Map()};
/**
 * Defines the internal maps used by the shared JSElement storage.
 *
 * @internal
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class JsItemMapProperty{
    /** @type {{style:Map<StyleManager, CSSStyleParameters>}} */
	css={style: new Map()};
    /** @type {Map<JsBase, DataElement>} */element=new Map();
    /** @type {Map<EventElement | EventAction, JsElementType>} */event=new Map();
}
/**
 * Aggregates the internal JSElement storage maps.
 *
 * @internal
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 * @extends {JsItemMapProperty}
*/
class JsItemMap extends JsItemMapProperty{}
const gbdta= new JsItemMap();

/**
 * Stores the mutable state of a named event collection.
 *
 * @internal
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class DataEventAttribute{
    /** @type {string | null} */current=null;
	/** @type {string | null} */previous=null;
	/** 
     * @type {Record<string,number> | null} 
	 */
	log=null;
	/**
	 * @type {EventFunctionMap} 
    */
    data=null;
}
/**
 * Stores named event handlers and the currently active event set.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 * @extends {DataEventAttribute}
*/
class DataEvent extends DataEventAttribute{
    /**
     * Method to initialize the data map if it doesn't exist
     * @returns {NonNullable<EventFunctionMap>}
    */
    setData(){return this.data=this?.data??new Map();}
    clear(){
        this.current=null;
        this.previous=null;
        this.log=null;
        this.data=null;
	}
}

/**
 * Stores the mutable metadata associated with a wrapped element.
 *
 * @internal
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class DataElementAttribute{
    /** The event controller associated with this element.
     * @type {EventElement | EventAction | null}*/object=null;
   /** @type {string | null} */idn=null;
   /** @type {string} */type='';
   /** @type {string | null} */subtype=null;
   /** @type {HTMLElement | undefined | null} */element=null;
   /** @type {object | null} */data=null;
   /** @type {JsElementType | null} */parent=null;
   /** @type {JsElementCollection | HTMLCollection | null} */child=null;
   /** @type {JsButtonCollection | null} */button=null;
   /** @type {DataEvent | null} */event=null;
}

/**
 * Manages element metadata, nested data, and named events.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 * @extends {DataElementAttribute}
*/
class DataElement extends DataElementAttribute{
	/** @returns {object} */
	setData(){return this.data=this?.data??{};}
	/** @returns {DataEvent} */
	setEvent(){
        return this.event=this?.event??new DataEvent();
	}
}

/**
 * Provides shared storage operations for wrapped elements and controllers.
 *
 * @internal
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class StrgTool{
	constructor(){};
	/**
	 * @param {JsBase} element
	 * @return {DataElement} 
	 * @memberof StrgTool
	 */
	add(element){
		/** @type {DataElement} */
		let tmpl;
		if(!gbdta.element.has(element)){
			tmpl=new DataElement();
			gbdta.element.set(element, tmpl);
		}else{
			tmpl=gbdta.element.get(element)??new DataElement;
			console.warn(tmpl.idn+": This obj already exist!");	
		}
		return tmpl;
	}
	
	/**
	 * @param {JsBase | null} element 
	 * @returns {HTMLElement | null}
	 * @memberof StrgTool
	 */
	element(element){return element?gbdta.element.get(element)?.element??null:null;}
	/**
	 * @param {JsBase | null} element
	 * @return {DataElement | null} 
	 * @memberof StrgTool
	 */
	data(element){return element?gbdta.element.get(element)??null:null;}
	/**
	 * @param {JsBase} element
	 * @return {DataEvent | null} 
	 * @memberof StrgTool
	 */
	event(element){return element?gbdta.element.get(element)?.event??null:null;}
	
	/**
	 * Gets the CSS style manager.
	 * @returns {Map<StyleManager, CSSStyleParameters>}
	 */
	get CSSStyle(){ return gbdta.css.style; }

	/**
	 * Gets the event manager.
	 * @returns {Map<EventElement | EventAction, JsElementType>}
	 */
	get Event(){ return gbdta.event; }

	/**
	 * @param {JsBase} element
	 * @return {Boolean} 
	 * @memberof StrgTool
	 */
	del(element){
		let res=false;
		if(gbdta.element.has(element)){
			let md=gbdta.element.has(element);
			if(md){
				res=gbdta.element.delete(element);
			}
		}
		return res;
	}
}
/**
 * Exposes the shared JSElement storage API through `Com.Container`.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class ContainerManager extends StrgTool{constructor(){super();}}
const strgElem = new ContainerManager();

export default ContainerManager;
export { 
	DataEvent, 
	DataElement, 
	strgElem 
};