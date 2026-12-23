/**
 * @file style_mgr.js
 * @description Provides classes and methods to manage virtual CSS styles and their mappings.
 * @module JSElement/style
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 */
import { strgElem } from '../container/container_mgr.js';

const gblCss= strgElem.CSSStyle;
/**
 * Dictionary of Style properties 
 * @type {PropertyDictionary} */
const dictProperty={
	gap:["gap","px"], gapp:["gap","%"],
	
	width:["width","px"],minWidth:["minWidth","px"],maxWidth:["maxWidth","px"],
	w:["width","px"],mW:["minWidth","px"],mxW:["maxWidth","px"],
	widthp:["width","%"],minWidthp:["minWidth","%"],maxWidthp:["maxWidth","%"],
	wp:["width","%"],mWp:["minWidth","%"],mxWp:["maxWidth","%"],

	height:["height","px"],minHeight:["minHeight","px"],maxHeight:["maxHeight","px"],
	h:["height","px"],mH:["minHeight","px"],mxH:["maxHeight","px"],
	heightp:["height","%"],minHeightp:["minHeight","%"],maxHeightp:["maxHeight","%"],
	hp:["height","%"],mHp:["minHeight","%"],mxHp:["maxHeight","%"],

	border:["border","px"],borderWidth:["borderWidth","px"],borderW:["borderWidth","px"],
	borderp:["border","%"],borderWidthp:["borderWidth","%"],borderWp:["borderWidth","%"],
	borderRadius:["borderRadius","px"],borderRadiusp:["borderRadius","%"],
	borderRad:["borderRadius","px"],borderRadp:["borderRadius","%"],
	borderR:["borderRadius","px"],borderRp:["borderRadius","%"],

	top:["top","px"],bottom:["bottom","px"],left:["left","px"],right:["right","px"],
	topp:["top","%"],bottomp:["bottom","%"],leftp:["left","%"],rightp:["right","%"],
	t:["top","px"],b:["bottom","px"],l:["left","px"],r:["right","px"],
	tp:["top","%"],bp:["bottom","%"],lp:["left","%"],rp:["right","%"],
	
	padding:["padding","px"],paddingTop:["paddingTop","px"],paddingBottom:["paddingBottom","px"],paddingLeft:["paddingLeft","px"],paddingRight:["paddingRight","px"],
	paddingp:["padding","%"],paddingTopp:["paddingTop","%"],paddingBottomp:["paddingBottom","%"],paddingLeftp:["paddingLeft","%"],paddingRightp:["paddingRight","%"],
	p:["padding","px"],pTop:["paddingTop","px"],pBottom:["paddingBottom","px"],pLeft:["paddingLeft","px"],pRight:["paddingRight","px"],
	pp:["padding","%"],pTopp:["paddingTop","%"],pBottomp:["paddingBottom","%"],pLeftp:["paddingLeft","%"],pRightp:["paddingRight","%"],
	pT:["paddingTop","px"],pB:["paddingBottom","px"],pL:["paddingLeft","px"],pR:["paddingRight","px"],
	pTp:["paddingTop","%"],pBp:["paddingBottom","%"],pLp:["paddingLeft","%"],pRp:["paddingRight","%"],

	margin:["margin","px"],marginTop:["marginTop","px"],marginBottom:["marginBottom","px"],marginLeft:["marginLeft","px"],marginRight:["marginRight","px"],
	marginp:["margin","%"],marginTopp:["marginTop","%"],marginBottomp:["marginBottom","%"],marginLeftp:["marginLeft","%"],marginRightp:["marginRight","%"],
	m:["margin","px"],mTop:["marginTop","px"],mBottom:["marginBottom","px"],mLeft:["marginLeft","px"],mRight:["marginRight","px"],
	mp:["margin","%"],mTopp:["marginTop","%"],mBottomp:["marginBottom","%"],mLeftp:["marginLeft","%"],mRightp:["marginRight","%"],
	mT:["marginTop","px"],mB:["marginBottom","px"],mL:["marginLeft","px"],mR:["marginRight","px"],
	mTp:["marginTop","%"],mBp:["marginBottom","%"],mLp:["marginLeft","%"],mRp:["marginRight","%"]
};

/**
 * Manages class, ID, tag, custom-property, and inline CSS style data.
 *
 * @author Eubry Gomez
 * @since 1.0.0-beta.1
 * @example
 * Com.Style.class({
 *     card: { backgroundColor: "rgba(255,255,255,0.5)" }
 * });
 */
