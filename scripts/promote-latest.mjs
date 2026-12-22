import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { resolveNpmInvocation } from "./npm-command.mjs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const prePath = ".changeset/pre.json";

function readDistTags() {
	const npm = resolveNpmInvocation([
		"view",
		packageJson.name,
		"dist-tags",
		"--json",
	]);
	return JSON.parse(
		execFileSync(
			npm.command,
			npm.arguments,
			{
				encoding: "utf8",
				stdio: ["ignore", "pipe", "inherit"],
			},
		),
	);
}

export function planLatestPromotion(packageJson, preState, distTags) {
	const prereleaseTag = preState?.tag;
	if (
		preState?.mode !== "pre" ||
		typeof prereleaseTag !== "string" ||
		prereleaseTag.length === 0
	) {
		throw new Error("Changesets prerelease metadata is invalid.");
	}
	if (!packageJson.version.includes(`-${prereleaseTag}.`)) {
		throw new Error(
			`Package version ${packageJson.version} does not use the "${prereleaseTag}" prerelease tag.`,
		);
	}
	if (
		distTags === null ||
		typeof distTags !== "object" ||
		Array.isArray(distTags)
	) {
		throw new Error("npm did not return valid dist-tag metadata.");
	}
	if (distTags[prereleaseTag] !== packageJson.version) {
		throw new Error(
			`Refusing to promote ${packageJson.name}@${packageJson.version}: ` +
				`npm tag "${prereleaseTag}" points to ${distTags[prereleaseTag] ?? "nothing"}.`,
		);
	}

	return distTags.latest === packageJson.version
		? null
		: `${packageJson.name}@${packageJson.version}`;
}

function promoteLatest() {
	if (!existsSync(prePath)) {
		console.log(
			"No Changesets prerelease is active; npm publish already owns the latest tag.",
		);
		return;
	}

	const preState = JSON.parse(readFileSync(prePath, "utf8"));
	const tags = readDistTags();
	const packageSpec = planLatestPromotion(packageJson, preState, tags);
	if (packageSpec === null) {
		console.log(
			`${packageJson.name}@${packageJson.version} is already the npm latest version.`,
		);
		return;
	}

	const npm = resolveNpmInvocation([
		"dist-tag",
		"add",
		packageSpec,
		"latest",
	]);
	execFileSync(npm.command, npm.arguments, { stdio: "inherit" });

	const promotedTags = readDistTags();
	if (promotedTags.latest !== packageJson.version) {
		throw new Error(
			`npm latest did not move to ${packageJson.name}@${packageJson.version}.`,
		);
	}

	console.log(
		`Promoted ${packageJson.name}@${packageJson.version} to the npm latest tag.`,
	);
}

const entryPoint = process.argv[1];
if (entryPoint && import.meta.url === pathToFileURL(resolve(entryPoint)).href) {
	promoteLatest();
}
