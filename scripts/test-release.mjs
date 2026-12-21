import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const changesetConfig = JSON.parse(
	readFileSync(".changeset/config.json", "utf8"),
);
const formatter = changesetConfig.changelog;
if (typeof formatter !== "string") {
	throw new Error("Changesets must use a resolvable local changelog formatter.");
}
await import(formatter);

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
for (const file of [
	".github/workflows/release.yml",
	".github/workflows/changeset-status.yml",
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

console.log(
	`Release tooling resolved ${formatter} and matches package publication settings.`,
);
