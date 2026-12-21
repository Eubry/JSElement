import { createHash } from "node:crypto";
import { fork, spawn } from "node:child_process";
import {
	existsSync,
	readFileSync,
	readdirSync,
	statSync,
	watch,
} from "node:fs";
import {
	dirname,
	isAbsolute,
	join,
	relative,
	resolve,
	sep,
} from "node:path";
import { fileURLToPath } from "node:url";
import {
	countText,
	errorText,
	infoText,
	successText,
	supportsColor,
	warningText,
} from "./terminal-output.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const scope = readScope();
const sourceDirectory = scope.directory;
const scopeArgument = `--scope=${scope.name}`;
const ignoredDirectories = new Set([
	".git",
	".github",
	"coverage",
	"docs",
	"node_modules",
	"scripts",
	"tests",
]);
const checks = [
	{
		label: "Source type structure",
		args: [
			join(root, "scripts", "check-types.mjs"),
			scopeArgument,
		],
	},
];

/** @type {Set<import("node:child_process").ChildProcess>} */
const activeChildren = new Set();
/** @type {Map<number, {resolve: (result: {exitCode: number, issueCount: number}) => void, sent: boolean}>} */
const declarationRequests = new Map();
let declarationServiceReady = false;
let nextDeclarationRequestId = 1;
/** @type {ReturnType<typeof setTimeout> | null} */
let timer = null;
let running = false;
let rerunRequested = false;
let stopping = false;
const sourceFingerprints = snapshotSourceFiles(sourceDirectory);

const declarationService = fork(
	join(root, "scripts", "check-declarations.mjs"),
	["--watch-service", scopeArgument],
	{
		cwd: root,
		env: childEnvironment(),
		stdio: ["ignore", "inherit", "inherit", "ipc"],
	},
);
activeChildren.add(declarationService);
declarationService.on("message", handleDeclarationServiceMessage);
declarationService.once("error", (error) => {
	console.error(
		errorText(`Declaration compatibility service failed: ${error.message}`),
	);
	stop(1);
});
declarationService.once("exit", (code) => {
	activeChildren.delete(declarationService);
	if (stopping) return;
	console.error(
		errorText(
			`Declaration compatibility service stopped unexpectedly${code === null ? "" : ` (code ${code})`}.`,
		),
	);
	stop(1);
});

const watcher = watch(sourceDirectory, { recursive: true }, (_event, fileName) => {
	if (
		typeof fileName !== "string" ||
		isIgnoredPath(fileName) ||
		!isSourceFile(fileName)
	) return;
	try {
		const path = join(sourceDirectory, fileName);
		const key = sourceKey(path);
		const fingerprint = fileFingerprint(path);
		const previous = sourceFingerprints.get(key);
		const existed = sourceFingerprints.has(key);
		if (existed && previous === fingerprint) return;
		sourceFingerprints.set(key, fingerprint);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(errorText(`Could not inspect changed source: ${message}`));
		stop(1);
		return;
	}
	scheduleRun();
});

watcher.on("error", (error) => {
	console.error(errorText(`Source watcher failed: ${error.message}`));
	stop(1);
});

process.once("SIGINT", () => stop(130));
process.once("SIGTERM", () => stop(143));

console.log(
	infoText(
		`Watching ${scope.name} for JavaScript and declaration changes...`,
	),
);
scheduleRun(0);

/** @param {string} fileName */
function isSourceFile(fileName) {
	return fileName.endsWith(".js") || fileName.endsWith(".d.ts");
}

/** @param {string} fileName */
function isIgnoredPath(fileName) {
	return fileName
		.replaceAll("\\", "/")
		.split("/")
		.some((part) => ignoredDirectories.has(part));
}