class StyleManager{
    constructor(){
        const styleSheets=Array.from(document.styleSheets);
        /** @type {HTMLLinkElement | HTMLStyleElement | null} */
        const managedStyleElement=document.querySelector('[data-jselement-style]');
        /** @type {CSSStyleSheet | null} */
        const managedStyleSheet=managedStyleElement?.sheet??styleSheets.find(sheet=>
            (sheet.href??'').split(/[?#]/)[0].endsWith('/style.css')
        )??styleSheets[0]??null;
        /** @type {{sheet: CSSStyleSheet | null}| HTMLStyleElement} */
        let stle={sheet:managedStyleSheet};
        /** @type {CSSStyleData | null} */
        let temp_strgObj={
            classes: new Map(),
            ids: new Map(),
            tags: new Map(),
            properties: new Map()
        }
        // let stle=document.createElement("style");
        if(stle.sheet===null){
            stle=document.createElement("style");
            document.head.appendChild(/** @type {Node}*/(stle));
        }

        if(stle.sheet){
            gblCss.set(this,{
                sheet: stle.sheet,
                data: {
                    classes: temp_strgObj.classes,
                    ids: temp_strgObj.ids,
                    tags: temp_strgObj.tags,
                    properties: temp_strgObj.properties
                }
            });
        }
        if(gblCss.size===1){
            // Iteration to add existing rules from the stylesheet to the respective map (properties, classes, ids, tags)
            for(let sheetIdx in stle.sheet?.cssRules??[]){
                let sheet=stle.sheet?.cssRules?.[sheetIdx]??null;
                if(is.CSSStyleRule(sheet)){
                    let ruleName = sheet.selectorText;
                    // Array.from(sheet.style)
                    if(ruleName.startsWith(".")){
                        let name=ruleName.substring(1);
                        temp_strgObj.classes.set(name, Number(sheetIdx));
                    }else if(ruleName.startsWith("#")){
                        let name=ruleName.substring(1);
                        temp_strgObj.ids.set(name, Number(sheetIdx));
                    }else{
                        let name=ruleName;
                        temp_strgObj.tags.set(name, Number(sheetIdx));
                    }
                }else if(is.CssPropertyRule(sheet)){
                    let ruleName = sheet.name;
                    let name=ruleName.substring(2);
                    temp_strgObj.properties.set(name, Number(sheetIdx));
                }else{}
            }
        }
        // Free temporary storage object
        temp_strgObj=null;
    }
    
    /** @param {RuleCollection} rules */set class(rules){this.addRule(gblCss.get(this)?.data.classes??null,".",rules);}
    /** @param {RuleCollection} rules */set id(rules){this.addRule(gblCss.get(this)?.data.ids??null,"#",rules);}
    /** @param {RuleCollection} rules */set tag(rules){this.addRule(gblCss.get(this)?.data.tags??null,"",rules);}
    /** @param {RuleCollection} rules */set property(rules){this.addProperty(gblCss.get(this)?.data.properties??null,"--",rules);}
    
    /** @returns {CSSStyleMethod} */
    get class(){
        return (name,attr)=>{
            if(is.String(name)){
                if(name!=""){
                    if(is.Object(attr)){
                        /** @type {RuleCollection} */
                        let tmob={};
                        tmob[name]=attr;
                        this.class=tmob;
                    }else{
                        return this.getRule(gblCss.get(this)?.data.classes??null,name);
                    }
                    return this.class;
                }
            }else{
                if(is.Object(name)){
                    this.class=name;
                    return this.class;
                }
            }
            return null;
        };
    }

    /** @returns {CSSStyleMethod} */
    get id(){
        return (name,attr)=>{
            if(is.String(name)){
                if(name!=''){
                    if(is.Object(attr)){
                        /** @type {RuleCollection} */
                        let tmob={};
                        tmob[name]=attr;
                        this.id=tmob;
                    }else{
                        return this.getRule(gblCss.get(this)?.data.ids??null,name);
                    }
                }
            }else{
                if(is.Object(name)){
                    this.id=name;
                    return this.id;
                }
            }
            return null;
        };
    }

    /** @returns {CSSStyleMethod} */
    get tag(){
        return (name, attr)=>{
            if(is.String(name)){
                if(name!=""){
                    if(is.Object(attr)){
                        /** @type {RuleCollection} */
                        let tmob={};
                        tmob[name]=attr;
                        this.tag=tmob;
                    }else{
                        return this.getRule(gblCss.get(this)?.data.tags??null,name);
                    }
                }
            }else{
                if(is.Object(name)){
                    this.tag=name;
                    return this.tag;
                }
            }
            return null;
        };
    }

    /**
     * Method to get a rule from the collection
     * @param {RuleMap | null} coll - The collection of rules.
     * @param {string} name - The name of the rule.
     * @returns {CSSStyleDeclaration | null}
     */
    getRule(coll,name){
        let tmpDta=gblCss.get(this)??null;
        let res=null;
        if(is.Map(coll) && tmpDta){
            let {sheet}=tmpDta;
            let idx= coll.get(name)??null;
            if(idx!=null){
                res=  /** @type {CSSStyleRule} */ (sheet.cssRules[idx])?.style??null;
            }
        }
        return res;
    }
    /**
     * Method to add a new property rule in the CSS sheet
     *
     * @param {RuleMap | null} coll 
     * @param {string} prefix 
     * @param {RuleCollection} rules 
     */
    addProperty(coll,prefix,rules){
        let tmpDta=gblCss.get(this)??null;

        if(is.Map(coll) && tmpDta){
            let {sheet}=tmpDta;
            for(let name in rules){
                let dta=rules[name];
                if(is.Object(dta)){
                    if(Object.keys(dta).length>0){
                        /** @type {number | null} */let idx=null;
                        if(!coll.has(name)){
                            let iname=prefix+name;
                            idx=sheet.cssRules.length;
                            sheet.insertRule(":root{"+iname+":;}",idx);
                            coll.set(name,idx);
                        }else{
                            idx= /** @type {number | null} */ (/** @type {unknown} */ (coll.get(name))) ?? null;
                        }
                
                        if(is.Number(idx)){
                            let rls= /** @type {CSSStyleRule} */ (sheet.cssRules[idx]);
                            StyleManager.setStyleData(rls.style,dta);
                        }else{throw new Error("Estilo no válido!");}
                    }
                }
            }
        }
    }
    /**
     * Method to add a new rule in the CSS sheet
     *
     * @param {RuleMap | null} coll 
     * @param {string} prefix 
     * @param {RuleCollection} rules 
     */
    addRule(coll,prefix,rules){
        let tmpDta=gblCss.get(this)??null;

        if(is.Map(coll) && tmpDta){
            let {sheet}=tmpDta;
            for(let name in rules){
                let dta=rules[name];
                if(is.Object(dta)){
                    if(Object.keys(dta).length>0){
                        /** @type {number | null} */
                        let idx=null;
                        if(!coll.has(name)){
                            let iname=prefix+name;
                            idx=sheet.cssRules.length;
                            sheet.insertRule(iname+"{}",idx);
                            coll.set(name,idx);
                        }else{
                            idx= coll.get(name) ?? null;
                        }
                
                        if(is.Number(idx)){
                            let rls= /** @type {CSSStyleRule} */ (sheet.cssRules[idx]);
                            StyleManager.setStyleData(rls.style,dta);
                        }else{throw new Error("Estilo no válido!");}
                    }
                }
            }
        }
    }
    /**
     * Method to set style properties for an HTML element based on the provided rule data.
     *
     * @static
     * @param {CSSStyleDeclaration} objStyle 
     * @param {RuleData | null} RuleData
     * @param {Record<string,Number> | null} adjustProperty Adjustment properties for the style attributes.
     * @returns {void}
     */
    static setStyleData(objStyle,RuleData,adjustProperty=null){
        /**
		 * Method to check and format the style property value based on the dictionary data.
		 *
		 * @param {RuleValue} val 
		 * @param {PropertyData} dta 
		 * @param {Record<string,Number> | null} adjustProp Adjustment properties for the style attributes.
		 * @return {PropertyData} Formatted property data based on the dictionary.
		 */
		function chk(val,dta,adjustProp){
			if(is.Number(val)){
				if(is.Object(adjustProp)){
					if(adjustProp?.[dta[0]]){
						val+=adjustProp[dta[0]];
					}
				}
				return [dta[0],val+dta[1]];
			}
			return [dta[0],val];
		}
		if(is.Object(RuleData)){
			if(Object.keys(RuleData).length>0){
				for(let opName in RuleData){
					/** @type {PropertyName} */
					let propName=/** @type {PropertyName} */(opName)
					let val=RuleData[opName];
					/** @type {[string, RuleValue]}*/
					let tval=dictProperty?.[propName]??false?chk(val,dictProperty[propName],adjustProperty):[propName,val];
					// @ts-ignore
					objStyle[tval[0]]=tval[1];
				}
			}
		}
    }
}
export default StyleManager;