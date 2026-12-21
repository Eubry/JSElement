import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const temporaryRoot = mkdtempSync(join(tmpdir(), "jselement-package-"));
const packageFile = JSON.parse(
	readFileSync(join(root, "package.json"), "utf8"),
);

try {
	const packageResult = run(
		"npm",
		[
			"pack",
			"--json",
			"--ignore-scripts",
			"--dry-run=false",
			"--pack-destination",
			temporaryRoot,
		],
		root,
	);
	const packageData = JSON.parse(packageResult);
	const packed = packageData[0];
	const files = new Set(packed.files.map((file) => file.path));
	const requiredFiles = [
		"CHANGELOG.md",
		"LICENSE",
		"README.md",
		"RELEASING.md",
		"SECURITY.md",
		"main.js",
		"main.d.ts",
		"package.json",
		"api/index.js",
		"api/index.d.ts",
		"com/com.js",
		"com/com.d.ts",
	];

	for (const file of requiredFiles) {
		if (!files.has(file)) {
			throw new Error(`Packed archive is missing required file "${file}".`);
		}
	}
	for (const file of files) {
		if (
			file.startsWith("tests/") ||
			file.startsWith("scripts/") ||
			file.startsWith(".github/")
		) {
			throw new Error(`Packed archive exposes development file "${file}".`);
		}
	}

	const consumer = join(temporaryRoot, "consumer");
	const tarball = join(temporaryRoot, packed.filename);
	const typeScriptFile = join(consumer, "consumer.ts");
	const packageJson = join(consumer, "package.json");
	const internalSubpathFile = join(consumer, "internal-subpath.mjs");
	mkdirSync(consumer);
	writeFileSync(typeScriptFile, "", { flag: "wx" });
	writeFileSync(packageJson, '{"type":"module"}\n', { flag: "wx" });
	writeFileSync(internalSubpathFile, "", { flag: "wx" });
	writeFileSync(
		typeScriptFile,
		[
			'import "@eubry/jselement";',
			'import type { JsPanel, JsButton, JsElementAttribute } from "@eubry/jselement";',
			"",
			"const candidate = Com.Body.c?.app;",
			"const panel: JsPanel | undefined = is.JsPanel(candidate) ? candidate : undefined;",
			"const button: JsButton | undefined = panel?.btn?.save;",
			"const definition: JsElementAttribute = {",
			'\ttype: "jsbutton",',
			'\tattr: { value: "Save" },',
			"};",
			"void button;",
			"void definition;",
		].join("\n"),
	);
	writeFileSync(
		internalSubpathFile,
		[
			'try {',
			'  await import("@eubry/jselement/api/index.js");',
			'  throw new Error("Internal package subpath was exposed.");',
			'} catch (error) {',
			'  if (!(error && error.code === "ERR_PACKAGE_PATH_NOT_EXPORTED")) throw error;',
			'}',
		].join("\n"),
	);

	run(
		"npm",
		[
			"install",
			"--dry-run=false",
			"--ignore-scripts",
			"--no-audit",
			"--no-fund",
			tarball,
		],
		consumer,
	);
	run(
		process.execPath,
		[
			join(root, "node_modules", "typescript", "bin", "tsc"),
			"--noEmit",
			"--strict",
			"--module",
			"NodeNext",
			"--moduleResolution",
			"NodeNext",
			"--target",
			"ES2024",
			"--lib",
			"ES2024,DOM,DOM.Iterable",
			typeScriptFile,
		],
		consumer,
	);
	run(process.execPath, [internalSubpathFile], consumer);

	if (!existsSync(join(consumer, "node_modules", ...packageFile.name.split("/")))) {
		throw new Error("Packed package was not installed into the consumer.");
	}
	console.log(
		`Packed ${packed.name}@${packed.version}; ${packed.entryCount} consumer files validated.`,
	);
} finally {
	rmSync(temporaryRoot, { recursive: true, force: true });
}

function run(command, arguments_, cwd) {
	const usesNpmCli = command === "npm" && Boolean(process.env.npm_execpath);
	const executable = usesNpmCli ? process.execPath : command;
	const commandArguments = usesNpmCli
		? [process.env.npm_execpath, ...arguments_]
		: arguments_;
	const result = spawnSync(executable, commandArguments, {
		cwd,
		encoding: "utf8",
		shell: false,
	});
	if (result.status !== 0) {
		throw new Error(
			[
				`Command failed: ${command} ${arguments_.join(" ")}`,
				result.error?.message,
				result.stdout,
				result.stderr,
			]
				.filter(Boolean)
				.join("\n"),
		);
	}
	return result.stdout;
}
