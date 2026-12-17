import EventAction from '../event/eventaction.js';
import { JsBase, JsContainer } from './element.js';

/** Represents a collection of JavaScript elements, indexed by string keys.*/
type JsElementCollection = Record<string, JsTag | JsPanel>;

/** Represents a collection of JavaScript buttons, indexed by string keys.*/
type JsButtonCollection = Record<string, JsButton>;

/** Represents a JavaScript element type.*/
type JsElementType = JsTag | JsPanel | JsButton;

// ----- Classes and interfaces -------------------------------------------------------
/** Element of type JsTag - General representation of a tag element in the DOM. */
declare class JsTag extends JsContainer {
	constructor(jsObject?: HTMLElement);
	/** Casts a JsElementType to a JsTag instance.*/
	static cast(value: JsElementType): JsTag;
}

/** Element of type JsPanel - General representation of a panel element in the DOM */
declare class JsPanel extends JsContainer {
	/** Casts a JsElementType to a JsPanel instance.*/
	static cast(value: JsElementType): JsPanel;
}

/** Element of type JsButton - General representation of a button element in the DOM */
declare class JsButton extends JsBase {

	/** Gets the HTML element associated with this button.*/
	readonly body: HTMLElement | null;

	/** Gets the event element associated with this button.*/
	readonly set: EventAction;

	/** Gets the value of this button.*/
	get value(): string;
	/** Sets the value of this button.*/
	set value(value: string);

	/** Casts a JsElementType to a JsButton instance.*/
	static cast(value: JsElementType): JsButton;
}
declare class JsElement {
	/** Element of type JsTag - General representation of a tag element in the DOM */
	JsTag: typeof JsTag;
	/** Element of type JsPanel - General representation of a panel element in the DOM */
	JsPanel: typeof JsPanel;
	/** Element of type JsButton - General representation of a button element in the DOM */
	JsButton: typeof JsButton;
}
declare global {
	namespace is {
		function JsTag(object: unknown): object is JsTag;
		function JsButton(object: unknown): object is JsButton;
		function JsPanel(object: unknown): object is JsPanel;
	}
	/** Global utility object instance `Com`. */
	namespace Com {
        const body: JsTag;
		const Element: JsElement;
		/** Type definitions */
		namespace type {
			export type { 
				JsElementCollection, JsButtonCollection, JsElementType,
				JsTag, JsPanel, JsButton
			};
		}
    }
}

export type { JsElementCollection, JsButtonCollection, JsElementType };
export { JsTag, JsPanel, JsButton };
