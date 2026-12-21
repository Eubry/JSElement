# JSElement API reference

## Supported entry point

```js
import "../lib/JSElement/main.js";
```

`main.js` is the supported consumer entry. It installs the global API and
re-exports the public module API. The matching `main.d.ts` provides the
declarations.

## Module exports

### Runtime exports

#### `ElementAttribute`

```ts
new ElementAttribute(attributes: Record<string, unknown> | null | undefined)
```

Creates a normalized object for DOM attribute, property, and style data.
Supported known properties include:

- `id`
- `name`
- `type`
- `className`
- `title`
- `ariaLabel`
- `value`
- `innerText`
- `set`
- `style`

Additional enumerable properties are preserved. A truthy `innerHTML` value is
discarded. The constructor deletes truthy recognized fields, any string `type`,
and a truthy `innerHTML` from the supplied object, so callers should pass an
object they do not intend to reuse.

### Type exports

| Type | Definition |
| --- | --- |
| `AttributeCollection` | `Record<string, unknown>` |
| `ElementAttributeInput` | `Partial<ElementAttribute>` plus additional attributes |
| `JsElementAttribute` | Declarative element definition |
| `JsElementCollection` | Named `JsTag`/`JsPanel` collection |
| `JsButtonCollection` | Named `JsButton` collection |
| `JsElementType` | `JsTag \| JsPanel \| JsButton` |
| `EventFunction` | Managed event-handler signature |
| `EventFunctionMap` | Named event collections stored in a map |
| `EventCollection` | Event-name-to-handler mapping |
| `JsEvents` | Partial event collection, event name, or `null` |
| `EventData` | Named event registration, event name, or `null` |

`JsTag`, `JsPanel`, and `JsButton` are exported from the module as types only.
Use `Com.Element` for their runtime constructors.

## Global declarations

### `Com`

#### `Com.Body`

The `JsTag` connected to `document.body`.

Important inherited members:

| Member | Type | Purpose |
| --- | --- | --- |
| `add(definitions)` | `void` | Adds one or more children to the container. |
| `c` | `JsElementCollection \| null` | Named regular and panel children. |
| `btn` | `JsButtonCollection \| null` | Named button children. |
| `body` | `HTMLElement \| null` | Native `document.body` element. |
| `set` | controller | Access to attribute, event, and action methods. |
| `parent` | `JsElementType \| null` | Wrapped parent. |
| `type` | `string \| null` | Original JSElement type. |
| `subtype` | `string \| null` | Optional subtype, commonly a button subtype. |
| `del()` | `boolean` | Removes and unregisters the wrapped element; a parent's collection reference remains. |

#### `Com.Style`

The shared `StyleManager`.

| Member | Purpose |
| --- | --- |
| `class` | Add, update, or retrieve class rules. |
| `id` | Add, update, or retrieve ID rules. |
| `tag` | Add, update, or retrieve element rules. |
| `property` | Add custom-property style data. |
| `getRule(collection, name)` | Retrieves a CSS rule by name. |
| `addRule(collection, prefix, rules)` | Adds or updates normal CSS rules. |
| `addProperty(collection, prefix, rules)` | Adds or updates custom-property rules. |

The class, ID, and tag getters are callable:

```js
Com.Style.class(ruleCollection);
Com.Style.class("name");
Com.Style.class("name", ruleData);
```

#### `Com.Container`

The runtime `ContainerManager` constructor. Its methods operate on the
library-wide element and event maps:

- `add(element)`
- `element(element)`
- `data(element)`
- `event(element)`
- `del(element)`

This is lower-level than the normal `Com.Body.add(...)` workflow.

#### `Com.Element`

Runtime constructors for:

- `JsTag`
- `JsPanel`
- `JsButton`

Normal consumer element creation should use `Com.Body.add(...)`. The constructors
are useful for identity, casting, and advanced integrations.

#### `Com.type`

Compatibility-only TypeScript/JSDoc namespace for:

- `JsElementCollection`
- `JsButtonCollection`
- `JsElementType`
- `JsTag`
- `JsPanel`
- `JsButton`

`Com.type` has no runtime value. Prefer module type imports.

## `is`

`is` is the global type-checking utility. It is also available through
`window.is`.

### General guards

| Guard | Target |
| --- | --- |
| `is.a(type, value)` | Constructor-name check plus supported primitive/HTML checks |
| `is.Html(value)` | `HTMLElement` |
| `is.Boolean(value)` | Boolean |
| `is.String(value)` | String |
| `is.Number(value)` | Number |
| `is.Array(value)` | Array |
| `is.Object(value)` | Object or HTML-like object |
| `is.Map(value)` | Map |
| `is.Function(value)` | Callable function |
| `is.RegExp(value)` | Regular expression |
| `is.CSSStyleRule(value)` | CSS style rule |
| `is.CssPropertyRule(value)` | CSS property rule |
| `is.CSSStyleDeclaration(value)` | CSS style declaration |

