/**
 * @file Declarative element creation and attribute management.
 * @module JSElement/creator
 * @description Builds wrapped elements and applies their DOM attributes and styles.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
import { strgElem } from '../container/container_mgr.js';
import { JsPanel, JsTag, JsButton } from '../element/element_type.js';
import StyleManager from '../style/style_mgr.js';

/** 
 * @import { JsElementType, JsElementCollection, JsButtonCollection } from '../element/element_type.js';
 * @import {
 * JsEvents
 * } from '../event/event.js';
 */
/** 
 * @import {
 * DataElement
 * } from '../container/container_mgr.js';
 */
/** @typedef {Record<string, unknown>} AttributeCollection */
/** @typedef {Partial<ElementAttribute> & AttributeCollection} ElementAttributeInput */
/**
 * @typedef {object} JsElementAttribute
 * @property {string} [id]
 * @property {string} type
 * @property {string | null} [tag]
 * @property {ElementAttributeInput | ElementAttribute} [attr]
 * @property {JsElementAttributeCollection | null} [add]
 * @property {JsEvents | null} [event]
 * @property {Record<string, EventListener>} [addEventListener]
 */
/** @typedef {Record<string, JsElementAttribute> | JsElementAttribute[]} JsElementAttributeCollection */
/**
 * @class ElementAttribute
 * @description Normalizes attributes, DOM properties, and styles for an element.
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
*/
class ElementAttribute extends Object{
	/** @param {AttributeCollection | null | undefined} dta */
	constructor(dta){
		super();
		if(is.Object(dta)){
			dta?.innerHTML?delete dta.innerHTML:null;
			dta?.id?(this.id=dta.id, delete dta.id):null;
			dta?.name?(this.name=dta.name, delete dta.name):null;
			if(typeof dta?.type==='string'){
				this.type=dta.type;
				delete dta.type;
			}
			dta?.className?(this.className=dta.className, delete dta.className):null;
			dta?.title?(this.title=dta.title, delete dta.title):null;
			dta?.ariaLabel?(this.ariaLabel=dta.ariaLabel, delete dta.ariaLabel):null;
			dta?.value?(this.value=dta.value, delete dta.value):null;
			dta?.innerText?(this.innerText=dta.innerText, delete dta.innerText):null;
			if(dta?.set??false){
				/** @type {AttributeCollection | null | undefined} */
				this.set=(typeof dta.set==='object' && dta.set!==null)?{...dta.set}:{};
				delete dta.set;
			}
			if(dta?.style??false){
				/** @type {RuleData | null | undefined} */
				this.style=(typeof dta.style==='object' && dta.style!==null)?{...dta.style}:{};
				delete dta.style;
			}
			for(const key in dta){ 
				/** @type {Record<string, unknown>} */(this)[key]=dta[key];
			}
		}
	}
}