/** @returns {{name: string, directory: string}} */
function readScope() {
	const args = process.argv.slice(2);
	if (args.length !== 1 || !args[0].startsWith("--scope=")) {
		console.error(
			errorText(
				"Usage: node scripts/watch-library.mjs --scope=<folder>",
			),
		);
		process.exit(1);
	}

	const requestedScope = args[0].slice("--scope=".length);
	if (!requestedScope) {
		console.error(errorText("The --scope value must not be empty."));
		process.exit(1);
	}

	const directory = resolve(root, requestedScope);
	const relativeScope = relative(root, directory);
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
	if (!existsSync(directory) || !statSync(directory).isDirectory()) {
		console.error(
			errorText(`The --scope directory does not exist: ${requestedScope}`),
		);
		process.exit(1);
	}

	return {
		name: relative(root, directory).replaceAll("\\", "/") || ".",
		directory,
	};
}

/**
 * @param {string} directory
 * @returns {Map<string, string | null>}
 */
function snapshotSourceFiles(directory) {
	/** @type {Map<string, string | null>} */
	const result = new Map();

	/** @param {string} currentDirectory */
	function visit(currentDirectory) {
		for (const entry of readdirSync(currentDirectory, { withFileTypes: true })) {
			const path = join(currentDirectory, entry.name);
			if (entry.isDirectory()) {
				if (ignoredDirectories.has(entry.name)) continue;
				visit(path);
			} else if (isSourceFile(entry.name)) {
				result.set(sourceKey(path), fileFingerprint(path));
			}
		}
	}

	visit(directory);
	return result;
}

/** @param {string} path */
function fileFingerprint(path) {
	try {
		return createHash("sha1").update(readFileSync(path)).digest("hex");
	} catch (error) {
		if (
			typeof error === "object" &&
			error !== null &&
			"code" in error &&
			(error.code === "ENOENT" || error.code === "ENOTDIR")
		) {
			return null;
		}
		throw error;
	}
}

/** @param {string} path */
function sourceKey(path) {
	return relative(sourceDirectory, path).toLowerCase();
}

/** @param {number} [delay] */
function scheduleRun(delay = 150) {
	rerunRequested = true;
	if (running || stopping) return;
	if (timer) clearTimeout(timer);
	timer = setTimeout(runChecks, delay);
}

async function runChecks() {
	timer = null;
	rerunRequested = false;
	running = true;
	let passed = true;
	const startedAt = new Date().toLocaleTimeString();

	clearTerminal();
	console.log(infoText(`\n[${startedAt}] Checking ${scope.name} sources...`));
	const results = await Promise.all(
		[
			...checks.map(async (check) => {
				if (stopping) return { exitCode: 0, issueCount: 0 };
				console.log(infoText(`\n> ${check.label} (running)`));
				const result = await runNode(check.args);
				writeCheckResult(check.label, result.output);
				return result;
			}),
			(async () => {
				const label = "Strict types and declaration compatibility";
				console.log(infoText(`\n> ${label} (running)`));
				const result = await requestDeclarationCheck();
				console.log(infoText(`\n> ${label} (complete)`));
				return result;
			})(),
		],
	);
	passed = results.every((result) => result.exitCode === 0);
	const totalIssues = results.reduce(
		(sum, result) => sum + result.issueCount,
		0,
	);

	running = false;
	if (stopping) return;
	const statusStart = `\nSource check ${passed ? "passed" : "failed"}. Total issues reported: `;
	/** @type {(message: string) => string} */
	const formatStatus = passed
		? (message) => successText(message)
		: (message) => errorText(message, process.stdout);
	console.log(
		`${formatStatus(statusStart)}${countText(totalIssues)}${formatStatus(".")} Waiting for changes...`,
	);
	if (rerunRequested) {
		console.log(
			warningText(
				"Source changed during this pass; queuing another check...",
				process.stdout,
			),
		);
		scheduleRun(0);
	}
}

/**
 * @param {string[]} args
 * @returns {Promise<{exitCode: number, issueCount: number, output: string}>}
 */
