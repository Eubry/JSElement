/**
 * @file Element event and attribute controller.
 * @module JSElement/event
 * @description Connects wrapped elements to named events and DOM mutations.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
import { strgElem } from '../container/container_mgr.js'
import { ElementAttribute } from '../creator/creator_mgr.js'
import ElementManager from '../creator/creator_mgr.js'
import addEvent from './addevent.js'
/**
 * @import { JsElementType } from '../element/element_type.js'
 * @import { EventCollection } from '../container/container_mgr.js'
 * @import { ElementAttributeInput } from '../creator/creator_mgr.js'
 * @import EventAction from './eventaction.js'
 */

/** @typedef {Partial<EventCollection> | string | null} JsEvents */
/** @typedef {{name: string, event: JsEvents} | string | null} EventData */

/**
 * Provides event, listener, and attribute operations for a wrapped element.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class EventElement{

    /** @type {{width: number, height: number} | null} */
    #sizeAdjustProperty = null;
    /**
     * Creates an instance of EventElement.
     * @param {JsElementType} jsObject
     * @memberof EventElement
    */
    constructor(jsObject){
        if(is.JsButton(jsObject)||is.JsTag(jsObject)||is.JsPanel(jsObject)){
            const data=strgElem.data(jsObject);
            if(!data){
                throw new Error("jsObject is not registered!");
            }

            strgElem.Event.set(this,jsObject);
            data.object=this;
            
            if(is.JsPanel(jsObject)){
                this.#sizeAdjustProperty = {width:-10, height:-10};
            }
        }else{
            throw new Error("jsObject not valid!");
        }
    }
    
    /**
     * Sets an event for the JsElement
     *
     * @param {EventData} dta
     */
    set event(dta){
        const eventMap=/** @type {Map<EventElement | EventAction, JsElementType>} */ (
            /** @type {unknown} */ (strgElem.Event)
        );
        new addEvent(eventMap.get(this)??null,dta);
    }
    /**
     * Sets HTML attributes for the JsElement
     *
     * @param {ElementAttributeInput} attrCollection
     */
    set attr(attrCollection){
        if(attrCollection){
            ElementManager.setAttr(
                strgElem.Event?.get(this)??null,
                new ElementAttribute(attrCollection),
                this.#sizeAdjustProperty
            );
        }
    }

    /**
     * Adds an event listener to the specified element.
     *
     * @param {string} type - The type of event to listen for.
     * @param {EventListener} listener - The event listener function.
     * @param {boolean | AddEventListenerOptions} [options] - Optional parameters for the event listener.
     */
    eventListener(type, listener, options){
        const jsObject = strgElem.Event?.get(this)??null;
        let elem=strgElem.data(jsObject)

        if(elem?.element){
            elem.element.addEventListener(type, listener, options);
        }
    }
    /**
     * Removes an event listener from the specified element.
     *
     * @param {string} type - The type of event to remove.
     * @param {EventListener} listener - The event listener function to remove.
     * @param {boolean | EventListenerOptions} [options] - Optional parameters for the event listener.
     */
    removeEventListener(type, listener, options){
        const jsObject = strgElem.Event?.get(this)??null;
        let elem=strgElem.data(jsObject)

        if(elem?.element){
            elem.element.removeEventListener(type, listener, options);
        }
    }
}

export default EventElement;