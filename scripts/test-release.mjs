import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { resolveNpmInvocation } from "./npm-command.mjs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const packageLock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const changesetConfig = JSON.parse(
	readFileSync(".changeset/config.json", "utf8"),
);
const formatter = changesetConfig.changelog;
const { planLatestPromotion } = await import("./promote-latest.mjs");
const windowsNode = "C:\\Program Files\\nodejs\\node.exe";
const windowsNpmCli =
	"C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js";
const windowsNpmInvocation = resolveNpmInvocation(["--version"], {
	nodeExecutable: windowsNode,
	npmExecPath: windowsNpmCli,
	platform: "win32",
});
if (
	windowsNpmInvocation.command !== windowsNode ||
	JSON.stringify(windowsNpmInvocation.arguments) !==
		JSON.stringify([windowsNpmCli, "--version"])
) {
	throw new Error(
		"Windows npm invocation must run the JavaScript CLI through Node.",
	);
}
const adjacentNpmInvocation = resolveNpmInvocation(["--version"], {
	fileExists: (file) => file === windowsNpmCli,
	nodeExecutable: windowsNode,
	npmExecPath: "",
	path: "",
	platform: "win32",
});
if (
	adjacentNpmInvocation.command !== windowsNode ||
	adjacentNpmInvocation.arguments[0] !== windowsNpmCli
) {
	throw new Error("Windows npm invocation must resolve npm beside Node.");
}
if (typeof formatter !== "string") {
	throw new Error("Changesets must use a resolvable local changelog formatter.");
}
await import(formatter);

if (
	packageJson.version !== packageLock.version ||
	packageJson.version !== packageLock.packages?.[""]?.version
) {
	throw new Error(
		`Package version mismatch: package=${packageJson.version}, lockfile=${packageLock.version}, root=${packageLock.packages?.[""]?.version}.`,
	);
}

if (changesetConfig.access !== packageJson.publishConfig?.access) {
	throw new Error(
		"Changesets access and package publishConfig.access must match.",
	);
}
if (
	changesetConfig.baseBranch !== "main" ||
	formatter !== "@changesets/cli/changelog"
) {
	throw new Error("Changesets repository configuration does not match main.");
}
if (
	!packageJson.scripts?.["version-packages"]?.includes(
		"npm install --package-lock-only",
	)
) {
	throw new Error(
		"The version-packages script must synchronize package-lock.json.",
	);
}
if (
	packageJson.scripts?.["promote:latest"] !==
	"node scripts/promote-latest.mjs"
) {
	throw new Error(
		"The promote:latest script must use the dist-tag promotion helper.",
	);
}

const promotionPackage = {
	name: "@eubry/jselement",
	version: "1.0.0-beta.3",
};
const promotionState = { mode: "pre", tag: "beta" };
if (
	planLatestPromotion(promotionPackage, promotionState, {
		latest: "1.0.0-beta.1",
		beta: "1.0.0-beta.3",
	}) !== "@eubry/jselement@1.0.0-beta.3"
) {
	throw new Error("Release promotion must target the active prerelease.");
}
if (
	planLatestPromotion(promotionPackage, promotionState, {
		latest: "1.0.0-beta.3",
		beta: "1.0.0-beta.3",
	}) !== null
) {
	throw new Error("An already-promoted prerelease must be a no-op.");
}
try {
	planLatestPromotion(promotionPackage, promotionState, {
		latest: "1.0.0-beta.1",
		beta: "1.0.0-beta.2",
	});
	throw new Error("A mismatched prerelease unexpectedly passed validation.");
} catch (error) {
	if (
		!(error instanceof Error) ||
		!error.message.startsWith("Refusing to promote")
	) {
		throw error;
	}
}

const prereleaseTag = /^\d+\.\d+\.\d+-([0-9A-Za-z-]+)/.exec(
	packageJson.version,
)?.[1];
const preFile = ".changeset/pre.json";
const readme = readFileSync("README.md", "utf8");
const encodedPackageName = encodeURIComponent(packageJson.name);

if (existsSync(preFile)) {
	const preState = JSON.parse(readFileSync(preFile, "utf8"));
	if (
		preState.mode !== "pre" ||
		preState.tag !== prereleaseTag
	) {
		throw new Error(
			`Prerelease state mismatch: package tag=${prereleaseTag}, Changesets tag=${preState.tag}.`,
		);
	}
	const badge =
		`https://img.shields.io/npm/v/${encodedPackageName}/${prereleaseTag}` +
		`?label=npm%20${prereleaseTag}`;
	if (!readme.includes(badge) || !readme.includes("Current prerelease")) {
		throw new Error(
			`README must track the npm "${prereleaseTag}" dist-tag during prerelease mode.`,
		);
	}
} else if (prereleaseTag) {
	throw new Error(
		`Package version ${packageJson.version} is prerelease but .changeset/pre.json is missing.`,
	);
} else {
	const badge =
		`https://img.shields.io/npm/v/${encodedPackageName}?label=npm`;
	if (!readme.includes(badge) || !readme.includes("Current version")) {
		throw new Error("README must track the npm release version.");
	}
}

for (const file of [
	".github/workflows/release.yml",
	".github/workflows/changeset-status.yml",
	"scripts/promote-latest.mjs",
	"RELEASING.md",
]) {
	if (!existsSync(resolve(file))) {
		throw new Error(`Release configuration is missing "${file}".`);
	}
}

const releaseWorkflow = readFileSync(
	".github/workflows/release.yml",
	"utf8",
);
if (!releaseWorkflow.includes("id-token: write")) {
	throw new Error("Release workflow does not request npm OIDC permission.");
}
if (/NPM_TOKEN|NODE_AUTH_TOKEN/.test(releaseWorkflow)) {
	throw new Error("Release workflow must not contain an npm token reference.");
}
if (
	!releaseWorkflow.includes("promote_latest") ||
	!releaseWorkflow.includes("npm run promote:latest")
) {
	throw new Error(
		"Release workflow must support promoting the active prerelease to latest.",
	);
}
const releasing = readFileSync("RELEASING.md", "utf8");
if (!releasing.includes("`npm dist-tag` management")) {
	throw new Error(
		"Release documentation must require npm dist-tag trusted-publisher access.",
	);
}

console.log(
	`Release tooling resolved ${formatter} and matches package publication settings.`,
);
