import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const configPath = join(root, "tsconfig.declarations.json");
const configFile = ts.readConfigFile(configPath, ts.sys.readFile);

if (configFile.error) {
	console.error(formatDiagnostics([configFile.error]));
	process.exit(1);
}

const parsed = ts.parseJsonConfigFileContent(
	configFile.config,
	ts.sys,
	root,
	undefined,
	configPath,
);
const configDiagnostics = parsed.errors;

/** @param {string} filePath */
function siblingDeclaration(filePath) {
	return filePath.slice(0, -3) + ".d.ts";
}

const javaScriptFiles = parsed.fileNames.filter((filePath) =>
	filePath.endsWith(".js"),
);
const comJavaScript = join(
	root,
	"com",
	"com.js",
);
const comDeclaration = siblingDeclaration(comJavaScript);
const pairedJavaScriptFiles = new Set(
	javaScriptFiles
		.filter((filePath) => existsSync(siblingDeclaration(filePath)))
		.map((filePath) => resolve(filePath)),
);
const rootNames = parsed.fileNames.filter(
	(filePath) =>
		!filePath.endsWith(".js") || !pairedJavaScriptFiles.has(resolve(filePath)),
);
const program = ts.createProgram(rootNames, parsed.options);
const diagnostics = [
	...configDiagnostics,
	...ts.getPreEmitDiagnostics(program),
];

if (diagnostics.length > 0) {
	console.error(formatDiagnostics(diagnostics));
	process.exit(1);
}

let emitCount = 0;
let syncCount = 0;
const result = program.emit(
	undefined,
	(fileName, data, writeByteOrderMark, onError, sourceFiles) => {
		const hasPairedSource = sourceFiles?.some((sourceFile) =>
			pairedJavaScriptFiles.has(resolve(sourceFile.fileName)),
		);
		if (hasPairedSource || existsSync(fileName)) return;

		ts.sys.writeFile(fileName, data, writeByteOrderMark);
		emitCount += 1;
	},
	undefined,
	true,
);

if (result.diagnostics.length > 0) {
	console.error(formatDiagnostics(result.diagnostics));
	process.exit(1);
}

syncComDeclaration(parsed.options);

const generatedRoots = rootNames.filter((filePath) => filePath.endsWith(".js"));
if (emitCount === 0) {
	console.log("No missing declaration files were found.");
} else {
	console.log(
		`Generated ${emitCount} missing declaration file(s) from ${generatedRoots
			.map((filePath) => relative(root, filePath))
			.join(", ")}.`,
	);
}
console.log(
	`Preserved ${pairedJavaScriptFiles.size} existing sibling declaration(s).`,
);
if (syncCount > 0) {
	console.log(
		`Synchronized ${syncCount} generated declaration(s) with preserved ambient contracts.`,
	);
}

