import { existsSync } from "node:fs";
import { win32 } from "node:path";

export function resolveNpmInvocation(arguments_, options = {}) {
	const {
		fileExists = existsSync,
		nodeExecutable = process.execPath,
		npmExecPath = process.env.npm_execpath,
		path = process.env.PATH,
		platform = process.platform,
	} = options;

	if (typeof npmExecPath === "string" && npmExecPath.length > 0) {
		return {
			command: nodeExecutable,
			arguments: [npmExecPath, ...arguments_],
		};
	}

	if (platform !== "win32") {
		return { command: "npm", arguments: arguments_ };
	}

	const pathDirectories = typeof path === "string"
		? path.split(win32.delimiter)
		: [];
	const directories = [
		win32.dirname(nodeExecutable),
		...pathDirectories.map((directory) =>
			directory.replace(/^"(.*)"$/, "$1")
		),
	];

	for (const directory of new Set(directories)) {
		const npmCliPath = win32.join(
			directory,
			"node_modules",
			"npm",
			"bin",
			"npm-cli.js",
		);
		if (fileExists(npmCliPath)) {
			return {
				command: nodeExecutable,
				arguments: [npmCliPath, ...arguments_],
			};
		}
	}

	throw new Error(
		"Unable to locate the npm CLI on Windows. Run this command through npm.",
	);
}