function runNode(args) {
	return new Promise((resolve) => {
		let settled = false;
		/** @type {string[]} */
		const chunks = [];
		const child = spawn(process.execPath, args, {
			cwd: root,
			env: childEnvironment(),
			stdio: ["ignore", "pipe", "pipe"],
		});
		activeChildren.add(child);
		child.stdout?.setEncoding("utf8");
		child.stderr?.setEncoding("utf8");
		child.stdout?.on("data", (chunk) => chunks.push(String(chunk)));
		child.stderr?.on("data", (chunk) => chunks.push(String(chunk)));

		child.once("error", (error) => {
			chunks.push(
				`${errorText(`Could not start library check: ${error.message}`)}\n`,
			);
			if (!settled) {
				settled = true;
				activeChildren.delete(child);
				resolve({
					exitCode: 1,
					issueCount: 1,
					output: chunks.join(""),
				});
			}
		});
		child.once("close", (code) => {
			activeChildren.delete(child);
			if (!settled) {
				settled = true;
				const output = chunks.join("");
				resolve({
					exitCode: code ?? 1,
					issueCount: issueCountFromOutput(output, code),
					output,
				});
			}
		});
	});
}

/**
 * @param {string} output
 * @param {number | null} exitCode
 */
function issueCountFromOutput(output, exitCode) {
	const plainOutput = output.replace(
		/\x1b\[[0-?]*[ -/]*[@-~]/g,
		"",
	);
	const matches = [
		...plainOutput.matchAll(/(?:Type structure )?issues reported:\s*(\d+)/gi),
	];
	if (matches.length > 0) {
		return Number(matches.at(-1)?.[1] ?? 0);
	}
	return exitCode === 0 ? 0 : 1;
}

function childEnvironment() {
	return {
		...process.env,
		...(supportsColor(process.stdout)
			? { FORCE_COLOR: process.env.FORCE_COLOR ?? "1" }
			: {}),
	};
}

/** @returns {Promise<{exitCode: number, issueCount: number}>} */
function requestDeclarationCheck() {
	return new Promise((resolve) => {
		const requestId = nextDeclarationRequestId;
		nextDeclarationRequestId += 1;
		declarationRequests.set(requestId, { resolve, sent: false });
		sendPendingDeclarationRequests();
	});
}

function sendPendingDeclarationRequests() {
	if (!declarationServiceReady) return;
	for (const [requestId, request] of declarationRequests) {
		if (request.sent) continue;
		request.sent = true;
		declarationService.send({ type: "check", requestId });
	}
}

/** @param {unknown} message */
function handleDeclarationServiceMessage(message) {
	if (typeof message !== "object" || message === null || !("type" in message)) {
		return;
	}
	if (message.type === "ready") {
		declarationServiceReady = true;
		sendPendingDeclarationRequests();
		return;
	}
	if (
		message.type === "result" &&
		"requestId" in message &&
		"exitCode" in message &&
		"issueCount" in message &&
		typeof message.requestId === "number" &&
		typeof message.exitCode === "number" &&
		typeof message.issueCount === "number"
	) {
		const request = declarationRequests.get(message.requestId);
		declarationRequests.delete(message.requestId);
		request?.resolve({
			exitCode: message.exitCode,
			issueCount: message.issueCount,
		});
	}
}

/**
 * @param {string} label
 * @param {string} output
 */
function writeCheckResult(label, output) {
	console.log(infoText(`\n> ${label} (complete)`));
	if (output) process.stdout.write(output.trimEnd() + "\n");
}

function clearTerminal() {
	if (!process.stdout.isTTY || process.env.CI) return;
	process.stdout.write("\x1b[2J\x1b[3J\x1b[H");
}

/** @param {number} [exitCode] */
function stop(exitCode = 0) {
	if (stopping) return;
	stopping = true;
	process.exitCode = exitCode;
	if (timer) clearTimeout(timer);
	watcher.close();
	for (const child of activeChildren) child.kill();
}
