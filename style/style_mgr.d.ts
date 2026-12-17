/**
 *@author Eubry Gomez
 *@version 1.0.0
 *@class CSSStyle
 *@description Class to set properties virtual in a virtual style document. Provides methods to manage and manipulate CSS rules programmatically.
 *@example let cStyle=new CSSStyle();
 * cStyle.class({customClass:{backgroundColor:"rgba(255,255,255,0.5)"}})
*/
declare class StyleManager {
	get class(): CSSStyleMethod;
	set class(rules: RuleCollection);
	get id(): CSSStyleMethod;
	set id(rules: RuleCollection);
	get tag(): CSSStyleMethod;
	set tag(rules: RuleCollection);
	set property(rules: RuleCollection);
	getRule(coll: RuleMap | null, name: string): CSSStyleDeclaration | null;
    addProperty(coll: RuleMap | null, prefix: string, rules: RuleCollection): void;
    addRule(coll: RuleMap | null, prefix: string, rules: RuleCollection): void;
	/** Method to set style properties for an HTML element based on the provided rule data. */
    static setStyleData(objStyle: CSSStyleDeclaration, RuleData: RuleData | null, adjustProperty?: Record<string, number> | null): void;
}
/** Unit of measurement type. */
type UOM = string;
declare global {
    // ************** Unit of Measurement and Property Types **************
    /** Property data tuple consisting of a property name and its unit of measurement. */
    type PropertyData = [string, UOM];
    /** Property name type for CSS properties. */
    type PropertyName = 
    | 'gap' | 'gapp'
    | 'width' | 'minWidth' | 'maxWidth'
    | 'w' | 'mW' | 'mxW'
    | 'widthp' | 'minWidthp' | 'maxWidthp'
    | 'wp' | 'mWp' | 'mxWp'
    | 'height' | 'minHeight' | 'maxHeight'
    | 'h' | 'mH' | 'mxH'
    | 'heightp' | 'minHeightp' | 'maxHeightp'
    | 'hp' | 'mHp' | 'mxHp'
    | 'border' | 'borderWidth' | 'borderW'
    | 'borderp' | 'borderWidthp' | 'borderWp'
    | 'borderRadius' | 'borderRadiusp'
    | 'borderRad' | 'borderRadp'
    | 'borderR' | 'borderRp'
    | 'top' | 'bottom' | 'left' | 'right'
    | 'topp' | 'bottomp' | 'leftp' | 'rightp'
    | 't' | 'b' | 'l' | 'r'
    | 'tp' | 'bp' | 'lp' | 'rp'
    | 'padding' | 'paddingTop' | 'paddingBottom' | 'paddingLeft' | 'paddingRight'
    | 'paddingp' | 'paddingTopp' | 'paddingBottomp' | 'paddingLeftp' | 'paddingRightp'
    | 'p' | 'pTop' | 'pBottom' | 'pLeft' | 'pRight'
    | 'pp' | 'pTopp' | 'pBottomp' | 'pLeftp' | 'pRightp'
    | 'pT' | 'pB' | 'pL' | 'pR'
    | 'pTp' | 'pBp' | 'pLp' | 'pRp'
    | 'margin' | 'marginTop' | 'marginBottom' | 'marginLeft' | 'marginRight'
    | 'marginp' | 'marginTopp' | 'marginBottomp' | 'marginLeftp' | 'marginRightp'
    | 'm' | 'mTop' | 'mBottom' | 'mLeft' | 'mRight'
    | 'mp' | 'mTopp' | 'mBottomp' | 'mLeftp' | 'mRightp'
    | 'mT' | 'mB' | 'mL' | 'mR'
    | 'mTp' | 'mBp' | 'mLp' | 'mRp';
    /** Dictionary mapping property names to their corresponding property data. */
    type PropertyDictionary = Record<PropertyName, PropertyData>;
}

declare global {
	namespace Com {
		const Style: StyleManager;
	}
}

export default StyleManager;
