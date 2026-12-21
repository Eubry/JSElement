import { existsSync, readFileSync } from "node:fs";
import {
	dirname,
	extname,
	isAbsolute,
	join,
	relative,
	resolve,
	sep,
} from "node:path";
import ts from "typescript";
import {
	countText,
	errorText,
	successText,
	supportsColor,
	warningText,
	noteText,
} from "./terminal-output.mjs";

const root = process.cwd();
const watchService = process.argv.includes("--watch-service");
const scopeRoot = readScope();
const typeIdentifiers = new WeakMap();
let nextTypeIdentifier = 1;
/** @type {string[]} */
let scopedFileNames = [];
/** @type {string[]} */
let supportDeclarationFiles = [];
/** @type {ts.Program | null} */
let previousGenerationProgram = null;
/** @type {ts.Program | null} */
let previousComparisonProgram = null;
/** @type {ts.Program | null} */
let previousUnusedProgram = null;
let generationDiagnosticsFound = false;
let generationHasBlockingDiagnostics = false;
let previousComparisonKey = "";
/** @type {string[]} */
let previousComparisonErrors = [];
/** @type {ts.Diagnostic[]} */
let previousComparisonDiagnostics = [];
let currentDiagnosticCount = 0;
const currentDiagnosticKeys = new Set();
/** @type {Map<string, {text: string, languageVersion: ts.ScriptTarget | ts.CreateSourceFileOptions, sourceFile: ts.SourceFile}>} */
const generationSourceFiles = new Map();
/** @type {Map<string, {text: string, languageVersion: ts.ScriptTarget | ts.CreateSourceFileOptions, sourceFile: ts.SourceFile}>} */
const comparisonSourceFiles = new Map();
/** @type {Map<string, {text: string, languageVersion: ts.ScriptTarget | ts.CreateSourceFileOptions, sourceFile: ts.SourceFile}>} */
const unusedSourceFiles = new Map();
const configPath = join(root, "jsconfig.json");
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);

if (configFile.error) {
	reportDiagnostics([configFile.error]);
	process.exit(1);
}

const parsed = ts.parseJsonConfigFileContent(
	configFile.config,
	ts.sys,
	root,
	undefined,
	configPath,
);
if (watchService) {
	startWatchService();
} else {
	process.exitCode = runDeclarationCheck().exitCode;
}

