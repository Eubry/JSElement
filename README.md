# JSElement

| Metadata | Value |
| --- | --- |
| Author | Eubry Gomez |
| Version | 1.0.0 |
| Description | Browser and Electron-renderer library for declarative DOM element, event, and style management. |

JSElement is a browser and Electron-renderer library for building and managing
DOM elements through a typed global API. It provides:

- A root `JsTag` wrapper connected to `document.body`.
- Declarative element and child creation.
- Element, style, and event management.
- Runtime type guards through `is`.
- Shared style, container, and element constructors through `Com`.
- TypeScript and JavaScript/JSDoc declarations.

## Public entry point

Consumers should import only the library entry point:

```js
import "../lib/JSElement/main.js";
```

Adjust the relative path to match the consumer project. The `main.js` module
must be loaded in a browser context because importing it initializes global
state from `window` and `document`.

Importing the entry point:

1. Installs the `is`, `Com`, `rgb`, and `rgba` browser globals.
2. Adds library-specific type guards to `is`.
3. Creates the shared `Com.Style` manager.
4. Creates `Com.Body` as the JSElement wrapper for `document.body`.
5. Publishes the supported module exports from the library barrel.

Do not import files from `api/`, `com/`, `container/`, `creator/`, `element/`,
`event/`, or `style/` from consumer code. Those paths are implementation
details and may change.

## Requirements

- A browser or Electron renderer process.
- ES modules.
- An available `window`, `document`, `document.body`, and `document.head`.
- A DOM environment capable of creating and modifying style sheets.

JSElement is not intended for Node-only or server-side rendering. If importing
dynamically, wait until `document.body` exists.

## Reuse in another project

The current repository distributes JSElement as the complete
`lib/JSElement/` source directory. When copying, vendoring, or packaging it:

1. Keep the directory and its internal folder structure together.
2. Keep `main.js` and `main.d.ts` as sibling files.
3. Expose `main.js` as the runtime entry and `main.d.ts` as its declaration
   entry.
4. Do not copy `main.js` alone or expose internal folders as public package
   subpaths.

Importing `main.js` and receiving its sibling declarations preserves the same
runtime and type contract when the library is moved between projects.

## Quick start

```js
import "../lib/JSElement/main.js";

Com.Style.class = {
	"app-shell": {
		width: 640,
		padding: 20
	}
};

Com.Body.add({
	app: {
		type: "jspanel",
		attr: {
			className: "app-shell",
			ariaLabel: "Application content"
		},
		add: [
			{
				id: "title",
				type: "h1",
				attr: { innerText: "JSElement" }
			},
			{
				id: "save",
				type: "jsbutton",
				attr: {
					type: "process",
					value: "Save"
				}
			}
		]
	}
});

const app = Com.Body.c?.app;
const save = app?.btn?.save;

if (is.JsButton(save)) {
	save.set.event = {
		name: "save",
		event: {
			click: element => {
				if (!is.JsButton(element)) return;
				element.set.Loading();

				setTimeout(() => {
					element.set.Enabled();
				}, 1000);
			}
		}
	};
	save.set.event = "save";
}
```

In this example:

- `Com.Body.add(...)` creates the declared DOM structure.
- `Com.Body.c` contains regular child elements, including panels.
- `.btn` contains `jsbutton` children.
- A named event set is registered and then activated.
- `.set.Loading()` and `.set.Enabled()` update button state.

## JavaScript typing

Types are available from the same public entry without creating runtime
exports for the element classes:

```js
import "../lib/JSElement/main.js";
/** @import { JsPanel, JsButton, JsElementAttribute } from "../lib/JSElement/main.js" */

const candidate = Com.Body.c?.app;
/** @type {JsPanel | undefined} */
const root = is.JsPanel(candidate) ? candidate : undefined;

/** @type {JsElementAttribute} */
const definition = {
	type: "jsbutton",
	attr: {
		type: "simple",
		value: "Open"
	}
};
```

## TypeScript typing

```ts
import "../lib/JSElement/main.js";
import type {
	JsPanel,
	JsButton,
	JsElementAttribute
} from "../lib/JSElement/main.js";

const candidate = Com.Body.c?.app;
const root: JsPanel | undefined = is.JsPanel(candidate)
	? candidate
	: undefined;
const button: JsButton | undefined = root?.btn?.save;
```

The global `Com.type.*` namespace remains available for compatibility, but
module type imports are preferred for new code.

## Module exports

The public runtime export is:

- `ElementAttribute`

The public type exports are:

- `EventFunction`
- `EventFunctionMap`
- `EventCollection`
- `AttributeCollection`
- `ElementAttributeInput`
- `JsElementAttribute`
- `JsTag`
- `JsPanel`
- `JsButton`
- `JsElementCollection`
- `JsButtonCollection`
- `JsElementType`
- `EventData`
- `JsEvents`

`JsTag`, `JsPanel`, and `JsButton` are type-only module exports. Their runtime
constructors are available through `Com.Element`.

## Global API overview

### `Com`

| Member | Purpose |
| --- | --- |
| `Com.Body` | Root `JsTag` connected to `document.body`. |
| `Com.Container` | Container manager constructor used by the library storage layer. |
| `Com.Style` | Shared style manager instance. |
| `Com.Element.JsTag` | Runtime `JsTag` constructor. |
| `Com.Element.JsPanel` | Runtime `JsPanel` constructor. |
| `Com.Element.JsButton` | Runtime `JsButton` constructor. |

### `is`

The library installs general type guards such as `is.Html`, `is.Array`,
`is.Object`, `is.Number`, and `is.Function`, plus library-specific guards:

- `is.JsTag(value)`
- `is.JsPanel(value)`
- `is.JsButton(value)`
- `is.DataElement(value)`
- `is.DataEvent(value)`
- `is.ElementAttribute(value)`

### Color helpers

Use the window properties in browser code:

```js
const solid = window.rgb(30, 40, 50);
const transparent = window.rgba(30, 40, 50, 0.5);
```

## Documentation

- [Usage guide](./docs/usage.md)
- [API reference](./docs/api.md)

## Development

From the repository root:

```powershell
npm run check:lib
npm run watch:lib
```

Declaration generation and the full project validation are available through:

```powershell
npm run types:emit
npm run check:types
```

The library is intentionally separated from the Electron application: reusable
changes belong in `lib/JSElement`, while application renderer code belongs in
`main/src/` or `main/data/`.
