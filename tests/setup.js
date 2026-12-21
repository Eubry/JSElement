import { Window } from "happy-dom";

const browser = new Window({
	url: "https://jselement.test/",
});

globalThis.document = browser.document;
globalThis.HTMLElement = browser.HTMLElement;
globalThis.HTMLCollection = browser.HTMLCollection;
globalThis.Event = browser.Event;
globalThis.MouseEvent = browser.MouseEvent;
globalThis.Node = browser.Node;
globalThis.CSSStyleSheet = browser.CSSStyleSheet;
globalThis.CSSStyleRule = browser.CSSStyleRule;
globalThis.CSSStyleDeclaration = browser.CSSStyleDeclaration;
globalThis.window = globalThis;

for (const eventName of [
	"click",
	"mouseenter",
	"mouseleave",
	"focus",
	"blur",
	"keydown",
	"keyup",
	"input",
	"change",
	"submit",
]) {
	Object.defineProperty(globalThis, `on${eventName}`, {
		value: null,
		configurable: true,
		writable: true,
	});
}
