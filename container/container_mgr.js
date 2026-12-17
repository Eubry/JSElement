import '../com/com.js'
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
class JsItemMapProperty{
    /** @type {{style:Map<StyleManager, CSSStyleParameters>}} */
	css={style: new Map()};
    /** @type {Map<JsBase, DataElement>} */element=new Map();
    /** @type {Map<EventElement | EventAction, JsElementType>} */event=new Map();
}
/**
 * @class JsItemMap
 * @extends {JsItemMapProperty}
*/
class JsItemMap extends JsItemMapProperty{}
const gbdta= new JsItemMap();

console.log(gbdta);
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
 * Data event storage
*
* @class DataEvent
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
 * Represents a data element with properties and methods for managing its data and events.
 * @class DataElement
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

/** Storage tool for managing elements and their associated data.*/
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
/** Storage element management class.*/
class ContainerManager extends StrgTool{constructor(){super();}}
const strgElem = new ContainerManager();
/** Checks if the given object is a DataElement @param {unknown} object @returns {object is DataElement} */
is.DataElement=object=>is.a("DataElement",object);
/** Checks if the given object is a DataEvent @param {unknown} object @returns {object is DataEvent} */
is.DataEvent=object=>is.a("DataEvent",object);
/** Storage element management class. */
Com.Container= ContainerManager;
export default ContainerManager;
export { 
	DataEvent, 
	DataElement, 
	strgElem 
};