/** @returns {{exitCode: number, issueCount: number}} */
function runDeclarationCheck() {
	currentDiagnosticCount = 0;
	currentDiagnosticKeys.clear();
	generationDiagnosticsFound = false;
	generationHasBlockingDiagnostics = false;
	const currentConfig = ts.parseJsonConfigFileContent(
		configFile.config,
		ts.sys,
		root,
		undefined,
		configPath,
	);
	supportDeclarationFiles = currentConfig.fileNames.filter(
		(fileName) =>
			fileName.endsWith(".d.ts") &&
			/declare\s+global\s*\{/.test(readFileSync(fileName, "utf8")),
	);
	scopedFileNames = [
		...new Set([
			...currentConfig.fileNames,
			...packageJavaScriptFiles(),
		]),
	].filter(isInScope);
	const scopedJavaScriptFiles = scopedFileNames.filter((filePath) =>
		filePath.endsWith(".js"),
	);
	const pairs = scopedJavaScriptFiles
		.map((javaScriptPath) => ({
			javaScriptPath,
			declarationPath: javaScriptPath.slice(0, -3) + ".d.ts",
		}))
		.filter(({ declarationPath }) => existsSync(declarationPath));

	const generatedDeclarations = generateDeclarations(pairs);
	const compatibilityErrors = generatedDeclarations
		? compareDeclarations(pairs, generatedDeclarations)
		: generationHasBlockingDiagnostics
			? []
			: ["JavaScript declarations could not be inferred."];
	const errors = generationDiagnosticsFound
		? ["Scoped JavaScript has TypeScript diagnostics.", ...compatibilityErrors]
		: [...compatibilityErrors];
	if (scopeRoot) {
		for (const javaScriptPath of scopedJavaScriptFiles) {
			if (!existsSync(javaScriptPath.slice(0, -3) + ".d.ts")) {
				errors.push(
					`${relative(root, javaScriptPath)}: Missing sibling declaration file "${relative(root, javaScriptPath.slice(0, -3) + ".d.ts")}".`,
				);
			}
		}
	}
	if (errors.length > 0) {
		const issueCount =
			currentDiagnosticCount + compatibilityIssueCount(errors);
		console.error(errorText("Declaration compatibility check failed:"));
		for (const error of errors) console.error(errorText(`- ${error}`));
		console.error(
			`${errorText("Declaration issues reported: ")}${countText(issueCount, process.stderr)}${errorText(".")}`,
		);
		return { exitCode: 1, issueCount };
	}

	console.log(
		successText(
			`Declaration compatibility check passed for ${pairs.length} module(s).`,
		),
	);
	console.log(
		`${successText("Declaration issues reported: ")}${countText(0)}${successText(".")}`,
	);
	return { exitCode: 0, issueCount: 0 };
}

function startWatchService() {
	process.send?.({ type: "ready" });
	process.on("message", (message) => {
		if (!isServiceRequest(message)) return;
		const result = runDeclarationCheck();
		process.send?.({
			type: "result",
			requestId: message.requestId,
			...result,
		});
	});
}

/** @param {string[]} errors */
function compatibilityIssueCount(errors) {
	const summaryOnlyErrors = new Set([
		"Scoped JavaScript has TypeScript diagnostics.",
		"Scoped declarations have TypeScript diagnostics.",
	]);
	return errors.filter((error) => !summaryOnlyErrors.has(error)).length;
}

/**
 * @param {unknown} message
 * @returns {message is {type: "check", requestId: number}}
 */
function isServiceRequest(message) {
	return (
		typeof message === "object" &&
		message !== null &&
		"type" in message &&
		message.type === "check" &&
		"requestId" in message &&
		typeof message.requestId === "number"
	);
}

/**
 * @param {{javaScriptPath: string, declarationPath: string}[]} modulePairs
 * @returns {Map<string, string> | null}
 */
function generateDeclarations(modulePairs) {
	const options = {
		...parsed.options,
		...(scopeRoot
			? { noUnusedLocals: true, noUnusedParameters: true }
			: {}),
		allowJs: true,
		checkJs: true,
		declaration: true,
		emitDeclarationOnly: true,
		noEmit: false,
		noEmitOnError: false,
		outDir: join(root, ".declaration-compatibility"),
		rootDir: root,
	};
	const host = ts.createCompilerHost(options);
	const originalFileExists = host.fileExists.bind(host);
	const originalReadFile = host.readFile.bind(host);
	const originalGetSourceFile = host.getSourceFile.bind(host);
	const hiddenDeclarations = new Set(
		modulePairs.map(({ declarationPath }) =>
			normalizedPath(declarationPath),
		),
	);
	const ambientDeclarations = modulePairs
		.map(({ declarationPath }) => ({
			declarationPath,
			text: readFileSync(declarationPath, "utf8"),
		}))
		.filter(({ text }) => /declare\s+global\s*\{/.test(text))
		.map(({ declarationPath, text }) => ({
			path: declarationPath.replace(/\.d\.ts$/, ".__ambient__.d.ts"),
			text,
		}));
	const ambientByPath = new Map(
		ambientDeclarations.map(({ path, text }) => [normalizedPath(path), text]),
	);

	host.fileExists = (fileName) => {
		const normalized = normalizedPath(fileName);
		if (ambientByPath.has(normalized)) return true;
		return hiddenDeclarations.has(normalized)
			? false
			: originalFileExists(fileName);
	};
	host.readFile = (fileName) => {
		const normalized = normalizedPath(fileName);
		return ambientByPath.get(normalized) ??
			(hiddenDeclarations.has(normalized)
				? undefined
				: originalReadFile(fileName));
	};
	host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
		const normalized = normalizedPath(fileName);
		const ambientText = ambientByPath.get(normalized);
		if (ambientText !== undefined) {
			return cachedSourceFile(
				generationSourceFiles,
				fileName,
				ambientText,
				languageVersion,
			);
		}
		if (hiddenDeclarations.has(normalized)) return undefined;
		const text = originalReadFile(fileName);
		return text === undefined
			? originalGetSourceFile(
					fileName,
					languageVersion,
					onError,
					shouldCreate,
				)
			: cachedSourceFile(
					generationSourceFiles,
					fileName,
					text,
					languageVersion,
				);
	};

	const rootNames = [
		...modulePairs.map(({ javaScriptPath }) => javaScriptPath),
		...includedDeclarationFiles().filter(
			(fileName) =>
				fileName.endsWith(".d.ts") &&
				!hiddenDeclarations.has(normalizedPath(fileName)),
		),
		...ambientDeclarations.map(({ path }) => path),
	];
	const program = ts.createProgram(
		rootNames,
		options,
		host,
		previousGenerationProgram ?? undefined,
	);
	previousGenerationProgram = program;
	const diagnostics = uniqueDiagnostics([
		...ts.getPreEmitDiagnostics(program),
		...(scopeRoot ? unusedJsDiagnostics() : []),
	]).filter(
		(diagnostic) => !isSyntheticJsDocImportDiagnostic(diagnostic),
	);

	if (diagnostics.length > 0) {
		generationDiagnosticsFound = true;
		generationHasBlockingDiagnostics = diagnostics.some(
			(diagnostic) => !isUnusedDiagnostic(diagnostic),
		);
		if (generationHasBlockingDiagnostics) {
			reportDiagnostics(diagnostics);
			return null;
		}
	}

	const generatedByDeclaration = new Map();
	const declarationByJavaScript = new Map(
		modulePairs.map(({ javaScriptPath, declarationPath }) => [
			normalizedPath(javaScriptPath),
			declarationPath,
		]),
	);
	const emitResult = program.emit(
		undefined,
		(_fileName, data, _writeByteOrderMark, _onError, sourceFiles) => {
			for (const sourceFile of sourceFiles ?? []) {
				const declarationPath = declarationByJavaScript.get(
					normalizedPath(sourceFile.fileName),
				);
				if (declarationPath) {
					generatedByDeclaration.set(
						declarationPath,
						normalizeGeneratedAmbientSpecifiers(data),
					);
				}
			}
		},
		undefined,
		true,
	);

	if (emitResult.emitSkipped || emitResult.diagnostics.length > 0) {
		generationDiagnosticsFound = true;
		generationHasBlockingDiagnostics =
			generationHasBlockingDiagnostics ||
			emitResult.diagnostics.some(
				(diagnostic) => !isUnusedDiagnostic(diagnostic),
			);
		reportDiagnostics(emitResult.diagnostics);
		return null;
	}

	if (diagnostics.length > 0) {
		reportGenerationDiagnostics(
			diagnostics,
			generatedByDeclaration,
			declarationByJavaScript,
		);
	}

	return generatedByDeclaration;
}

/** @param {string} declarationText */
function normalizeGeneratedAmbientSpecifiers(declarationText) {
	return declarationText.replace(
		/\.__ambient__(?=(?:\.[cm]?js)?["'])/g,
		"",
	);
}

/**
 * @param {ts.Diagnostic} diagnostic
 */
function isSyntheticJsDocImportDiagnostic(diagnostic) {
	if (
		!isUnusedDiagnostic(diagnostic) ||
		!diagnostic.file ||
		!diagnostic.file.fileName.endsWith(".js") ||
		diagnostic.start === undefined
	) {
		return false;
	}

	const sourceText = diagnostic.file.getFullText();
	const commentStart = sourceText.lastIndexOf("/**", diagnostic.start);
	const commentEnd = sourceText.indexOf("*/", diagnostic.start);
	if (
		commentStart < 0 ||
		commentEnd < diagnostic.start ||
		!sourceText.slice(commentStart, commentEnd).includes("@import")
	) {
		return false;
	}

	const importedNames = jsDocImportNames(
		sourceText.slice(commentStart, commentEnd),
	);
	if (importedNames.length === 0) return false;

	const referencedNames = referencedJsDocTypeNames(
		diagnostic.file,
		new Set(importedNames),
	);
	const message = ts.flattenDiagnosticMessageText(
		diagnostic.messageText,
		" ",
	);
	const reportedName =
		/^'(.+)' is declared but never used\.$/.exec(message)?.[1] ??
		/^'(.+)' is declared but its value is never read\.$/.exec(message)?.[1];

	return diagnostic.code === 6192
		? importedNames.every((name) => referencedNames.has(name))
		: Boolean(reportedName && referencedNames.has(reportedName));
}

/**
 * @param {ts.SourceFile} source
 * @param {Set<string>} candidates
 * @returns {Set<string>}
 */
function referencedJsDocTypeNames(source, candidates) {
	const result = new Set();

	/** @param {ts.Node} node */
	function visit(node) {
		for (const tag of ts.getJSDocTags(node)) {
			const typeNode = jsDocTagTypeNode(tag);
			if (!typeNode) continue;

			/** @param {ts.Node} typeNode */
			function visitType(typeNode) {
				if (
					ts.isIdentifier(typeNode) &&
					candidates.has(typeNode.text)
				) {
					result.add(typeNode.text);
				}
				ts.forEachChild(typeNode, visitType);
			}

			visitType(typeNode);
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/** @param {ts.JSDocTag} tag @returns {ts.Node | undefined} */
function jsDocTagTypeNode(tag) {
	if (
		ts.isJSDocReturnTag(tag) ||
		ts.isJSDocTypeTag(tag) ||
		ts.isJSDocParameterTag(tag) ||
		ts.isJSDocPropertyTag(tag) ||
		ts.isJSDocTypedefTag(tag) ||
		ts.isJSDocCallbackTag(tag) ||
		ts.isJSDocOverloadTag(tag) ||
		ts.isJSDocThisTag(tag) ||
		ts.isJSDocEnumTag(tag) ||
		ts.isJSDocThrowsTag(tag) ||
		ts.isJSDocSatisfiesTag(tag)
	) {
		return tag.typeExpression;
	}
	return undefined;
}

/** @returns {ts.Diagnostic[]} */
function unusedJsDiagnostics() {
	const options = {
		...parsed.options,
		allowJs: true,
		checkJs: true,
		noEmit: true,
		noUnusedLocals: true,
		noUnusedParameters: true,
	};
	const host = ts.createCompilerHost(options);
	const originalReadFile = host.readFile.bind(host);
	const originalGetSourceFile = host.getSourceFile.bind(host);

	host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
		const text = originalReadFile(fileName);
		return text === undefined
			? originalGetSourceFile(
					fileName,
					languageVersion,
					onError,
					shouldCreate,
				)
			: cachedSourceFile(
					unusedSourceFiles,
					fileName,
					text,
					languageVersion,
				);
	};

	const rootNames = [
		...new Set([
			...scopedFileNames,
			...supportDeclarationFiles,
		]),
	];
	const program = ts.createProgram(
		rootNames,
		options,
		host,
		previousUnusedProgram ?? undefined,
	);
	previousUnusedProgram = program;
	return ts
		.getPreEmitDiagnostics(program)
		.filter(
			(diagnostic) =>
				isUnusedDiagnostic(diagnostic) &&
				diagnostic.file &&
				isInScope(diagnostic.file.fileName),
		);
}

/** @param {ts.Diagnostic[]} diagnostics */
function uniqueDiagnostics(diagnostics) {
	const result = new Map();
	for (const diagnostic of diagnostics) {
		result.set(diagnosticKey(diagnostic), diagnostic);
	}
	return [...result.values()];
}

/** @param {ts.Diagnostic} diagnostic */
function diagnosticKey(diagnostic) {
	return [
		diagnostic.code,
		diagnostic.file ? normalizedPath(diagnostic.file.fileName) : "",
		diagnostic.start ?? "",
		diagnostic.length ?? "",
		ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
	].join("\0");
}

/**
 * @param {readonly ts.Diagnostic[]} diagnostics
 * @param {Map<string, string>} generatedDeclarations
 * @param {Map<string, string>} declarationByJavaScript
 */
function reportGenerationDiagnostics(
	diagnostics,
	generatedDeclarations,
	declarationByJavaScript,
) {
	reportDiagnostics(diagnostics);

	const notes = new Set();
	for (const diagnostic of diagnostics) {
		const symbolNames = retainedJsDocImportNames(
			diagnostic,
			generatedDeclarations,
			declarationByJavaScript,
		);
		if (!diagnostic.file) continue;
		for (const symbolName of symbolNames) {
			notes.add(
				`${relative(root, diagnostic.file.fileName)}: "${symbolName}" is still present as a type in the inferred declaration; TypeScript only marks its JSDoc @import as unused.`,
			);
		}
	}

	for (const note of notes) console.warn(noteText(`- ${note}`));
}

/**
 * @param {ts.Diagnostic} diagnostic
 * @param {Map<string, string>} generatedDeclarations
 * @param {Map<string, string>} declarationByJavaScript
 * @returns {string[]}
 */
function retainedJsDocImportNames(
	diagnostic,
	generatedDeclarations,
	declarationByJavaScript,
) {
	if (
		!isUnusedDiagnostic(diagnostic) ||
		!diagnostic.file ||
		diagnostic.start === undefined
	) {
		return [];
	}

	const declarationPath = declarationByJavaScript.get(
		normalizedPath(diagnostic.file.fileName),
	);
	const generatedDeclaration = declarationPath
		? generatedDeclarations.get(declarationPath)
		: undefined;
	if (!generatedDeclaration) return [];

	const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, " ");
	const symbolName =
		/^'(.+)' is declared but never used\.$/.exec(message)?.[1] ??
		/^'(.+)' is declared but its value is never read\.$/.exec(message)?.[1];
	if (diagnostic.code !== 6192 && !symbolName) return [];

	const sourceText = diagnostic.file.getFullText();
	const commentStart = sourceText.lastIndexOf("/**", diagnostic.start);
	const commentEnd = sourceText.indexOf("*/", diagnostic.start);
	if (
		commentStart < 0 ||
		commentEnd < diagnostic.start ||
		!sourceText.slice(commentStart, commentEnd).includes("@import")
	) {
		return [];
	}

	const candidates = symbolName
		? [symbolName]
		: jsDocImportNamesAt(
				sourceText.slice(commentStart, commentEnd),
				diagnostic.start - commentStart,
			);
	return candidates.filter((name) =>
		declarationImportsType(generatedDeclaration, name),
	);
}

/**
 * @param {string} declarationText
 * @param {string} symbolName
 */
function declarationImportsType(declarationText, symbolName) {
	const sourceFile = ts.createSourceFile(
		"__inferred__.d.ts",
		declarationText,
		ts.ScriptTarget.Latest,
		false,
		ts.ScriptKind.TS,
	);
	for (const statement of sourceFile.statements) {
		if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
		const bindings = statement.importClause.namedBindings;
		if (
			statement.importClause.name?.text === symbolName ||
			(bindings &&
				(ts.isNamespaceImport(bindings)
					? bindings.name.text === symbolName
					: bindings.elements.some(
							(element) => element.name.text === symbolName,
						)))
		) {
			return true;
		}
	}
	return false;
}

/** @param {string} commentText */
function jsDocImportNames(commentText) {
	const normalized = commentText.replace(/^\s*\*/gm, " ");
	const names = new Set();
	for (const match of normalized.matchAll(
		/@import\s+([\s\S]*?)\s+from\s+["'][^"']+["']/g,
	)) {
		const specifier = match[1].trim();
		if (!specifier.startsWith("{")) {
			names.add(specifier.replace(/\s+type$/, "").trim());
			continue;
		}

		for (const item of specifier
			.slice(1, specifier.indexOf("}", 1))
			.split(",")) {
			const cleaned = item.replace(/^\s*type\s+/, "").trim();
			if (!cleaned) continue;
			const pieces = cleaned.split(/\s+as\s+/);
			names.add((pieces.at(-1) ?? cleaned).trim());
		}
	}
	return [...names].filter(Boolean);
}

/**
 * @param {string} commentText
 * @param {number} offset
 */
function jsDocImportNamesAt(commentText, offset) {
	const starts = [...commentText.matchAll(/@import/g)];
	let selectedIndex = 0;
	for (let index = 0; index < starts.length; index += 1) {
		if ((starts[index].index ?? 0) <= offset) selectedIndex = index;
	}
	const start = starts[selectedIndex]?.index ?? 0;
	const end = starts[selectedIndex + 1]?.index ?? commentText.length;
	return jsDocImportNames(commentText.slice(start, end));
}

/** @param {ts.Diagnostic} diagnostic */
function isUnusedDiagnostic(diagnostic) {
	return (
		diagnostic.code === 6133 ||
		diagnostic.code === 6192 ||
		diagnostic.code === 6196
	);
}

/**
 * @param {{javaScriptPath: string, declarationPath: string}[]} modulePairs
 * @param {Map<string, string>} generatedDeclarations
 * @returns {string[]}
 */
function compareDeclarations(modulePairs, generatedDeclarations) {
	const comparisonKey = comparisonInputKey(
		modulePairs,
		generatedDeclarations,
	);
	if (watchService && comparisonKey === previousComparisonKey) {
		if (previousComparisonDiagnostics.length > 0) {
			reportDiagnostics(previousComparisonDiagnostics);
		}
		return [...previousComparisonErrors];
	}

	const extension = ".d.ts";
	const generatedFiles = modulePairs.map((pair) => {
		const virtualPath =
			pair.declarationPath.slice(0, -extension.length) +
			".__generated__.d.ts";
		return {
			...pair,
			virtualPath,
			generatedText: generatedDeclarations.get(pair.declarationPath) ?? null,
		};
	});
	const generatedByPath = new Map(
		generatedFiles.map(({ virtualPath, generatedText }) => [
			normalizedPath(virtualPath),
			generatedText,
		]),
	);
	const options = {
		...parsed.options,
		...(scopeRoot
			? { noUnusedLocals: true, noUnusedParameters: true }
			: {}),
		allowJs: false,
		checkJs: false,
		noEmit: true,
	};
	const host = ts.createCompilerHost(options);
	const originalFileExists = host.fileExists.bind(host);
	const originalReadFile = host.readFile.bind(host);
	const originalGetSourceFile = host.getSourceFile.bind(host);

	host.fileExists = (fileName) =>
		generatedByPath.has(normalizedPath(fileName)) ||
		originalFileExists(fileName);
	host.readFile = (fileName) =>
		generatedByPath.get(normalizedPath(fileName)) ??
		originalReadFile(fileName);
	host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
		const generatedText = generatedByPath.get(normalizedPath(fileName));
		if (generatedText !== undefined && generatedText !== null) {
			return cachedSourceFile(
				comparisonSourceFiles,
				fileName,
				generatedText,
				languageVersion,
			);
		}
		const text = originalReadFile(fileName);
		return text === undefined
			? originalGetSourceFile(
					fileName,
					languageVersion,
					onError,
					shouldCreate,
				)
			: cachedSourceFile(
					comparisonSourceFiles,
					fileName,
					text,
					languageVersion,
				);
	};

	const declarationRoots = includedDeclarationFiles();
	const program = ts.createProgram(
		[
			...declarationRoots,
			...generatedFiles.map(({ virtualPath }) => virtualPath),
		],
		options,
		host,
		previousComparisonProgram ?? undefined,
	);
	previousComparisonProgram = program;
	const diagnostics = ts.getPreEmitDiagnostics(program);
	const generatedDiagnostics = diagnostics.filter((diagnostic) =>
		diagnostic.file
			? generatedByPath.has(normalizedPath(diagnostic.file.fileName))
			: false,
	);
	const scopedDeclarationFiles = new Set(
		scopedFileNames
			.filter((fileName) => fileName.endsWith(".d.ts"))
			.map(normalizedPath),
	);
	const declarationDiagnostics = diagnostics.filter(
		(diagnostic) =>
			diagnostic.file &&
			scopedDeclarationFiles.has(normalizedPath(diagnostic.file.fileName)) &&
			!generatedByPath.has(normalizedPath(diagnostic.file.fileName)),
	);

	if (generatedDiagnostics.length > 0) {
		reportDiagnostics(generatedDiagnostics);
	}
	if (declarationDiagnostics.length > 0) {
		reportDiagnostics(declarationDiagnostics);
	}
	previousComparisonDiagnostics = [
		...generatedDiagnostics,
		...declarationDiagnostics,
	];

	const checker = program.getTypeChecker();
	const errors = unusedDeclarationImportErrors(
		checker,
		program,
		scopedFileNames.filter((fileName) => fileName.endsWith(".d.ts")),
	);
	if (declarationDiagnostics.length > 0) {
		errors.push("Scoped declarations have TypeScript diagnostics.");
	}
	for (const {
		virtualPath,
		declarationPath,
		generatedText,
		javaScriptPath,
	} of generatedFiles) {
		const prefix = relative(root, declarationPath);
		if (generatedText === null) {
			errors.push(`${prefix}: JavaScript declaration could not be inferred.`);
			continue;
		}
		if (/\.?__ambient__/.test(generatedText)) {
			errors.push(
				`${prefix}: Generated declaration leaks the synthetic ambient module identity`,
			);
			continue;
		}
		if (
			generatedDiagnostics.some((diagnostic) =>
				diagnostic.file
					? samePath(diagnostic.file.fileName, virtualPath)
					: false,
			)
		) {
			errors.push(`${prefix}: Generated declaration is not valid TypeScript.`);
			continue;
		}

		const generatedSource = program.getSourceFile(virtualPath);
		const declaredSource = program.getSourceFile(declarationPath);
		if (!generatedSource || !declaredSource) {
			errors.push(`${prefix}: Unable to load declarations for comparison.`);
			continue;
		}

		for (const error of compareModuleDeclarations(
			checker,
			declaredSource,
			generatedSource,
			generatedText,
			javaScriptPath,
		)) {
			errors.push(`${prefix}: ${error}`);
		}
		for (const error of compareIsAugmentations(
			javaScriptPath,
			declarationPath,
		)) {
			errors.push(`${prefix}: ${error}`);
		}
		for (const error of compareGlobalNamespaceAugmentations(
			javaScriptPath,
			declarationPath,
			"Com",
		)) {
			errors.push(`${prefix}: ${error}`);
		}
		for (const error of globalCompositionRootErrors(
			javaScriptPath,
			declarationPath,
		)) {
			errors.push(`${prefix}: ${error}`);
		}
	}
	previousComparisonKey = comparisonKey;
	previousComparisonErrors = [...errors];
	return errors;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Program} program
 * @param {string[]} declarationPaths
 * @returns {string[]}
 */
function unusedDeclarationImportErrors(checker, program, declarationPaths) {
	const errors = [];

	for (const declarationPath of declarationPaths) {
		const source = program.getSourceFile(resolve(declarationPath));
		if (!source) continue;

		for (const statement of source.statements) {
			const bindings = declarationImportBindings(statement);
			if (bindings.length === 0) continue;

			const moduleText = declarationImportModule(statement);
			for (const binding of bindings) {
				const importSymbol = checker.getSymbolAtLocation(binding);
				if (
					!importSymbol ||
					declarationImportIsUsed(
						checker,
						source,
						statement,
						importSymbol,
					)
				) {
					continue;
				}

				const { line, character } = source.getLineAndCharacterOfPosition(
					binding.getStart(source),
				);
				errors.push(
					`${relative(root, declarationPath)}:${line + 1}:${character + 1}: unused declaration import "${binding.text}"${moduleText ? ` from "${moduleText}"` : ""}`,
				);
			}
		}
	}

	return errors;
}

/**
 * @param {ts.Statement} statement
 * @returns {ts.Identifier[]}
 */
function declarationImportBindings(statement) {
	if (ts.isImportEqualsDeclaration(statement)) return [statement.name];
	if (!ts.isImportDeclaration(statement) || !statement.importClause) return [];

	const bindings = [];
	if (statement.importClause.name) bindings.push(statement.importClause.name);
	const namedBindings = statement.importClause.namedBindings;
	if (!namedBindings) return bindings;
	if (ts.isNamespaceImport(namedBindings)) return [...bindings, namedBindings.name];
	return [...bindings, ...namedBindings.elements.map((element) => element.name)];
}

/** @param {ts.Statement} statement */
function declarationImportModule(statement) {
	if (
		ts.isImportDeclaration(statement) &&
		ts.isStringLiteralLike(statement.moduleSpecifier)
	) {
		return statement.moduleSpecifier.text;
	}
	if (ts.isImportEqualsDeclaration(statement)) {
		return statement.moduleReference.getText();
	}
	return null;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.SourceFile} source
 * @param {ts.Statement} importStatement
 * @param {ts.Symbol} importSymbol
 */
function declarationImportIsUsed(
	checker,
	source,
	importStatement,
	importSymbol,
) {
	let used = false;

	/** @param {ts.Node} node */
	function visit(node) {
		if (used) return;
		if (ts.isExportSpecifier(node)) {
			used =
				checker.getExportSpecifierLocalTargetSymbol(node) ===
				importSymbol;
			if (used) return;
		}
		if (
			ts.isIdentifier(node) &&
			checker.getSymbolAtLocation(node) === importSymbol
		) {
			used = true;
			return;
		}
		ts.forEachChild(node, visit);
	}

	for (const statement of source.statements) {
		if (statement === importStatement) continue;
		visit(statement);
		if (used) break;
	}
	return used;
}

/**
 * @param {{javaScriptPath: string, declarationPath: string}[]} modulePairs
 * @param {Map<string, string>} generatedDeclarations
 */
function comparisonInputKey(modulePairs, generatedDeclarations) {
	const entries = [];

	for (const declarationPath of scopedFileNames.filter((fileName) =>
		fileName.endsWith(".d.ts"),
	)) {
		entries.push(
			`${normalizedPath(declarationPath)}\0${readFileSync(declarationPath, "utf8")}`,
		);
	}
	for (const { declarationPath } of modulePairs) {
		entries.push(
			`generated:${normalizedPath(declarationPath)}\0${generatedDeclarations.get(declarationPath) ?? ""}`,
		);
	}
	for (const { javaScriptPath } of modulePairs) {
		entries.push(
			`javascript:${normalizedPath(javaScriptPath)}\0${readFileSync(javaScriptPath, "utf8")}`,
		);
	}
	return entries.sort().join("\0");
}

/**
 * @param {string} javaScriptPath
 * @param {string} declarationPath
 * @returns {string[]}
 */
function compareIsAugmentations(javaScriptPath, declarationPath) {
	if (isBaseGlobalPair(javaScriptPath, declarationPath)) return [];
	const source = ts.createSourceFile(
		javaScriptPath,
		readFileSync(javaScriptPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
	const declaredSource = ts.createSourceFile(
		declarationPath,
		readFileSync(declarationPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	const runtime = staticIsMembers(source);
	for (const [name, signature] of runtimeIsAssignments(source)) {
		runtime.set(name, signature);
	}
	const declarations = globalIsDeclarations(declaredSource);
	const messages = [];

	for (const [name, implementation] of runtime) {
		const signatures = declarations.get(name) ?? [];
		if (signatures.length === 0) {
			messages.push(
				`is.${name} is assigned in the JavaScript module but missing from declare global { namespace is }`,
			);
			continue;
		}

		const mismatches = signatures
			.map((signature) =>
				compareIsSignature(implementation, signature),
			)
			.filter((message) => message !== null);
		if (mismatches.length === signatures.length) {
			messages.push(
				`is.${name} has an incompatible declaration (${mismatches[0]})`,
			);
		}
	}

	for (const name of declarations.keys()) {
		if (!runtime.has(name)) {
			messages.push(
				`is.${name} is declared in this declaration file but not implemented in the sibling JavaScript module`,
			);
		}
	}

	return messages;
}

/**
 * @param {string} javaScriptPath
 * @param {string} declarationPath
 */
function isBaseGlobalPair(javaScriptPath, declarationPath) {
	const baseJavaScript = join(
		root,
		"com",
		"com.js",
	);
	return (
		samePath(javaScriptPath, baseJavaScript) &&
		samePath(declarationPath, baseJavaScript.slice(0, -3) + ".d.ts")
	);
}

/**
 * @param {string} javaScriptPath
 * @param {string} declarationPath
 * @returns {string[]}
 */
function globalCompositionRootErrors(javaScriptPath, declarationPath) {
	const barrelJavaScript = join(
		root,
		"api",
		"index.js",
	);
	const barrelDeclaration = barrelJavaScript.slice(0, -3) + ".d.ts";
	const mainJavaScript = join(
		root,
		"main.js",
	);
	const mainDeclaration = mainJavaScript.slice(0, -3) + ".d.ts";
	const baseJavaScript = join(
		root,
		"com",
		"com.js",
	);
	const baseDeclaration = baseJavaScript.slice(0, -3) + ".d.ts";
	if (
		samePath(javaScriptPath, barrelJavaScript) &&
		samePath(declarationPath, barrelDeclaration)
	) {
		const source = ts.createSourceFile(
			javaScriptPath,
			readFileSync(javaScriptPath, "utf8"),
			ts.ScriptTarget.Latest,
			true,
			ts.ScriptKind.JS,
		);
		const forbiddenImports = new Set([
			normalizedPath(baseJavaScript),
			normalizedPath(mainJavaScript),
		]);
		const messages = [];

		for (const statement of source.statements) {
			if (
				!ts.isImportDeclaration(statement) &&
				!ts.isExportDeclaration(statement)
			) {
				continue;
			}
			const specifier = statement.moduleSpecifier;
			if (!specifier || !ts.isStringLiteralLike(specifier)) continue;
			const resolved = resolveJavaScriptModule(
				javaScriptPath,
				specifier.text,
			);
			if (resolved && forbiddenImports.has(normalizedPath(resolved))) {
				messages.push(
					`The export-only barrel must not load ${relative(root, resolved)} because it installs globals`,
				);
			}
		}

		const runtimeIs = runtimeIsAssignments(source);
		const runtimeCom = globalNamespaceAssignments(source, "Com");
		const windowGlobals = windowAssignments(javaScriptPath);
		if (
			runtimeIs.size > 0 ||
			runtimeCom.size > 0 ||
			windowGlobals.size > 0
		) {
			messages.push(
				"The export-only barrel must not install global values",
			);
		}

		const declaredSource = ts.createSourceFile(
			declarationPath,
			readFileSync(declarationPath, "utf8"),
			ts.ScriptTarget.Latest,
			true,
			ts.ScriptKind.TS,
		);
		if (hasGlobalAugmentation(declaredSource)) {
			messages.push(
				"The export-only API declaration must not use declare global",
			);
		}
		return messages;
	}

	if (
		samePath(javaScriptPath, mainJavaScript) &&
		samePath(declarationPath, mainDeclaration)
	) {
		return [];
	}

	if (
		samePath(javaScriptPath, baseJavaScript) &&
		samePath(declarationPath, baseDeclaration)
	) {
		const windowGlobals = windowAssignments(javaScriptPath);
		const expectedGlobals = new Set(["is", "Com", "rgba", "rgb"]);
		const messages = [];
		for (const name of expectedGlobals) {
			if (!windowGlobals.has(name)) {
				messages.push(`Base global window.${name} is not installed by com.js`);
			}
		}
		for (const name of windowGlobals.keys()) {
			if (!expectedGlobals.has(name)) {
				messages.push(
					`Window.${name} installation must be moved from com.js to main.js`,
				);
			}
		}
		return messages;
	}

	const source = ts.createSourceFile(
		javaScriptPath,
		readFileSync(javaScriptPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
	const declaredSource = ts.createSourceFile(
		declarationPath,
		readFileSync(declarationPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	const messages = [];
	const runtimeIs = runtimeIsAssignments(source);
	const runtimeCom = globalNamespaceAssignments(source, "Com");
	const windowGlobals = windowAssignments(javaScriptPath);

	if (runtimeIs.size > 0) {
		messages.push(
			"is.* registrations must be centralized in main.js",
		);
	}
	if (runtimeCom.size > 0) {
		messages.push(
			"Com.* registrations must be centralized in main.js",
		);
	}
	if (
		[...windowGlobals.keys()].some(
			(name) => name === "is" || name === "Com" || name === "rgba" || name === "rgb",
		)
	) {
		messages.push(
			"window global installation must be centralized in main.js",
		);
	}

	const declaredIs = globalIsDeclarations(declaredSource);
	const declaredCom = globalNamespaceMembers(declaredSource, "Com");
	if (declaredIs.size > 0) {
		messages.push(
			"namespace is declarations must be centralized in main.d.ts",
		);
	}
	if (declaredCom.size > 0) {
		messages.push(
			"namespace Com declarations must be centralized in main.d.ts",
		);
	}

	return messages;
}

/** @param {ts.SourceFile} source */
function hasGlobalAugmentation(source) {
	let found = false;

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isModuleDeclaration(node) &&
			(node.flags & ts.NodeFlags.GlobalAugmentation) !== 0
		) {
			found = true;
			return;
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return found;
}

/**
 * @param {string} javaScriptPath
 * @param {string} declarationPath
 * @param {string} namespaceName
 * @returns {string[]}
 */
function compareGlobalNamespaceAugmentations(
	javaScriptPath,
	declarationPath,
	namespaceName,
) {
	const source = ts.createSourceFile(
		javaScriptPath,
		readFileSync(javaScriptPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
	const declaredSource = ts.createSourceFile(
		declarationPath,
		readFileSync(declarationPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	const runtime = globalNamespaceAssignments(source, namespaceName);
	const declarations = globalNamespaceMembers(declaredSource, namespaceName);
	const messages = [];

	for (const name of runtime.keys()) {
		if (!declarations.has(name)) {
			messages.push(
				`${namespaceName}.${name} is assigned in the JavaScript module but missing from declare global { namespace ${namespaceName} }`,
			);
		}
	}
	for (const name of declarations.keys()) {
		if (!runtime.has(name)) {
			messages.push(
				`${namespaceName}.${name} is declared in this declaration file but not implemented in the sibling JavaScript module`,
			);
		}
	}

	return messages;
}

/**
 * @param {ts.SourceFile} source
 * @param {string} namespaceName
 * @returns {Map<string, ts.Expression>}
 */
function globalNamespaceAssignments(source, namespaceName) {
	const result = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isBinaryExpression(node) &&
			node.operatorToken.kind === ts.SyntaxKind.EqualsToken
		) {
			const name = globalNamespaceMemberName(
				node.left,
				source,
				namespaceName,
			);
			if (name) result.set(name, node.right);
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/**
 * @param {ts.Expression} expression
 * @param {ts.SourceFile} source
 * @param {string} namespaceName
 */
function globalNamespaceMemberName(expression, source, namespaceName) {
	if (
		ts.isPropertyAccessExpression(expression) &&
		isGlobalNamespaceReference(
			expression.expression,
			source,
			namespaceName,
		)
	) {
		return expression.name.text;
	}
	if (
		ts.isElementAccessExpression(expression) &&
		isGlobalNamespaceReference(
			expression.expression,
			source,
			namespaceName,
		) &&
		expression.argumentExpression &&
		ts.isStringLiteralLike(expression.argumentExpression)
	) {
		return expression.argumentExpression.text;
	}
	return null;
}

/**
 * @param {ts.Expression} expression
 * @param {ts.SourceFile} source
 * @param {string} namespaceName
 */
function isGlobalNamespaceReference(expression, source, namespaceName) {
	if (ts.isIdentifier(expression)) {
		return expression.text === namespaceName;
	}
	if (
		ts.isPropertyAccessExpression(expression) &&
		expression.name.text === namespaceName &&
		isGlobalObjectReference(expression.expression)
	) {
		return true;
	}
	return (
		ts.isElementAccessExpression(expression) &&
		isGlobalObjectReference(expression.expression) &&
		!!expression.argumentExpression &&
		ts.isStringLiteralLike(expression.argumentExpression) &&
		expression.argumentExpression.text === namespaceName
	);
}

/** @param {ts.Expression} expression */
function isGlobalObjectReference(expression) {
	return (
		ts.isIdentifier(expression) &&
		(expression.text === "window" || expression.text === "globalThis")
	);
}

/**
 * @param {ts.SourceFile} source
 * @param {string} namespaceName
 * @returns {Map<string, ts.Node>}
 */
function globalNamespaceMembers(source, namespaceName) {
	const result = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		const interfaceName = namespaceName === "Com" ? "ComGlobal" : null;
		if (
			interfaceName &&
			ts.isInterfaceDeclaration(node) &&
			node.name.text === interfaceName
		) {
			for (const member of node.members) {
				if (
					(ts.isPropertySignature(member) ||
						ts.isMethodSignature(member)) &&
					member.name &&
					(ts.isIdentifier(member.name) ||
						ts.isStringLiteral(member.name))
				) {
					result.set(member.name.text, member);
				}
			}
		}
		if (
			ts.isModuleDeclaration(node) &&
			node.name.getText(source) === namespaceName &&
			node.body &&
			ts.isModuleBlock(node.body) &&
			isGlobalAugmentationMember(node)
		) {
			for (const statement of node.body.statements) {
				if (ts.isVariableStatement(statement)) {
					for (const declaration of statement.declarationList.declarations) {
						if (ts.isIdentifier(declaration.name)) {
							result.set(declaration.name.text, declaration);
						}
					}
				} else if (ts.isFunctionDeclaration(statement) && statement.name) {
					result.set(statement.name.text, statement);
				}
			}
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/**
 * @param {ts.SourceFile} source
 * @returns {Map<string, {parameters: {name: string, type?: string}[], returnType?: string}>}
 */
function runtimeIsAssignments(source) {
	/** @type {Map<string, {parameters: {name: string, type?: string}[], returnType?: string}>} */
	const result = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isBinaryExpression(node) &&
			node.operatorToken.kind === ts.SyntaxKind.EqualsToken
		) {
			const name = isMemberName(node.left, source);
			const signature = functionSignature(node.right, node.parent, source);
			if (name && signature) result.set(name, signature);
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/**
 * @param {ts.Expression} expression
 * @param {ts.SourceFile} source
 */
function isMemberName(expression, source) {
	return globalNamespaceMemberName(expression, source, "is");
}

/**
 * @param {ts.Node} functionNode
 * @param {ts.Node} jsDocNode
 * @param {ts.SourceFile} source
 * @returns {{parameters: {name: string, type?: string}[], returnType?: string} | null}
 */
function functionSignature(functionNode, jsDocNode, source) {
	if (
		!ts.isArrowFunction(functionNode) &&
		!ts.isFunctionExpression(functionNode) &&
		!ts.isFunctionDeclaration(functionNode) &&
		!ts.isMethodDeclaration(functionNode)
	) {
		return null;
	}

	const parameterTypes = new Map();
	let returnType;
	for (const tag of ts.getJSDocTags(jsDocNode)) {
		if (ts.isJSDocParameterTag(tag) && tag.typeExpression) {
			parameterTypes.set(
				tag.name.getText(source),
				tag.typeExpression.type.getText(source),
			);
		}
		if (ts.isJSDocReturnTag(tag) && tag.typeExpression) {
			returnType = tag.typeExpression.type.getText(source);
		}
	}

	if (!returnType) {
		const predicateTarget = isATypeTarget(functionNode);
		if (predicateTarget) {
			const parameterName =
				functionNode.parameters[0]?.name.getText(source) ?? "object";
			returnType = `${parameterName} is ${predicateTarget}`;
		}
	}

	return {
		parameters: functionNode.parameters.map((parameter, index) => {
			const name = parameter.name.getText(source);
			return {
				name,
				type:
					parameterTypes.get(name) ??
					parameterTypes.get(`arguments[${index}]`),
			};
		}),
		returnType,
	};
}

/** @param {ts.Node} functionNode */
function isATypeTarget(functionNode) {
	let result = null;

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isCallExpression(node) &&
			ts.isPropertyAccessExpression(node.expression) &&
			node.expression.expression.getText() === "is" &&
			node.expression.name.text === "a" &&
			node.arguments[0] &&
			ts.isStringLiteralLike(node.arguments[0])
		) {
			result = node.arguments[0].text;
		}
		ts.forEachChild(node, visit);
	}

	visit(functionNode);
	return result;
}

/**
 * @param {ts.SourceFile} source
 * @returns {Map<string, {parameters: {name: string, type?: string}[], returnType?: string}>}
 */
function staticIsMembers(source) {
	/** @type {Map<string, {parameters: {name: string, type?: string}[], returnType?: string}>} */
	const result = new Map();
	/** @type {Map<string, ts.ClassDeclaration | ts.ClassExpression>} */
	const classes = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		if (ts.isClassDeclaration(node) && node.name) {
			classes.set(node.name.text, node);
		}
		if (
			ts.isVariableDeclaration(node) &&
			ts.isIdentifier(node.name) &&
			node.initializer &&
			ts.isClassExpression(node.initializer)
		) {
			classes.set(node.name.text, node.initializer);
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	const assignedExpression = findWindowIsAssignment(source);
	if (!assignedExpression) return result;

	let classExpression = assignedExpression;
	while (ts.isParenthesizedExpression(classExpression)) {
		classExpression = classExpression.expression;
	}
	/** @type {ts.ClassDeclaration | ts.ClassExpression | undefined} */
	const implementation =
		ts.isClassExpression(classExpression)
			? classExpression
			: ts.isIdentifier(classExpression)
				? classes.get(classExpression.text) ??
					resolveImportedClassExpression(
						source,
						classExpression.text,
					)
				: undefined;
	if (!implementation) return result;
	const implementationSource = implementation.getSourceFile();

	for (const member of implementation.members) {
		if (
			member.name &&
			ts.canHaveModifiers(member) &&
			ts.getModifiers(member)?.some(
				(modifier) =>
					modifier.kind === ts.SyntaxKind.StaticKeyword,
			)
		) {
			const name = member.name.getText(implementationSource);
			const signature = functionSignature(
				member,
				member,
				implementationSource,
			);
			if (signature) result.set(name, signature);
		}
	}
	return result;
}

/**
 * @param {ts.SourceFile} source
 * @param {string} localName
 * @returns {ts.ClassDeclaration | ts.ClassExpression | undefined}
 */
function resolveImportedClassExpression(source, localName) {
	for (const statement of source.statements) {
		if (
			!ts.isImportDeclaration(statement) ||
			!statement.importClause ||
			!ts.isStringLiteralLike(statement.moduleSpecifier)
		) {
			continue;
		}
		const bindings = statement.importClause.namedBindings;
		/** @type {string | null} */
		let importedName = null;
		if (
			bindings &&
			ts.isNamedImports(bindings) &&
			bindings.elements.some((element) => {
				if (element.name.text !== localName) return false;
				importedName = element.propertyName?.text ?? element.name.text;
				return true;
			})
		) {
			const targetPath = resolveJavaScriptModule(
				source.fileName,
				statement.moduleSpecifier.text,
			);
			if (!targetPath || !importedName) continue;
			const targetSource = ts.createSourceFile(
				targetPath,
				readFileSync(targetPath, "utf8"),
				ts.ScriptTarget.Latest,
				true,
				ts.ScriptKind.JS,
			);
			for (const targetStatement of targetSource.statements) {
				if (
					ts.isClassDeclaration(targetStatement) &&
					targetStatement.name?.text === importedName
				) {
					return targetStatement;
				}
				if (!ts.isVariableStatement(targetStatement)) continue;
				for (const declaration of targetStatement.declarationList
					.declarations) {
					if (
						ts.isIdentifier(declaration.name) &&
						declaration.name.text === importedName &&
						declaration.initializer &&
						ts.isClassExpression(declaration.initializer)
					) {
						return declaration.initializer;
					}
				}
			}
			for (const targetStatement of targetSource.statements) {
				if (!ts.isExportDeclaration(targetStatement) ||
					!targetStatement.exportClause ||
					!ts.isNamedExports(targetStatement.exportClause)) {
					continue;
				}
				const exported = targetStatement.exportClause.elements.find(
					(element) => element.name.text === importedName,
				);
				if (!exported) continue;
				const targetName =
					exported.propertyName?.text ?? exported.name.text;
				for (const declaration of targetSource.statements) {
					if (
						ts.isClassDeclaration(declaration) &&
						declaration.name?.text === targetName
					) {
						return declaration;
					}
				}
			}
		}
	}
	return undefined;
}

/**
 * @param {string} sourceFileName
 * @param {string} specifier
 * @returns {string | null}
 */
function resolveJavaScriptModule(sourceFileName, specifier) {
	if (!specifier.startsWith(".")) return null;
	const resolved = resolve(dirname(sourceFileName), specifier);
	const candidates = extname(resolved)
		? [resolved]
		: [resolved + ".js", join(resolved, "index.js")];
	return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

/**
 * @param {ts.Node} node
 * @returns {ts.Expression | undefined}
 */
function findWindowIsAssignment(node) {
	if (
		ts.isBinaryExpression(node) &&
		node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
		windowPropertyName(node.left) === "is"
	) {
		return node.right;
	}
	return ts.forEachChild(node, (child) => findWindowIsAssignment(child));
}

/**
 * @param {ts.SourceFile} source
 * @returns {Map<string, {parameters: {name: string, type?: string}[], returnType?: string}[]>}
 */
function globalIsDeclarations(source) {
	/** @type {Map<string, {parameters: {name: string, type?: string}[], returnType?: string}[]>} */
	const result = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isInterfaceDeclaration(node) &&
			node.name.text === "IsGlobal"
		) {
			for (const member of node.members) {
				if (
					!ts.isMethodSignature(member) ||
					!member.name ||
					!ts.isIdentifier(member.name)
				) {
					continue;
				}
				const signatures = result.get(member.name.text) ?? [];
				signatures.push({
					parameters: member.parameters.map((parameter) => ({
						name: parameter.name.getText(source),
						type: parameter.type
							? parameter.type.getText(source)
							: undefined,
					})),
					returnType: member.type
						? member.type.getText(source)
						: undefined,
				});
				result.set(member.name.text, signatures);
			}
		}
		if (
			ts.isModuleDeclaration(node) &&
			node.name.getText(source) === "is" &&
			node.body &&
			ts.isModuleBlock(node.body) &&
			isGlobalAugmentationMember(node)
		) {
			for (const statement of node.body.statements) {
				if (
					!ts.isFunctionDeclaration(statement) ||
					!statement.name
				) {
					continue;
				}
				const signatures = result.get(statement.name.text) ?? [];
				signatures.push({
					parameters: statement.parameters.map((parameter) => ({
						name: parameter.name.getText(source),
						type: parameter.type
							? parameter.type.getText(source)
							: undefined,
					})),
					returnType: statement.type
						? statement.type.getText(source)
						: undefined,
				});
				result.set(statement.name.text, signatures);
			}
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/** @param {ts.ModuleDeclaration} node */
function isGlobalAugmentationMember(node) {
	/** @type {ts.Node | undefined} */
	let current = node.parent;
	while (current) {
		if (
			ts.isModuleDeclaration(current) &&
			(current.flags & ts.NodeFlags.GlobalAugmentation) !== 0
		) {
			return true;
		}
		current = current.parent;
	}
	return false;
}

/**
 * @param {{parameters: {name: string, type?: string}[], returnType?: string}} implementation
 * @param {{parameters: {name: string, type?: string}[], returnType?: string}} declaration
 * @returns {string | null}
 */
function compareIsSignature(implementation, declaration) {
	if (implementation.parameters.length !== declaration.parameters.length) {
		return `JavaScript has ${implementation.parameters.length} parameter(s), declaration has ${declaration.parameters.length}`;
	}
	for (let index = 0; index < implementation.parameters.length; index += 1) {
		const sourceType = implementation.parameters[index].type;
		const declarationType = declaration.parameters[index].type;
		if (
			sourceType &&
			declarationType &&
			canonicalTypeText(sourceType) !==
				canonicalTypeText(declarationType)
		) {
			return `parameter ${index + 1} is ${sourceType} in JSDoc but ${declarationType} in the declaration`;
		}
	}
	if (
		implementation.returnType &&
		(!declaration.returnType ||
			canonicalTypeText(implementation.returnType) !==
				canonicalTypeText(declaration.returnType))
	) {
		return `return type is ${implementation.returnType} in JSDoc but ${declaration.returnType ?? "missing"} in the declaration`;
	}
	return null;
}

/** @param {string} text */
function canonicalTypeText(text) {
	const source = text.replace(/import\(["'][^"']+["']\)\./g, "");
	const predicate = /^([A-Za-z_$][\w$]*)\s+is\s+(.+)$/.exec(source.trim());
	const value = canonicalValueType(predicate?.[2] ?? source);
	return predicate
		? `${predicate[1]}is${value}`
		: value;
}

/** @param {string} text */
function canonicalValueType(text) {
	const normalized = text
		.replace(/\*/g, "unknown")
		.replace(/\s+/g, "");
	if (normalized === "Boolean") return "boolean";
	if (normalized === "String") return "string";
	if (normalized === "Number") return "number";
	if (normalized === "Array<unknown>") return "unknown[]";
	return normalized;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.SourceFile} declaredSource
 * @param {ts.SourceFile} generatedSource
 * @param {string} generatedText
 * @param {string} javaScriptPath
 * @returns {string[]}
 */
function compareModuleDeclarations(
	checker,
	declaredSource,
	generatedSource,
	generatedText,
	javaScriptPath,
) {
	if (!generatedSource || !declaredSource) {
		return ["Unable to load the declarations for comparison."];
	}

	const generatedModule = checker.getSymbolAtLocation(generatedSource);
	const declaredModule = checker.getSymbolAtLocation(declaredSource);
	const ambientContract = /declare\s+global\s*\{/.test(
		declaredSource.getFullText(),
	);
	if (!generatedModule || !declaredModule) {
		if (ambientContract && !generatedModule && declaredModule) {
			return compareAmbientDeclarations(
				checker,
				declaredSource,
				generatedSource,
				javaScriptPath,
			);
		}
		if (
			generatedText.trim() === "" &&
			declaredSource.statements.length === 0
		) {
			return [];
		}
		return ["Unable to inspect the declaration modules."];
	}

	const generatedValues = exportedValues(checker, generatedModule);
	const declaredValues = exportedValues(checker, declaredModule);
	const generatedTypes = exportedTypeOnly(checker, generatedModule);
	const declaredTypes = exportedTypeOnly(checker, declaredModule);
	const messages = [];

	if (!ambientContract) {
		const generatedLocals = localDeclarations(checker, generatedSource);
		const declaredLocals = localDeclarations(checker, declaredSource);

		for (const name of generatedLocals.keys()) {
			if (!declarationSymbol(name, declaredLocals, declaredTypes, declaredValues)) {
				messages.push(`missing local declaration "${name}"`);
			}
		}
		for (const name of declaredLocals.keys()) {
			if (!generatedLocals.has(name)) {
				messages.push(
					`local declaration "${name}" does not exist in the JavaScript module`,
				);
			}
		}
		for (const name of generatedLocals.keys()) {
			const generatedSymbol = generatedLocals.get(name);
			const declaredSymbol = declarationSymbol(
				name,
				declaredLocals,
				declaredTypes,
				declaredValues,
			);
			if (!generatedSymbol || !declaredSymbol) continue;

			const generatedType = exportedType(
				checker,
				generatedSymbol,
				generatedSource,
			);
			const declaredType = exportedType(
				checker,
				declaredSymbol,
				declaredSource,
			);
			const trace = { message: "" };
			if (
				typesCompatible(
					checker,
					generatedType,
					declaredType,
					new Set(),
					0,
					trace,
					name,
				)
			) continue;

			messages.push(
				`local declaration "${name}" is incompatible${trace.message ? ` (${trace.message})` : ""}`,
			);
		}
	}

	for (const name of generatedValues.keys()) {
		if (!declaredValues.has(name)) {
			messages.push(`missing value export "${name}"`);
		}
	}

	for (const name of declaredValues.keys()) {
		if (!generatedValues.has(name)) {
			messages.push(
				`value export "${name}" does not exist in the JavaScript module`,
			);
		}
	}

	for (const name of generatedTypes.keys()) {
		if (!declaredTypes.has(name) && !declaredValues.has(name)) {
			messages.push(`missing type export "${name}"`);
		}
	}

	if (!ambientContract) {
		for (const name of declaredTypes.keys()) {
			const declaredType = declaredTypes.get(name);
			if (
				!generatedTypes.has(name) &&
				!generatedValues.has(name) &&
				(!declaredType ||
					!isExternalTypeReExport(checker, declaredType, declaredSource))
			) {
				messages.push(
					`type export "${name}" is not described by the JavaScript JSDoc`,
				);
			}
		}
	}

	for (const name of generatedValues.keys()) {
		const generatedSymbol = generatedValues.get(name);
		const declaredSymbol = declaredValues.get(name);
		if (!generatedSymbol || !declaredSymbol) continue;

		const generatedType = exportedType(
			checker,
			generatedSymbol,
			generatedSource,
		);
		const declaredType = exportedType(
			checker,
			declaredSymbol,
			declaredSource,
		);
		const trace = { message: "" };
		if (
			typesCompatible(
				checker,
				generatedType,
				declaredType,
				new Set(),
				0,
				trace,
				name,
			)
		) continue;

		messages.push(
			`value export "${name}" is incompatible: JavaScript has ${
				typeText(checker, generatedType, generatedSource)
			}, declaration has ${
				typeText(checker, declaredType, declaredSource)
			}${trace.message ? ` (${trace.message})` : ""}`,
		);
	}

	for (const name of generatedTypes.keys()) {
		const generatedSymbol = generatedTypes.get(name);
		const declaredSymbol =
			declaredTypes.get(name) ?? declaredValues.get(name);
		if (!generatedSymbol || !declaredSymbol) continue;

		const generatedType = exportedType(
			checker,
			generatedSymbol,
			generatedSource,
		);
		const declaredType = exportedType(
			checker,
			declaredSymbol,
			declaredSource,
		);
		const trace = { message: "" };
		if (
			typesCompatible(
				checker,
				generatedType,
				declaredType,
				new Set(),
				0,
				trace,
				name,
			)
		) continue;

		messages.push(
			`type export "${name}" is incompatible: JavaScript has ${
				typeText(checker, generatedType, generatedSource)
			}, declaration has ${
				typeText(checker, declaredType, declaredSource)
			}${trace.message ? ` (${trace.message})` : ""}`,
		);
	}

	return messages;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.SourceFile} declaredSource
 * @param {ts.SourceFile} generatedSource
 * @param {string} javaScriptPath
 * @returns {string[]}
 */
function compareAmbientDeclarations(
	checker,
	declaredSource,
	generatedSource,
	javaScriptPath,
) {
	const runtimeAssignments = windowAssignments(javaScriptPath);
	const declaredProperties = globalWindowProperties(checker, declaredSource);
	const generatedLocals = localDeclarations(checker, generatedSource);
	const messages = [];

	if (runtimeAssignments.size === 0) {
		return [
			"Ambient declaration has no inspectable window assignments in the JavaScript module",
		];
	}

	for (const [name, expression] of runtimeAssignments) {
		const declaredProperty = declaredProperties.get(name);
		if (!declaredProperty) {
			messages.push(`Window.${name} is assigned but not declared`);
			continue;
		}

		const runtimeType = ambientAssignmentType(
			checker,
			expression,
			generatedLocals,
			generatedSource,
		);
		if (!runtimeType) continue;

		const declaredType = checker.getTypeFromTypeNode(declaredProperty.type);
		if (name === "is" || name === "Com") {
			continue;
		}
		const trace = { message: "" };
		if (
			!typesCompatible(
				checker,
				runtimeType,
				declaredType,
				new Set(),
				0,
				trace,
				`window.${name}`,
			)
		) {
			messages.push(
				`Window.${name} is incompatible${trace.message ? ` (${trace.message})` : ""}`,
			);
		}
	}

	for (const name of declaredProperties.keys()) {
		if (!runtimeAssignments.has(name)) {
			messages.push(
				`Window.${name} has no matching window assignment in the JavaScript module`,
			);
		}
	}

	return messages;
}

/**
 * @param {string} javaScriptPath
 * @returns {Map<string, ts.Expression>}
 */
function windowAssignments(javaScriptPath) {
	const source = ts.createSourceFile(
		javaScriptPath,
		readFileSync(javaScriptPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
	const result = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isBinaryExpression(node) &&
			node.operatorToken.kind === ts.SyntaxKind.EqualsToken
		) {
			const name = windowPropertyName(node.left);
			if (name) result.set(name, node.right);
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/** @param {ts.Expression} expression */
function windowPropertyName(expression) {
	if (
		ts.isPropertyAccessExpression(expression) &&
		(ts.isIdentifier(expression.expression) &&
			(expression.expression.text === "window" ||
				expression.expression.text === "globalThis"))
	) {
		return expression.name.text;
	}
	if (
		ts.isElementAccessExpression(expression) &&
		ts.isIdentifier(expression.expression) &&
		(expression.expression.text === "window" ||
			expression.expression.text === "globalThis") &&
		expression.argumentExpression &&
		ts.isStringLiteralLike(expression.argumentExpression)
	) {
		return expression.argumentExpression.text;
	}
	return null;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Expression} expression
 * @param {Map<string, ts.Symbol>} generatedLocals
 * @param {ts.SourceFile} location
 * @returns {ts.Type | undefined}
 */
function ambientAssignmentType(
	checker,
	expression,
	generatedLocals,
	location,
) {
	if (ts.isParenthesizedExpression(expression)) {
		return ambientAssignmentType(
			checker,
			expression.expression,
			generatedLocals,
			location,
		);
	}
	if (ts.isAsExpression(expression) || ts.isTypeAssertionExpression(expression)) {
		return ambientAssignmentType(
			checker,
			expression.expression,
			generatedLocals,
			location,
		);
	}
	if (ts.isIdentifier(expression)) {
		const symbol = generatedLocals.get(expression.text);
		return symbol
			? checker.getTypeOfSymbolAtLocation(symbol, location)
			: undefined;
	}
	if (ts.isNewExpression(expression) && ts.isIdentifier(expression.expression)) {
		const symbol = generatedLocals.get(expression.expression.text);
		return symbol ? checker.getDeclaredTypeOfSymbol(symbol) : undefined;
	}
	return undefined;
}

/**
 * @param {string} name
 * @param {Map<string, ts.Symbol>} locals
 * @param {Map<string, ts.Symbol>} types
 * @param {Map<string, ts.Symbol>} values
 * @returns {ts.Symbol | undefined}
 */
function declarationSymbol(name, locals, types, values) {
	return locals.get(name) ?? types.get(name) ?? values.get(name);
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Symbol} symbol
 * @param {ts.SourceFile} source
 */
function isExternalTypeReExport(checker, symbol, source) {
	if ((symbol.flags & ts.SymbolFlags.Alias) === 0) return false;
	const target = checker.getAliasedSymbol(symbol);
	const declarations = target.declarations ?? [];
	return (
		declarations.length > 0 &&
		declarations.every(
			(declaration) => declaration.getSourceFile() !== source,
		)
	);
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.SourceFile} source
 * @returns {Map<string, ts.Symbol>}
 */
function localDeclarations(checker, source) {
	const result = new Map();
	for (const statement of source.statements) {
		const names = declarationNames(statement);
		for (const name of names) {
			const symbol = checker.getSymbolAtLocation(name);
			if (symbol) result.set(name.text, symbol);
		}
	}
	return result;
}

/**
 * @param {ts.Statement} statement
 * @returns {ts.Identifier[]}
 */
function declarationNames(statement) {
	if (
		ts.isClassDeclaration(statement) ||
		ts.isFunctionDeclaration(statement) ||
		ts.isTypeAliasDeclaration(statement) ||
		ts.isInterfaceDeclaration(statement)
	) {
		return statement.name ? [statement.name] : [];
	}

	if (ts.isVariableStatement(statement)) {
		return statement.declarationList.declarations.flatMap((declaration) =>
			ts.isIdentifier(declaration.name) ? [declaration.name] : [],
		);
	}

	return [];
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.SourceFile} source
 * @returns {Map<string, ts.PropertySignature & {type: ts.TypeNode}>}
 */
function globalWindowProperties(checker, source) {
	const result = new Map();

	/** @param {ts.Node} node */
	function visit(node) {
		if (
			ts.isInterfaceDeclaration(node) &&
			node.name.text === "Window"
		) {
			for (const member of node.members) {
				if (
					ts.isPropertySignature(member) &&
					member.type &&
					member.name &&
					(ts.isIdentifier(member.name) ||
						ts.isStringLiteral(member.name))
				) {
					result.set(member.name.text, member);
				}
			}
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	return result;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Symbol} moduleSymbol
 * @returns {Map<string, ts.Symbol>}
 */
function exportedValues(checker, moduleSymbol) {
	const result = new Map();
	for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
		if (exportsValue(checker, symbol)) result.set(symbol.name, symbol);
	}
	return result;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Symbol} moduleSymbol
 * @returns {Map<string, ts.Symbol>}
 */
function exportedTypeOnly(checker, moduleSymbol) {
	const result = new Map();
	for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
		if (!exportsValue(checker, symbol)) result.set(symbol.name, symbol);
	}
	return result;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Symbol} symbol
 */
function exportsValue(checker, symbol) {
	if ((symbol.flags & ts.SymbolFlags.Alias) === 0) {
		return Boolean(symbol.flags & ts.SymbolFlags.Value);
	}

	const isTypeOnly = symbol.declarations?.some((declaration) => {
		if (!ts.isExportSpecifier(declaration)) return false;
		return (
			declaration.isTypeOnly ||
			ts.isExportDeclaration(declaration.parent.parent) &&
			declaration.parent.parent.isTypeOnly
		);
	});
	if (isTypeOnly) return false;

	return Boolean(checker.getAliasedSymbol(symbol).flags & ts.SymbolFlags.Value);
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Symbol} symbol
 * @param {ts.SourceFile} location
 */
function exportedType(checker, symbol, location) {
	if (!exportsValue(checker, symbol)) {
		const target =
			(symbol.flags & ts.SymbolFlags.Alias) !== 0
				? checker.getAliasedSymbol(symbol)
				: symbol;
		return checker.getDeclaredTypeOfSymbol(target);
	}
	return checker.getTypeOfSymbolAtLocation(symbol, location);
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Type} generated
 * @param {ts.Type} declared
 * @param {Set<string>} visited
 * @param {number} [depth]
 * @param {{message: string}} [trace]
 * @param {string} [path]
 */
function typesCompatible(
	checker,
	generated,
	declared,
	visited,
	depth = 0,
	trace = { message: "" },
	path = "type",
) {
	if (generated === declared || depth > 30) return true;

	const hasAny =
		(generated.flags & ts.TypeFlags.Any) !== 0 ||
		(declared.flags & ts.TypeFlags.Any) !== 0;
	if (
		hasAny &&
		Boolean(generated.flags & ts.TypeFlags.Any) !==
			Boolean(declared.flags & ts.TypeFlags.Any)
	) {
		return mismatch(trace, `${path} uses any only in one declaration`);
	}

	if (
		checker.isTypeAssignableTo(generated, declared) &&
		checker.isTypeAssignableTo(declared, generated)
	) {
		return true;
	}

	const pairKey = `${typeId(generated)}:${typeId(declared)}`;
	if (visited.has(pairKey)) return true;
	visited.add(pairKey);

	const generatedReference = referenceType(generated);
	const declaredReference = referenceType(declared);
	if (
		generatedReference &&
		declaredReference &&
		generatedReference.target === declaredReference.target
	) {
		const generatedArguments = checker.getTypeArguments(generatedReference);
		const declaredArguments = checker.getTypeArguments(declaredReference);
		if (generatedArguments.length !== declaredArguments.length) {
			return mismatch(
				trace,
				`${path} has different generic argument counts`,
			);
		}
		if (
			generatedArguments.every((argument, index) =>
				typesCompatible(
					checker,
					argument,
					declaredArguments[index],
					new Set(visited),
					depth + 1,
					{ message: "" },
					`${path}<${index}>`,
				),
			)
		) {
			return true;
		}
	}

	if (generated.isUnionOrIntersection() || declared.isUnionOrIntersection()) {
		const generatedParts = generated.isUnionOrIntersection()
			? generated.types
			: [generated];
		const declaredParts = declared.isUnionOrIntersection()
			? declared.types
			: [declared];
		if (
			generated.isUnion() !== declared.isUnion() ||
			generated.isIntersection() !== declared.isIntersection() ||
			generatedParts.length !== declaredParts.length
		) {
			return mismatch(trace, `${path} has different compound types`);
		}

		const unmatched = [...declaredParts];
		for (const [generatedIndex, generatedPart] of generatedParts.entries()) {
			const matchIndex = unmatched.findIndex((declaredPart) =>
				typesCompatible(
					checker,
					generatedPart,
					declaredPart,
					new Set(visited),
					depth + 1,
					{ message: "" },
					`${path}.part${generatedIndex}`,
				),
			);
			if (matchIndex < 0) {
				return mismatch(
					trace,
					`${path}.part${generatedIndex} has no compatible declaration type`,
				);
			}
			unmatched.splice(matchIndex, 1);
		}

		return true;
	}

	const generatedProperties = publicProperties(checker, generated);
	const declaredProperties = publicProperties(checker, declared);
	if (!sameMembers(generatedProperties, declaredProperties)) {
		return mismatch(
			trace,
			`${path} has different members: ${memberDifference(
				generatedProperties,
				declaredProperties,
			)}`,
		);
	}

	for (const [name, generatedProperty] of generatedProperties) {
		const declaredProperty = declaredProperties.get(name);
		if (!declaredProperty) {
			return mismatch(trace, `${path}.${name} is missing`);
		}
		if (
			optionalProperty(generatedProperty) !== optionalProperty(declaredProperty)
		) {
			return mismatch(trace, `${path}.${name} has different optionality`);
		}
		if (
			!typesCompatible(
				checker,
				propertyType(checker, generatedProperty),
				propertyType(checker, declaredProperty),
				visited,
				depth + 1,
				trace,
				`${path}.${name}`,
			)
		) {
			return false;
		}
	}

	const generatedCalls = checker.getSignaturesOfType(
		generated,
		ts.SignatureKind.Call,
	);
	const declaredCalls = checker.getSignaturesOfType(
		declared,
		ts.SignatureKind.Call,
	);
	const generatedConstructs = checker.getSignaturesOfType(
		generated,
		ts.SignatureKind.Construct,
	);
	const declaredConstructs = checker.getSignaturesOfType(
		declared,
		ts.SignatureKind.Construct,
	);
	if (
		!signaturesCompatible(
			checker,
			generatedCalls,
			declaredCalls,
			visited,
			depth + 1,
			trace,
			`${path}()`,
		) ||
		!signaturesCompatible(
			checker,
			generatedConstructs,
			declaredConstructs,
			visited,
			depth + 1,
			trace,
			`new ${path}`,
		)
	) {
		return false;
	}

	const generatedStringIndex = checker.getIndexTypeOfType(
		generated,
		ts.IndexKind.String,
	);
	const declaredStringIndex = checker.getIndexTypeOfType(
		declared,
		ts.IndexKind.String,
	);
	const generatedNumberIndex = checker.getIndexTypeOfType(
		generated,
		ts.IndexKind.Number,
	);
	const declaredNumberIndex = checker.getIndexTypeOfType(
		declared,
		ts.IndexKind.Number,
	);

	const stringIndexCompatible = indexTypesCompatible(
		checker,
		generatedStringIndex,
		declaredStringIndex,
		visited,
		depth + 1,
		trace,
		`${path}[string]`,
	);
	const numberIndexCompatible = indexTypesCompatible(
		checker,
		generatedNumberIndex,
		declaredNumberIndex,
		visited,
		depth + 1,
		trace,
		`${path}[number]`,
	);
	const hasStructure =
		generatedProperties.size > 0 ||
		declaredProperties.size > 0 ||
		generatedCalls.length > 0 ||
		declaredCalls.length > 0 ||
		generatedConstructs.length > 0 ||
		declaredConstructs.length > 0 ||
		generatedStringIndex !== undefined ||
		declaredStringIndex !== undefined ||
		generatedNumberIndex !== undefined ||
		declaredNumberIndex !== undefined;

	if (
		!stringIndexCompatible ||
		!numberIndexCompatible ||
		!hasStructure
	) {
		return hasStructure
			? false
			: mismatch(trace, `${path} has different non-structural types`);
	}

	return true;
}

/**
 * @param {ts.Type} type
 * @returns {ts.TypeReference | undefined}
 */
function referenceType(type) {
	const objectType = /** @type {ts.ObjectType} */ (type);
	if (
		(type.flags & ts.TypeFlags.Object) !== 0 &&
		(objectType.objectFlags & ts.ObjectFlags.Reference) !== 0
	) {
		return /** @type {ts.TypeReference} */ (type);
	}
	return undefined;
}

/**
 * @param {{message: string}} trace
 * @param {string} message
 */
function mismatch(trace, message) {
	if (!trace.message) trace.message = message;
	return false;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {readonly ts.Signature[]} generated
 * @param {readonly ts.Signature[]} declared
 * @param {Set<string>} visited
 * @param {number} depth
 * @param {{message: string}} trace
 * @param {string} path
 */
function signaturesCompatible(
	checker,
	generated,
	declared,
	visited,
	depth,
	trace,
	path,
) {
	if (generated.length !== declared.length) {
		return mismatch(
			trace,
			`${path} has ${generated.length} signatures instead of ${declared.length}`,
		);
	}

	for (let index = 0; index < generated.length; index += 1) {
		const generatedSignature = generated[index];
		const declaredSignature = declared[index];
		const generatedParameters = generatedSignature.getParameters();
		const declaredParameters = declaredSignature.getParameters();

		if (
			requiredArgumentCount(generatedSignature) !==
			requiredArgumentCount(declaredSignature)
		) {
			return mismatch(trace, `${path}[${index}] requires different arguments`);
		}
		if (generatedParameters.length !== declaredParameters.length) {
			return mismatch(trace, `${path}[${index}] has different parameters`);
		}

		for (
			let parameterIndex = 0;
			parameterIndex < generatedParameters.length;
			parameterIndex += 1
		) {
			const generatedParameter = generatedParameters[parameterIndex];
			const declaredParameter = declaredParameters[parameterIndex];
			const parameterPath = `${path}[${index}].param${parameterIndex}`;
			if (
				optionalProperty(generatedParameter) !==
				optionalProperty(declaredParameter)
			) {
				return mismatch(
					trace,
					`${parameterPath} has different optionality`,
				);
			}
			if (
				!typesCompatible(
					checker,
					propertyType(checker, generatedParameter),
					propertyType(checker, declaredParameter),
					visited,
					depth + 1,
					trace,
					parameterPath,
				)
			) {
				return false;
			}
		}

		if (
			!typesCompatible(
				checker,
				checker.getReturnTypeOfSignature(generatedSignature),
				checker.getReturnTypeOfSignature(declaredSignature),
				visited,
				depth + 1,
				trace,
				`${path}[${index}].return`,
			)
		) {
			return false;
		}
	}

	return true;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Type | undefined} generated
 * @param {ts.Type | undefined} declared
 * @param {Set<string>} visited
 * @param {number} depth
 * @param {{message: string}} trace
 * @param {string} path
 */
function indexTypesCompatible(
	checker,
	generated,
	declared,
	visited,
	depth,
	trace,
	path,
) {
	if (!generated || !declared) {
		return generated === declared
			? true
			: mismatch(trace, `${path} exists only in one declaration`);
	}
	return typesCompatible(
		checker,
		generated,
		declared,
		visited,
		depth,
		trace,
		path,
	);
}

/**
 * @param {Map<string, ts.Symbol>} generated
 * @param {Map<string, ts.Symbol>} declared
 */
function memberDifference(generated, declared) {
	const onlyGenerated = [...generated.keys()].filter(
		(name) => !declared.has(name),
	);
	const onlyDeclared = [...declared.keys()].filter(
		(name) => !generated.has(name),
	);
	const messages = [];
	if (onlyGenerated.length > 0) {
		messages.push(`missing ${onlyGenerated.join(", ")}`);
	}
	if (onlyDeclared.length > 0) {
		messages.push(`extra ${onlyDeclared.join(", ")}`);
	}
	return messages.join("; ");
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Type} type
 * @returns {Map<string, ts.Symbol>}
 */
function publicProperties(checker, type) {
	const result = new Map();
	const properties = checker
		.getPropertiesOfType(type)
		.filter((symbol) => !symbol.name.startsWith("__#"))
		.filter((symbol) => !symbol.name.startsWith("#"));
	for (const symbol of properties) result.set(symbol.name, symbol);
	return result;
}

/**
 * @param {Map<string, ts.Symbol>} generated
 * @param {Map<string, ts.Symbol>} declared
 */
function sameMembers(generated, declared) {
	return (
		generated.size === declared.size &&
		[...generated.keys()].every((name) => declared.has(name))
	);
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Symbol} symbol
 */
function propertyType(checker, symbol) {
	const location = symbol.valueDeclaration ?? symbol.declarations?.[0];
	return location
		? checker.getTypeOfSymbolAtLocation(symbol, location)
		: checker.getTypeOfSymbol(symbol);
}

/**
 * @param {ts.Symbol} symbol
 */
function optionalProperty(symbol) {
	return Boolean(symbol.flags & ts.SymbolFlags.Optional);
}

/**
 * @param {ts.Type} type
 */
function typeId(type) {
	const existing = typeIdentifiers.get(type);
	if (existing) return String(existing);

	const identifier = nextTypeIdentifier;
	nextTypeIdentifier += 1;
	typeIdentifiers.set(type, identifier);
	return String(identifier);
}

/**
 * @param {ts.Signature} signature
 */
function requiredArgumentCount(signature) {
	const parameters = signature.getParameters();
	const firstOptional = parameters.findIndex(
		(parameter) =>
			optionalProperty(parameter) ||
			Boolean(parameter.valueDeclaration && ts.isParameter(parameter.valueDeclaration) &&
				Boolean(parameter.valueDeclaration.dotDotDotToken)),
	);
	return firstOptional < 0 ? parameters.length : firstOptional;
}

/**
 * @param {ts.TypeChecker} checker
 * @param {ts.Type} type
 * @param {ts.Node} location
 */
function typeText(checker, type, location) {
	return checker.typeToString(
		type,
		location,
		ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
	);
}

/**
 * @param {readonly ts.Diagnostic[]} diagnostics
 */
function reportDiagnostics(diagnostics) {
	for (const diagnostic of diagnostics) {
		const key = [
			diagnostic.code,
			diagnostic.file ? normalizedPath(diagnostic.file.fileName) : "",
			diagnostic.start ?? "",
			diagnostic.length ?? "",
			ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
		].join("\0");
		if (currentDiagnosticKeys.has(key)) continue;
		currentDiagnosticKeys.add(key);
		currentDiagnosticCount += 1;
	}

	const format = supportsColor(process.stderr)
		? ts.formatDiagnosticsWithColorAndContext
		: ts.formatDiagnostics;
	console.error(
		format(diagnostics, {
			getCanonicalFileName: (fileName) => fileName,
			getCurrentDirectory: () => root,
			getNewLine: () => ts.sys.newLine,
		}),
	);
}

/**
 * @param {string} left
 * @param {string} right
 */
function samePath(left, right) {
	return normalizedPath(left) === normalizedPath(right);
}

/**
 * @param {string} filePath
 */
function normalizedPath(filePath) {
	return resolve(filePath).toLowerCase();
}

/** @returns {string[]} */
function includedDeclarationFiles() {
	return [
		...new Set([
			...supportDeclarationFiles,
			...scopedFileNames.filter((fileName) =>
				fileName.endsWith(".d.ts"),
			),
		]),
	];
}

/**
 * @param {Map<string, {text: string, languageVersion: ts.ScriptTarget | ts.CreateSourceFileOptions, sourceFile: ts.SourceFile}>} cache
 * @param {string} fileName
 * @param {string} text
 * @param {ts.ScriptTarget | ts.CreateSourceFileOptions} languageVersion
 * @returns {ts.SourceFile}
 */
function cachedSourceFile(cache, fileName, text, languageVersion) {
	const key = normalizedPath(fileName);
	const cached = cache.get(key);
	if (
		cached?.text === text &&
		cached.languageVersion === languageVersion
	) {
		return cached.sourceFile;
	}

	const sourceFile = ts.createSourceFile(
		fileName,
		text,
		languageVersion,
		true,
		/\.m?[jt]sx?$/.test(fileName)
			? fileName.endsWith(".js") ||
				fileName.endsWith(".mjs") ||
				fileName.endsWith(".cjs")
				? ts.ScriptKind.JS
				: ts.ScriptKind.TS
			: undefined,
	);
	cache.set(key, { text, languageVersion, sourceFile });
	return sourceFile;
}

/** @param {string} filePath */
function isInScope(filePath) {
	if (!scopeRoot) return true;
	const relativePath = relative(scopeRoot, resolve(filePath));
	return (
		relativePath === "" ||
		(!isAbsolute(relativePath) &&
			relativePath !== ".." &&
			!relativePath.startsWith(`..${sep}`))
	);
}

/** @returns {string[]} */
function packageJavaScriptFiles() {
	return ts.sys.readDirectory(
		root,
		[".js"],
		[".git", ".github", "coverage", "docs", "node_modules", "scripts", "tests"],
		[
			"main.js",
			"api/**/*.js",
			"com/**/*.js",
			"container/**/*.js",
			"creator/**/*.js",
			"element/**/*.js",
			"event/**/*.js",
			"style/**/*.js",
		],
	);
}

/** @returns {string | null} */
function readScope() {
	const args = process.argv
		.slice(2)
		.filter((argument) => argument !== "--watch-service");
	if (args.length === 0) return null;
	const scopeArgument = args[0];

	if (!scopeArgument.startsWith("--scope=") || args.length !== 1) {
		console.error(
			errorText(
				"Usage: node scripts/check-declarations.mjs [--scope=<path>]",
			),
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
		console.error(
			errorText("The --scope path must be inside the repository."),
		);
		process.exit(1);
	}

	return resolvedScope;
}