function comGlobalContract() {
	const declaration = readFileSync(comDeclaration, "utf8");
	const source = ts.createSourceFile(
		comDeclaration,
		declaration,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	/** @type {import("typescript").ModuleDeclaration | undefined} */
	let globalNode = undefined;

	/** @param {import("typescript").Node} node */
	function visit(node) {
		if (
			ts.isModuleDeclaration(node) &&
			(node.flags & ts.NodeFlags.GlobalAugmentation) !== 0
		) {
			globalNode = node;
			return;
		}
		ts.forEachChild(node, visit);
	}

	visit(source);
	if (!globalNode) {
		throw new Error(
			"com/com.d.ts must preserve a declare global contract.",
		);
	}
	const globalDeclaration = /** @type {import("typescript").ModuleDeclaration} */ (
		globalNode
	);
	return declaration.slice(
		globalDeclaration.getStart(source),
		globalDeclaration.end,
	);
}

/** @param {import("typescript").CompilerOptions} options */
function syncComDeclaration(options) {
	const current = readFileSync(comDeclaration, "utf8");
	const globalContract = comGlobalContract();
	const sourceText = withoutComGlobalInstallations(
		readFileSync(comJavaScript, "utf8"),
	);
	const supportPath = join(
		root,
		"com",
		"com.__sync__.d.ts",
	);
	const supportText =
		"declare type Callable = (...args: any[]) => unknown;\n";
	const syncOptions = {
		...options,
		allowJs: true,
		checkJs: true,
		declaration: true,
		emitDeclarationOnly: true,
		noEmit: false,
		noEmitOnError: true,
	};
	const host = ts.createCompilerHost(syncOptions);
	const originalFileExists = host.fileExists.bind(host);
	const originalReadFile = host.readFile.bind(host);
	const originalGetSourceFile = host.getSourceFile.bind(host);
	const normalizedCom = resolve(comJavaScript);
	const normalizedSupport = resolve(supportPath);

	host.fileExists = (fileName) => {
		const normalized = resolve(fileName);
		return normalized === normalizedCom ||
			normalized === normalizedSupport ||
			originalFileExists(fileName);
	};
	host.readFile = (fileName) => {
		const normalized = resolve(fileName);
		if (normalized === normalizedCom) return sourceText;
		if (normalized === normalizedSupport) return supportText;
		return originalReadFile(fileName);
	};
	host.getSourceFile = (
		fileName,
		languageVersion,
		onError,
		shouldCreate,
	) => {
		const normalized = resolve(fileName);
		if (normalized === normalizedCom) {
			return ts.createSourceFile(
				fileName,
				sourceText,
				languageVersion,
				true,
				ts.ScriptKind.JS,
			);
		}
		if (normalized === normalizedSupport) {
			return ts.createSourceFile(
				fileName,
				supportText,
				languageVersion,
				true,
				ts.ScriptKind.TS,
			);
		}
		return originalGetSourceFile(
			fileName,
			languageVersion,
			onError,
			shouldCreate,
		);
	};

	const syncProgram = ts.createProgram(
		[comJavaScript, supportPath],
		syncOptions,
		host,
	);
	const diagnostics = ts.getPreEmitDiagnostics(syncProgram);
	if (diagnostics.length > 0) {
		console.error(formatDiagnostics(diagnostics));
		process.exit(1);
	}

	/** @type {string | null} */
	let generatedText = null;
	const result = syncProgram.emit(
		undefined,
		(fileName, data, _writeByteOrderMark, _onError, sourceFiles) => {
			if (
				fileName.endsWith(".d.ts") &&
				sourceFiles?.some(
					(sourceFile) =>
						resolve(sourceFile.fileName) === normalizedCom,
				)
			) {
				generatedText = data;
			}
		},
		undefined,
		true,
	);
	if (result.diagnostics.length > 0 || !generatedText) {
		console.error(
			formatDiagnostics(
				result.diagnostics.length > 0
					? result.diagnostics
					: [
							{
								category: ts.DiagnosticCategory.Error,
								code: 0,
								file: undefined,
								start: undefined,
								length: undefined,
								messageText:
									"Unable to generate com.d.ts from com.js.",
							},
						],
			),
		);
		process.exit(1);
	}

	const emittedText = /** @type {string} */ (generatedText);
	const output = `${emittedText.trimEnd()}\n\n${globalContract}\n`;
	if (output === current) return;
	ts.sys.writeFile(comDeclaration, output);
	syncCount += 1;
}

/** @param {string} sourceText */
function withoutComGlobalInstallations(sourceText) {
	const source = ts.createSourceFile(
		comJavaScript,
		sourceText,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
	const removals = [];
	for (const statement of source.statements) {
		if (
			ts.isExpressionStatement(statement) &&
			ts.isBinaryExpression(statement.expression) &&
			ts.isPropertyAccessExpression(statement.expression.left) &&
			statement.expression.left.expression.getText(source) === "window"
		) {
			removals.push([statement.getStart(source), statement.end]);
		}
	}
	let transformed = sourceText;
	for (const [start, end] of removals.sort(
		(left, right) => right[0] - left[0],
	)) {
		transformed = transformed.slice(0, start) + transformed.slice(end);
	}
	return transformed;
}

/** @param {readonly import("typescript").Diagnostic[]} items */
function formatDiagnostics(items) {
	return ts.formatDiagnosticsWithColorAndContext(items, {
		getCanonicalFileName: (fileName) => fileName,
		getCurrentDirectory: () => root,
		getNewLine: () => ts.sys.newLine,
	});
}
