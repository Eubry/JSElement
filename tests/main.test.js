import { beforeAll, describe, expect, it } from "vitest";

let api;
let library;
let globalsAfterApi;

beforeAll(async () => {
	delete globalThis.is;
	delete globalThis.Com;
	delete globalThis.rgb;
	delete globalThis.rgba;

	const injectedStyle=document.createElement("style");
	injectedStyle.id="injected-netskope-style";
	injectedStyle.textContent=".injected-only { display: none; }";
	const applicationStyle=document.createElement("style");
	applicationStyle.setAttribute("data-jselement-style", "");
	applicationStyle.textContent=".existing-application-rule { display: block; }";
	document.head.append(injectedStyle, applicationStyle);

	api = await import("../api/index.js");
	globalsAfterApi = {
		is: globalThis.is,
		Com: globalThis.Com,
		rgb: globalThis.rgb,
		rgba: globalThis.rgba,
	};
	library = await import("@eubry/jselement");
});

describe("public package boundary", () => {
	it("keeps the API barrel side-effect free", () => {
		expect(globalsAfterApi).toEqual({
			is: undefined,
			Com: undefined,
			rgb: undefined,
			rgba: undefined,
		});
		expect(Object.keys(api).sort()).toEqual(["ElementAttribute"]);
	});

	it("exports only intended runtime values from the package root", () => {
		expect(Object.keys(library).sort()).toEqual(["ElementAttribute"]);
	});

	it("installs the documented globals", () => {
		expect(globalThis.is).toBeTypeOf("function");
		expect(globalThis.Com).toBeTypeOf("function");
		expect(globalThis.rgb(10, 20, 30)).toBe("rgb(10,20,30)");
		expect(globalThis.rgba(10, 20, 30, 0.5)).toBe("rgba(10,20,30,0.5)");
		expect(globalThis.Com.Body).toBeDefined();
		expect(globalThis.Com.Element).toEqual(
			expect.objectContaining({
				JsTag: expect.any(Function),
				JsPanel: expect.any(Function),
				JsButton: expect.any(Function),
			}),
		);
	});
});

describe("element creation and metadata", () => {
	it("creates nested panels, tags, and buttons", () => {
		Com.Body.add({
			auditShell: {
				type: "jspanel",
				attr: {
					id: "audit-shell",
					className: "shell",
				},
				add: [
					{
						id: "heading",
						type: "h1",
						attr: { innerText: "Audit" },
					},
					{
						id: "save",
						type: "jsbutton",
						attr: {
							type: "process",
							value: "Save",
						},
					},
				],
			},
		});

		const shell = Com.Body.c?.auditShell;
		const heading = shell?.c?.heading;
		const save = shell?.btn?.save;

		expect(is.JsPanel(shell)).toBe(true);
		expect(is.JsTag(heading)).toBe(true);
		expect(is.JsButton(save)).toBe(true);
		expect(shell?.body?.id).toBe("audit-shell");
		expect(heading?.body?.textContent).toBe("Audit");
		expect(save?.value).toBe("Save");
		expect(save?.subtype).toBe("process");
	});

	it("rejects duplicate child IDs", () => {
		Com.Body.add({
			duplicateAudit: {
				type: "jspanel",
				attr: {},
			},
		});

		expect(() =>
			Com.Body.add({
				duplicateAudit: {
					type: "jspanel",
					attr: {},
				},
			}),
		).toThrow(/already exists/i);
	});

	it("normalizes ElementAttribute data without exposing innerHTML", () => {
		const value = new library.ElementAttribute({
			id: "attribute-id",
			className: "attribute-class",
			innerHTML: "<strong>unsafe</strong>",
			style: { width: 320 },
		});

		expect(value.id).toBe("attribute-id");
		expect(value.className).toBe("attribute-class");
		expect(value.style).toEqual({ width: 320 });
		expect("innerHTML" in value).toBe(false);
		expect(is.ElementAttribute(value)).toBe(true);
	});
});

describe("events and button state", () => {
	it("registers and activates named event sets", () => {
		Com.Body.add({
			eventAudit: {
				type: "jsbutton",
				attr: {
					type: "process",
					value: "Run",
				},
			},
		});

		const button = Com.Body.btn?.eventAudit;
		expect(is.JsButton(button)).toBe(true);
		if (!button) throw new Error("Button was not created.");

		const received = [];
		button.set.event = {
			name: "active",
			event: {
				click: (element, data, event, eventName) => {
					received.push({ element, data, event, eventName });
				},
			},
		};
		button.set.event = "active";
		button.body?.parentElement?.dispatchEvent(
			new globalThis.Event("click"),
		);

		expect(received).toHaveLength(1);
		expect(received[0].element).toBe(button);
		expect(received[0].eventName).toBe("active");
	});

	it("applies and restores loading state", () => {
		Com.Body.add({
			stateAudit: {
				type: "jsbutton",
				attr: {
					type: "simple",
					value: "State",
				},
			},
		});

		const button = Com.Body.btn?.stateAudit;
		expect(is.JsButton(button)).toBe(true);
		if (!button) throw new Error("Button was not created.");

		expect(button.set.Loading()).toBe(true);
		expect(button.body?.parentElement?.hasAttribute("stloading")).toBe(true);
		expect(button.set.Enabled()).toBe(true);
		expect(button.body?.parentElement?.hasAttribute("stloading")).toBe(false);
	});
});

describe("shared styles", () => {
	it("creates and retrieves managed class rules", () => {
		Com.Style.class = {
			"package-audit": {
				display: "grid",
				width: 320,
			},
		};

		const rule = Com.Style.class("package-audit");
		expect(rule?.display).toBe("grid");
		expect(rule?.width).toBe("320px");

		const applicationSheet=document.querySelector("[data-jselement-style]")?.sheet;
		const injectedSheet=document.querySelector("#injected-netskope-style")?.sheet;
		const applicationRules=Array.from(applicationSheet?.cssRules??[]);
		const injectedRules=Array.from(injectedSheet?.cssRules??[]);

		expect(applicationRules.some(
			(candidate)=>candidate.selectorText===".package-audit"
		)).toBe(true);
		expect(injectedRules.some(
			(candidate)=>candidate.selectorText===".package-audit"
		)).toBe(false);
	});
});
