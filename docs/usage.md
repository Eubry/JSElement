# JSElement usage guide

## Load the library

JSElement must be loaded from a browser module:

```html
<script type="module" src="./app.js"></script>
```

In `app.js`:

```js
import "../lib/JSElement/main.js";
```

The relative path depends on the location of the consumer file. The module
immediately uses `document.body` and `document.head`, so do not load it in
Node-only code or before the body exists.

Use one import path for the library. ES modules cache the entry point and
subsequent imports do not rerun initialization.

## Create elements

`Com.Body.add(...)` accepts either:

- An object keyed by child ID.
- An array of element definitions.

An element definition supports:

```ts
type ElementDefinition = {
	id?: string;
	type: string;
	tag?: string | null;
	attr?: object;
	add?: Record<string, ElementDefinition> | ElementDefinition[] | null;
	event?: object | string | null;
	addEventListener?: Record<string, EventListener>;
};
```

The two library-specific `type` values are:

- `jspanel`: creates a `JsPanel` and a `div` by default.
- `jsbutton`: creates a `JsButton` and the button wrapper used by the
  library.

Any other non-empty value is used as the HTML tag name. The optional `tag`
property overrides the generated HTML tag.

Object-key definitions are assigned the key as their ID. Array definitions use
their `id` or receive a generated numeric ID.

```js
Com.Body.add({
	shell: {
		type: "jspanel",
		attr: {
			id: "main-shell",
			className: "shell"
		},
		add: {
			heading: {
				type: "h1",
				attr: { innerText: "Dashboard" }
			},
			submit: {
				type: "jsbutton",
				attr: {
					type: "process",
					value: "Submit"
				}
			}
		}
	}
});
```

## Access created elements

Regular and panel children are available through `.c`. Buttons are available
through `.btn`.

```js
const shell = Com.Body.c?.shell;
const heading = shell?.c?.heading;
const submit = shell?.btn?.submit;
```

Every wrapped element also exposes:

```js
shell?.parent;
shell?.type;
shell?.subtype;
shell?.body;
```

- `parent` is the JSElement parent.
- `type` is the original definition type, such as `jspanel` or `div`.
- `subtype` is used by buttons for the custom button type.
- `body` is the native element associated with the wrapper. For `JsTag` and
  `JsPanel`, it is the container element. For `JsButton`, it is the inner
  label/value element; attribute, style, and event operations still target the
  button's outer wrapper.

Use the global guards before narrowing a value:

```js
if (is.JsPanel(shell)) {
	const children = shell.c;
}

if (is.JsButton(submit)) {
	const buttonElement = submit.body;
}
```

## Update attributes and styles

Use `.set.attr` to assign element attributes, DOM properties, and styles:

```js
shell?.set.attr = {
	className: "shell selected",
	title: "Selected application area",
	set: {
		"aria-expanded": "true"
	},
	style: {
		width: 800,
		padding: 16
	}
};
```

`set` values are applied through `setAttribute`. Other values are assigned to
the native element, and `style` values are assigned to its
`CSSStyleDeclaration`.

Known numeric layout properties such as `width`, `height`, and `padding` are
automatically converted to pixel values. Percentage aliases ending in `p`, such
as `widthp`, are converted to percentages.

A truthy `innerHTML` value is discarded by `ElementAttribute`. Prefer
`innerText`, child definitions, or explicit DOM operations.

## Create a managed attribute object

`ElementAttribute` is the only runtime module export:

```js
import { ElementAttribute } from "../lib/JSElement/main.js";

const attributes = new ElementAttribute({
	className: "card",
	ariaLabel: "Card",
	style: { width: 320 }
});
```

The constructor consumes truthy recognized fields (and any string `type`) from
the supplied object. Pass a fresh attributes object when creating an
`ElementAttribute`.

## Register and activate events

### Named event sets

Named event sets can be registered, switched, and disabled without replacing
the native DOM handler.

```js
button.set.event = {
	name: "ready",
	event: {
		click: (element, data, event, eventName) => {
			const state = /** @type {{clicks?: number}} */ (data);
			state.clicks = (state.clicks ?? 0) + 1;
		},
		mouseenter: element => {
			element.set.attr = { className: "active" };
		}
	}
};

button.set.event = "ready";
```

Handler arguments are:

1. `element`: the `JsTag`, `JsPanel`, or `JsButton`.
2. `data`: the persistent object associated with the wrapped element.
3. `event`: the native `Event`.
4. `eventName`: the active named event set.

Assign an empty event name to deactivate the current set:

```js
button.set.event = "";
```

Assigning a data object with a known name and an event collection registers that
set. Assigning a string activates or deactivates a registered set.

### Native listeners

For a direct DOM-style listener, use `eventListener`:

```js
button.set.eventListener("click", event => {
	console.log(event);
});
```

An options object can be passed as the third argument:

```js
button.set.eventListener("click", listener, { once: true });
```

Remove it with `removeEventListener`:

```js
button.set.removeEventListener("click", listener);
```

`addEventListener` can also be included in an element definition:

```js
Com.Body.add({
	output: {
		type: "div",
		addEventListener: {
			click: event => console.log(event)
		}
	}
});
```

## Button state actions

`JsButton.set` exposes event and button-state operations:

```js
button.set.Loading();
button.set.Disabled();
button.set.Dummy();
button.set.Enabled();
```

- `Loading()` adds the `stloading` attribute and deactivates the named event
  set.
- `Disabled()` adds `aria-disabled="true"` and deactivates the named event set.
- `Dummy()` removes state attributes and deactivates the named event set.
- `Enabled()` restores the previous named event set.

The methods do not make the underlying browser element a native `<button>`;
`jsbutton` uses the library's wrapper representation.

## Manage shared styles

Class, ID, and tag rules are managed by `Com.Style`:

```js
Com.Style.class = {
	card: {
		backgroundColor: "#fff",
		borderRadius: 8
	}
};

Com.Style.id = {
	main: {
		display: "grid"
	}
};

Com.Style.tag = {
	header: {
		gridArea: "header"
	}
};
```

The getter form can create or retrieve a rule:

```js
Com.Style.class("card", {
	padding: 16
});

const cardRule = Com.Style.class("card");
```

`cardRule` is the matching `CSSStyleDeclaration` or `null`.

Use `window.rgb` and `window.rgba` for generated color strings:

```js
Com.Style.class = {
	notice: {
		backgroundColor: window.rgba(255, 220, 80, 0.3),
		color: window.rgb(30, 30, 30)
	}
};
```

## Delete wrapped elements

```js
const removed = shell?.del();
```

`del()` removes the native element, clears its event-controller association,
and removes the wrapper from the internal storage map. It does not currently
remove the wrapper reference from its parent's `.c` or `.btn` collection. The
method returns a boolean status from the element API.

## Troubleshooting

### `Com` or `is` is undefined

Confirm that `main.js` finished loading before application code runs. In a normal
module graph, import it before modules that use the globals:

```js
import "../lib/JSElement/main.js";
import "./app.js";
```

### Adding an element does nothing

Confirm that:

- The container is a `JsTag` or `JsPanel`.
- The definition has a non-empty `type`.
- Every explicit object ID is unique within the collection.

### A named event does not run

Register the named set first and then activate it:

```js
element.set.event = { name: "active", event: { click: handler } };
element.set.event = "active";
```

Also confirm the event name is a valid DOM event name.

### Styles are not applied

JSElement reads style rules from the first available style sheet. When no style
sheet exists, it creates a `<style>` element. Keep application styles in
same-origin or otherwise accessible style sheets so their `cssRules` can be
read.
