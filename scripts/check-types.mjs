import { readFileSync, readdirSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import ts from "typescript";
import { countText, errorText, successText } from "./terminal-output.mjs";

const root = process.cwd();
const scopeRoot = readScope();
const sourceDirectories = [
	join(root, "api"),
	join(root, "com"),
	join(root, "container"),
	join(root, "creator"),
	join(root, "element"),
	join(root, "event"),
	join(root, "style"),
];
const directories = scopeRoot ? [scopeRoot] : [root];
const ignoredDirectories = new Set([
	".git",
	".github",
	"coverage",
	"docs",
	"node_modules",
	"scripts",
	"tests",
]);
const elementTypeDeclarations = join(
	root,
	"element",
	"element_type.d.ts",
);

const elementTypeText = readFileSync(elementTypeDeclarations, "utf8");
const errors = [];

const moduleOnlyNames = new Set([
	"JsElementCollection",
	"JsButtonCollection",
	"JsElementType",
	"EventFunction",
	"EventCollection",
	"EventFunctionMap",
	"JsEvents",
	"EventData",
	"JsElementAttribute",
	"JsElementAttributeCollection",
	"JsTag",
	"JsPanel",
	"JsButton",
	"EventElement",
	"EventAction",
]);
const declarationPaths = [
	join(root, "main.d.ts"),
	...sourceDirectories.flatMap(declarationFiles),
];
for (const path of declarationPaths) {
	const source = ts.createSourceFile(
		path,
		readFileSync(path, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	findGlobalTypeLeaks(source, path);
}

const elementTypeNames = [
	"JsElementCollection",
	"JsButtonCollection",
	"JsElementType",
];
for (const name of elementTypeNames) {
	if (!new RegExp(`^type\\s+${name}\\b`, "m").test(elementTypeText)) {
		errors.push(`element_type.d.ts must declare module-local type ${name}.`);
	}
	if (!elementTypeExportsType(name)) {
		errors.push(`element_type.d.ts must export module type ${name}.`);
	}
}

/** @param {string} directory */
function checkJavaScriptTypes(directory) {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			checkJavaScriptTypes(path);
			continue;
		}
		if (!entry.name.endsWith(".js")) continue;

		const source = readFileSync(path, "utf8");
		const runtimeImports = source.matchAll(
			/^\s*import\s*\{([^}]*)\}\s*from\s*["'](?:@eubry\/jselement|[^"']*main\.js)["']/gm,
		);
		for (const match of runtimeImports) {
			const importedNames = match[1].split(",").map((name) => name.trim());
			for (const name of ["JsTag", "JsPanel"]) {
				if (importedNames.includes(name)) {
					errors.push(
						`${relative(root, path)} must use an @import for ${name}, not a runtime import.`,
					);
				}
			}
			if (
				importedNames.includes("JsButton") &&
				!new RegExp(`\\bJsButton\\s*\\.`).test(source)
			) {
				errors.push(
					`${relative(root, path)} imports JsButton only for typing; use @import instead.`,
				);
			}
		}
	}
}

for (const directory of directories) {
	checkJavaScriptTypes(directory);
}

if (errors.length > 0) {
	console.error(errorText("Type structure check failed:"));
	for (const error of errors) console.error(errorText(`- ${error}`));
	console.error(
		`${errorText("Type structure issues reported: ")}${countText(errors.length, process.stderr)}${errorText(".")}`,
	);
	process.exitCode = 1;
} else {
	console.log(successText("Type structure check passed."));
	console.log(
		`${successText("Type structure issues reported: ")}${countText(0)}${successText(".")}`,
	);
}

/**
 * @param {string} directory
 * @returns {string[]}
 */
function declarationFiles(directory) {
	const result = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			result.push(...declarationFiles(path));
		} else if (entry.name.endsWith(".d.ts")) {
			result.push(path);
		}
	}
	return result;
}

/**
 * @param {ts.SourceFile} source
 * @param {string} path
 */
function findGlobalTypeLeaks(source, path) {
	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isModuleDeclaration(node) &&
			(node.flags & ts.NodeFlags.GlobalAugmentation) !== 0 &&
			node.body &&
			ts.isModuleBlock(node.body)
		) {
			for (const statement of node.body.statements) {
				const name =
					(ts.isTypeAliasDeclaration(statement) ||
						ts.isInterfaceDeclaration(statement) ||
						ts.isClassDeclaration(statement)) &&
					statement.name
						? statement.name.text
						: null;
				if (name && moduleOnlyNames.has(name)) {
					const { line } = source.getLineAndCharacterOfPosition(
						statement.getStart(source),
					);
					errors.push(
						`${relative(root, path)}:${line + 1}: ${name} must remain a module-local declaration.`,
					);
				}
			}
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
}

/**
 * @param {string} name
 * @returns {boolean}
 */
function elementTypeExportsType(name) {
	const exportLists = elementTypeText.matchAll(
		/export\s+type\s*\{([^}]+)\}(?:\s*from\s*['"][^'"]+['"])?/g,
	);
	for (const match of exportLists) {
		if (
			match[1]
				.split(",")
				.some((specifier) => {
					const [local, alias] = specifier
						.replace(/^\s*type\s+/, "")
						.trim()
						.split(/\s+as\s+/);
					return (alias ?? local) === name;
				})
		) {
			return true;
		}
	}
	return false;
}

/** @returns {string | null} */
function readScope() {
	const args = process.argv.slice(2);
	if (args.length === 0) return null;
	const scopeArgument = args[0];

	if (!scopeArgument.startsWith("--scope=") || args.length !== 1) {
		console.error(
			errorText("Usage: node scripts/check-types.mjs [--scope=<path>]"),
		);
		process.exit(1);
	}

	const scope = scopeArgument.slice("--scope=".length);
	if (!scope) {
		console.error(errorText("The --scope value must not be empty."));
		process.exit(1);
	}

	const resolvedScope = resolve(root, scope);
	const relativeScope = relative(root, resolvedScope);
	if (
		relativeScope === ".." ||
		relativeScope.startsWith(`..${sep}`) ||
		isAbsolute(relativeScope)
	) {
		console.error(errorText("The --scope path must be inside the repository."));
		process.exit(1);
	}

	return resolvedScope;
}