/**
 * Creates wrapped HTML elements and applies declarative element properties.
 *
 * @class
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
class ElementManager{

	/**
	 * @param {JsElementType} parent - The parent element to which the new element will be added.
	 * @param {JsElementAttribute} dta - The data for the new element.
	 */
	constructor(parent,dta){
		/** @param {JsElementType} parent @param {string} idn @param {JsElementType} element @param {HTMLElement} obj @param {HTMLElement | null} child @returns {DataElement}*/
		function addItem(parent,idn,element,obj,child){
			let ttdta=strgElem.add(element);
			ttdta.idn=idn;
			ttdta.parent=parent;
			ttdta.element=obj;
			if(child!=null){ttdta.child=ttdta.element?.children??null;} 
			return ttdta;
		}
		
		if((is.JsPanel(parent)||is.JsTag(parent))&&is.Object(dta)){
			let container=strgElem.element(parent);
			
			if(container){
				let {id:idn,type}=dta;

				if(is.String(idn)&&is.String(type)){
					if(idn!='' && type!=''){
						let parent_dta=strgElem.data(parent);

						if(parent_dta){
							let f_ispanel=false;
							let f_isbutton=false;
							let nType=type;
							/** @type {string | null} */
							let subType=null;
							let chlColl=null;
							let tvalue=null;
							let adjustProperty=null;
							let tmp_attr=/** @type {AttributeCollection | null} */ (/** @type {unknown} */ (dta?.attr))??null;
							
							if(type==='jspanel'){//Panel element
								f_ispanel=true;
								dta.attr=new ElementAttribute(tmp_attr);
								tmp_attr=/** @type {AttributeCollection} */ (/** @type {unknown} */ (dta.attr));
								let tclassName=tmp_attr?.className??null;
								nType='div';
								tclassName='std_panel' + ((tclassName!=null)?' '+tclassName:'');
								tmp_attr.className=tclassName;
								adjustProperty={width:-10, height:-10};
								
								parent_dta.child=parent_dta?.child??{};
								chlColl=/** @type {JsElementCollection} */ (parent_dta.child);

							}else if(type==='jsbutton'){
								/** @type {string | number | boolean} */ let customType=''; // Custom type for the button
								/** @type {string | number | boolean} */ let customValue=''; // Custom value text for the button
								f_isbutton=true;
								parent_dta.button=parent_dta?.button??{};
								chlColl=/** @type {JsButtonCollection} */ (parent_dta.button);
								nType='div';
								tmp_attr?.type?(
									customType=(typeof tmp_attr.type==='string' || typeof tmp_attr.type==='number' || typeof tmp_attr.type==='boolean')?tmp_attr.type:'',
									tmp_attr.type=null
								):null;
								tmp_attr?.value?(
									customValue=(typeof tmp_attr.value==='string' || typeof tmp_attr.value==='number' || typeof tmp_attr.value==='boolean')?tmp_attr.value:'',
									tmp_attr.value=null
								):null;
								dta.attr=new ElementAttribute(tmp_attr);
								tmp_attr=/** @type {AttributeCollection} */ (/** @type {unknown} */ (dta.attr));
								let tclassName=tmp_attr?.className??null;
								let tset=tmp_attr?.set??null;
								tvalue=customValue??'';
								tclassName='std_btna' + ((tclassName!=null)?' '+tclassName:'');
								
								tmp_attr.className=tclassName;
								subType=/** @type {string} */(customType??'simple');
								if(subType!='simple'){
									tmp_attr.set=(is.Object(tset))?{...tset,...{isbtn:subType}}:{isbtn:subType};
								}
							}else{
								dta.attr=new ElementAttribute(/** @type {AttributeCollection} */ (/** @type {unknown} */ (dta?.attr)));
								parent_dta.child=parent_dta?.child??{};
								chlColl=/** @type {JsElementCollection} */ (parent_dta.child);
							}
							tmp_attr=null; // Clear temporary attribute reference
							nType=(dta?.tag??'')===''?nType:dta?.tag??nType;

							/** @type {HTMLElement} */
							let nObj=document.createElement(nType);
							container.appendChild(nObj);
							let njObj;
							let chld=null;
							
							if(f_isbutton){
								chld=document.createElement('div');
								is.String(tvalue)?chld.innerText=tvalue+'':null;
								nObj.appendChild(chld);
								njObj=new JsButton();
							}else if(f_ispanel){
								njObj=new JsPanel();
							}else{
								njObj=new JsTag();
							}

							if(is.Object(dta?.addEventListener)){
								for(let evtName in dta?.addEventListener){
									let fn = dta.addEventListener[evtName];
									if(is.Function(fn)){
										nObj.addEventListener(evtName, /** @type {EventListener} */ (fn));
									}
								}
							}
							
							ElementManager.chkProperty(njObj,addItem(parent,idn,njObj,nObj,chld),dta,subType,adjustProperty);
							chlColl[idn]=njObj;

						}else{
							throw new Error('Parent data not found for element "'+idn+'"!');
						}
					}else{
						console.error('In order to create the element "'+idn+'" the type must be provided and the id need be different than "null"!');
					}
				}else{
					throw new Error('The id or type of the element was not provided!');
				}
			}
		}
	}
	
	/**
	 * Method to check and set properties for a JavaScript element based on the provided data.
	 *
	 * @static
	 * @param {JsElementType} jsElement
	 * @param {DataElement} jsData 
	 * @param {JsElementAttribute} jsAttribute 
	 * @param {string | null} subType
	 * @param {Record<string,number> | null} adjustProperty Adjustment properties for the element attributes.
	 */
	static chkProperty(jsElement,jsData,jsAttribute,subType,adjustProperty=null){
		let tmpObj=jsElement;
		if(is.Object(jsAttribute)){
			let {attr=null,add=null,event=null}=jsAttribute;
			jsData.type=jsAttribute.type;
			jsData.subtype=subType??null;

			attr!=null?ElementManager.setAttr(jsElement,attr,adjustProperty):null;
			if(add!=null){
				if(is.JsPanel(tmpObj) || is.JsTag(tmpObj)){
					tmpObj.add(add);
				}
			}
			if(event!=null){
				if(tmpObj?.set){
					tmpObj.set.event={name:"_default",event:event};
					tmpObj.set.event="_default";
				}else{
					console.error("Not found!");
				}
			}
		}
	}
	
	/**
	 * Method to set HTML attributes for an HTML element based on the provided property collection.
	 *
	 * @static
	 * @param {HTMLElement} element 
	 * @param {AttributeCollection | null} property
	 */
	static setSet(element,property){
		if(is.Object(property)){
			for(let pname in property){
				element.setAttribute(pname,String(property[pname]));
			}
		}
	}
	
	/**
	 * Method to set HTML Attributes into HTMLElement
	 *
	 * @static
	 * @param {JsElementType | null} jsObject
	 * @param {ElementAttributeInput | ElementAttribute} attr
	 * @param {Record<string,number> | null} adjustProperty Adjustment properties for the element attributes.
	 */
	static setAttr(jsObject,attr,adjustProperty=null){
		if(is.Object(attr)||is.ElementAttribute(attr)){

			let lenAttr=Object.keys(attr).length;
			let tmpObj=strgElem.element(jsObject);
			if(tmpObj!=null){
				if(is.Html(tmpObj) && lenAttr>0){
					ElementManager.setSet(tmpObj, attr?.set ?? null);
					StyleManager.setStyleData(tmpObj?.style??null,attr?.style??null, adjustProperty);
					delete attr.set;
					delete attr.style;
					const { set, style, ...rest } = attr;
					Object.assign(tmpObj, rest);
				}
			}
		}
	}
}

export { ElementAttribute };
export default ElementManager;