### JSElement guards

| Guard | Target |
| --- | --- |
| `is.JsTag(value)` | `JsTag` |
| `is.JsPanel(value)` | `JsPanel` |
| `is.JsButton(value)` | `JsButton` |
| `is.DataElement(value)` | Internal `DataElement` |
| `is.DataEvent(value)` | Internal `DataEvent` |
| `is.ElementAttribute(value)` | `ElementAttribute` |

## Color globals

### `window.rgb`

```ts
window.rgb(red: number, green: number, blue: number): string
```

Returns `rgb(red,green,blue)`.

### `window.rgba`

```ts
window.rgba(
	red: number,
	green: number,
	blue: number,
	alpha?: number
): string
```

Returns `rgba(red,green,blue,alpha)`. `alpha` defaults to `1`.

## Element definition

```ts
type JsElementAttribute = {
	id?: string;
	type: string;
	tag?: string | null;
	attr?: ElementAttributeInput | ElementAttribute;
	add?: Record<string, JsElementAttribute> | JsElementAttribute[] | null;
	event?: JsEvents | null;
	addEventListener?: Record<string, EventListener>;
};
```

### `type`

- `jspanel`: panel wrapper.
- `jsbutton`: button wrapper.
- Any other value: native HTML element tag.

### `tag`

Overrides the native tag generated for the requested `type`.

### `attr`

Attribute/property object. Special keys:

| Key | Handling |
| --- | --- |
| `set` | Applied through `setAttribute`. |
| `style` | Applied through `CSSStyleDeclaration`. |
| `innerHTML` | A truthy value is discarded by `ElementAttribute`. |
| Other keys | Assigned to the native element object. |

### `add`

Nested object or array of definitions. Child IDs must be unique in the
applicable child or button collection.

### `event`

Managed event collection used to initialize the `_default` named event set and
activate it immediately.

### `addEventListener`

Record of native event names and listeners applied directly during creation.

## Element classes

### `JsTag` and `JsPanel`

Both support container operations:

```ts
add(definitions): void
readonly c: JsElementCollection | null
readonly btn: JsButtonCollection | null
readonly body: HTMLElement | null
readonly set: EventElement
```

Both also inherit the base member:

```ts
readonly parent: JsElementType | null
readonly type: string | null
readonly subtype: string | null
del(): boolean
```

Each also provides `static cast(value: JsElementType)` for an already
validated JSElement wrapper.

### `JsButton`

`JsButton` extends the base element API and provides:

```ts
readonly body: HTMLElement | null
readonly set: EventAction
get value(): string
set value(value: string)
static cast(value: JsElementType): JsButton
```

For a button, `body` is the inner `<div>` that stores the displayed value. The
button's outer wrapper is the target used internally by `.set.attr`, managed
events, and direct listener methods.

## Controllers

Every wrapped element exposes `.set`.

### Container controller

For `JsTag` and `JsPanel`:

```ts
set event(dta: EventData)
set attr(attributes: ElementAttributeInput)
eventListener(
	type: string,
	listener: EventListener,
	options?: boolean | AddEventListenerOptions
): void
removeEventListener(
	type: string,
	listener: EventListener,
	options?: boolean | EventListenerOptions
): void
```

### Button controller

`JsButton.set` includes the container controller members plus:

```ts
Loading(): boolean
Disabled(): boolean
Dummy(): boolean
Enabled(): boolean
```

## Managed event handlers

```ts
type EventFunction = (
	jsObject: JsElementType,
	dataContainer: object,
	event: Event,
	eventName: string
) => void;
```

Register a named event set:

```js
element.set.event = {
	name: "ready",
	event: {
		click: (jsObject, dataContainer, event, activeName) => {
			// Handle the event.
		}
	}
};
```

Activate it:

```js
element.set.event = "ready";
```

Deactivate the current set:

```js
element.set.event = "";
```

## TypeScript and JSDoc consumers

TypeScript:

```ts
import "../lib/JSElement/main.js";
import type {
	JsElementAttribute,
	JsTag,
	JsButton
} from "../lib/JSElement/main.js";
```

Checked JavaScript:

```js
import "../lib/JSElement/main.js";
/** @import { JsElementAttribute, JsTag, JsButton } from "../lib/JSElement/main.js" */
```

Keep runtime values and type-only imports separate. `JsTag`, `JsPanel`, and
`JsButton` are not runtime exports from the module entry.
