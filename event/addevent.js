/**
 * @file Named event registration and dispatch.
 * @module JSElement/add-event
 * @description Registers, switches, removes, and dispatches managed event sets.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
/**
 * @import { JsElementType } from '../element/element_type.js'
 * @import { EventCollection, DataEvent, DataElement } from '../container/container_mgr.js';
 * @import { EventData, JsEvents } from './event.js'
*/

import { strgElem } from '../container/container_mgr.js'

/**
 * Registers or activates named event collections for a wrapped element.
 *
 * @internal
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class addEvent{
	
	/**
	 * Creates an instance of addEvent.
	 *
	 * @constructor
	 * @param {JsElementType | null} jsObject
	 * @param {EventData | string} eventDataOrName 
	 */
	constructor(jsObject,eventDataOrName){
		if(is.Object(eventDataOrName)){
			let {name,event}=eventDataOrName;
			addEvent.init(jsObject,name,event);
			return true;
		}
		if(is.String(eventDataOrName)){
			let tmpDta=strgElem.data(jsObject);
			if(tmpDta){

				let tmpEv=tmpDta?.event;
				if(eventDataOrName!=""){				
					if(is.DataEvent(tmpEv)){
						let tcoll=tmpEv.data?.has(eventDataOrName);
						if(tcoll){//Only changes the event but not enabling the button
							if(tmpEv.previous!=null){
								tmpEv.previous=eventDataOrName;
							}else{
								tmpEv.current=eventDataOrName;
							}
						}else{
							console.warn(tmpDta.idn+": The event \""+eventDataOrName+"\" does not exists!");
						}
					}else{
						console.warn(tmpDta.idn+": The event \""+eventDataOrName+"\" does not exists!");
					}
					return true;
				}else{
					if(tmpEv){
						tmpEv.previous=tmpEv?.current??null;
						tmpEv.current=null;
					}
					return false;
				}
			}
		}
		throw new Error("Invalid function!");
	}

	/**
	 * Initializes an event for the given JavaScript object.
	 *
	 * @param {JsElementType | null} jsObject
	 * @param {string} name 
	 * @param {JsEvents | null} event 
	 */
	static init(jsObject,name,event){
		if(jsObject){
			let tmpDta=strgElem.data(jsObject);
			if(tmpDta){
				let tmpEv=tmpDta.setEvent();
				if(tmpEv){
				
					name=is.String(name)?name:"";

					if(is.Object(event)){
						event=Object.keys(event).length===0?null:event; // Convert empty object to null
					}
					// else{
					// 	throw new Error(tmpDta.idn+": The \"event\" property is not valid!");
					// }
					
					/**
					 * @param {HTMLElement | null | undefined} obj
					 * @param {DataEvent} DataEvent
					 * @param {string} Name
					 * @param {keyof EventCollection} type
					 */
					function substract(obj,DataEvent,Name,type){
						let coll=DataEvent.data;
						if(is.Map(coll)){	
							if(coll.has(Name)){
								
								let collEv=coll.get(Name);
								if(is.Object(collEv)){
									if(collEv[type]){
										delete collEv[type];
										
										if(is.Number(DataEvent.log?.[type])){
											DataEvent.log[type] = DataEvent.log[type]>0?DataEvent.log[type]-1:0;
											if(DataEvent.log[type]===0){
												delete DataEvent.log[type];
												const handlers = /** @type {Record<string, Callable | null>} */ (/** @type {unknown} */ (obj));
												if(handlers["on"+type]!=null){
													handlers["on"+type]=null;
												}
											}
										}
									}
								}
							}else{
								console.warn("Not in collection.");
							}
						}
					}
					if(name!="" ){
						if(is.Object(event)){
							const evData=tmpEv.setData();
							if(evData){
								tmpEv.log=tmpEv?.log??{};
								for (const evType of /** @type {(keyof EventCollection)[]} */ (Object.keys(event))){
									if(('on'+evType) in window){
			
										let evfn=event[evType];
										if(is.Function(evfn)){
											let typeColl=!evData.has(name)?evData.set(name,{}).get(name):evData.get(name);

											if(!typeColl?.[evType]){
												tmpEv.log[evType]=(tmpEv.log?.[evType]??0)+1;
											}
											if(typeColl)
												typeColl[evType]=evfn;
											
											const handlers = /** @type {Record<string, Callable | null>} */ (/** @type {unknown} */ (tmpDta.element));

											if(!handlers?.["on"+evType]){
												handlers["on"+evType]=addEvent.exe(jsObject,tmpDta,evType,tmpEv);
											}
										}else{
											substract(tmpDta.element,tmpEv,name,evType);
										}
									}else{
										throw new Error(tmpDta.idn + ": \""+evType+"\" is not a valid event name!");
									}
								}
								if(Object.keys(evData.get(name)??{}).length===0){
									evData.delete(name);
								}
							}
						}else{
							if(tmpDta?.event?.data?.has(name)){
								for(const evType of /** @type {(keyof EventCollection)[]} */ (Object.keys(tmpDta.event?.data?.get(name)??{}))){
									substract(tmpDta.element,tmpEv,name,evType);
								}
								if(Object.keys(tmpDta.event?.data?.get(name)??{}).length===0){tmpDta.event.data.delete(name);}
								
							}else{
								console.warn(tmpDta.idn + ": Event \""+name+"\" does not exists yet!");
							}
						}
						if(tmpEv.data!=null){
							if(tmpEv.data.size===0){
								tmpEv.clear();
							}
						}
						
					}else{
						throw new Error(tmpDta.idn+": The \"name\" property is not valid!");
					}
				}
			}
		}
	}
	
	/**
	 * Executes the event handler for the specified event type on the given JavaScript object and data element.
	 * Returns a function that takes an event object and invokes the corresponding event handler if it exists.
	 * @static
	 * @param {JsElementType} jsObject - The JavaScript object on which the event is executed.
	 * @param {DataElement} dta - The data element associated with the event.
	 * @param {keyof EventCollection} type - The type of the event to execute.
	 * @param {DataEvent} dataEv - The data event containing the event handlers.
	 * @returns {((o: Event) => void) | null} - A function that takes an event object and invokes the corresponding event handler if it exists, or null when the data element is invalid.
	 */
	static exe(jsObject,dta,type,dataEv){
		let dataContainer=dta.setData();
		return (e)=>{
			if(dataEv.current!=null){
				let tfn=(dataEv.data?.get(dataEv.current)??null)?.[type]??null;
	
				if(is.Function(tfn)){
					return tfn(jsObject,dataContainer,e,dataEv.current);//oden: Object,Data,Event,Name
				}
			}
			return null;
		}
	}
}
export default addEvent;