import "@eubry/jselement";
import type {
	JsPanel,
	JsButton,
	JsElementAttribute,
	EventFunction,
} from "@eubry/jselement";

const candidate = Com.Body.c?.application;
const panel: JsPanel | undefined = is.JsPanel(candidate)
	? candidate
	: undefined;
const button: JsButton | undefined = panel?.btn?.save;

const definition: JsElementAttribute = {
	type: "jsbutton",
	attr: {
		type: "process",
		value: "Save",
	},
};

const handler: EventFunction = (element, data, event, eventName) => {
	void element;
	void data;
	void event;
	void eventName;
};

// @ts-expect-error Internal package paths are intentionally not exported.
import type { JsTag } from "@eubry/jselement/element/element_type.js";

void button;
void definition;
void handler;
void (null as unknown as JsTag);
