---
name: jselement-release
description: Maintain, validate, version, and publish the JSElement package with its JavaScript/declaration contract, Changesets prereleases, npm trusted publishing, SHA-256 Git history, and GitHub Actions safeguards.
---

# JSElement Release and Architecture

Use this skill for work in the standalone JSElement repository, including
package API changes, declaration generation, dependency updates, CI, Changesets
versioning, npm publication, trusted publishing, prerelease promotion, and
version-documentation drift.

## Repository Invariants

- Package name: `@eubry/jselement`.
- Package root is the repository root.
- `main.js` is the only supported runtime entry and `main.d.ts` is its
  declaration entry.
- `api/index.js` is the side-effect-free API barrel.
- `main.js` and `com/com.js` intentionally install browser globals. Keep them
  listed in `package.json` `sideEffects`.
- `Com`, `is`, `rgb`, and `rgba` are runtime globals. `JsTag`, `JsPanel`, and
  `JsButton` are type-only module exports and runtime constructors exposed
  through `Com.Element`.
- Every implementation JavaScript file must retain a sibling `.d.ts`.
- Internal paths such as `api/`, `com/`, `element/`, and `event/` are not public
  package exports.
- The repository is a browser/Electron-renderer library, not a Node SSR
  package. Consumer runtime tests must provide a DOM.
- The Git repository uses SHA-256 object IDs. Do not silently initialize a
  SHA-1 checkout or use older checkout actions that do so.

## Inspect Before Editing

Run these checks before changing release or package behavior:

```powershell
git rev-parse --show-object-format
git status --short --branch
npx changeset status
node -e "const p=require('./package.json'); const l=require('./package-lock.json'); console.log({package:p.version, lock:l.version, root:l.packages[''].version})"
```

Expected:

- Object format: `sha256`.
- `package.json.version`, `package-lock.json.version`, and
  `package-lock.json.packages[""].version` are identical.
- If `.changeset/pre.json` exists, its `tag` matches the package prerelease
  label, for example `beta`.

Read [RELEASING.md](../../../RELEASING.md) for the current npm and repository
state. Treat that file as the operational source of truth.

## Validation Gate

Use the repository's complete gate instead of reconstructing individual checks:

```powershell
npm ci
npm run check
npm audit --audit-level=high
```

`npm run check` verifies:

- TypeScript and checked JavaScript
- JS/`.d.ts` compatibility
- Vitest DOM behavior
- External TypeScript consumer usage
- Packed-package installation and blocked internal subpaths
- Release metadata and drift guards
- `npm pack --dry-run`

For declaration changes, also run:

```powershell
npm run types:emit
```

Review the generated `com/com.d.ts` diff. Keep its `declare global` contract.

## Package API Changes

When changing public behavior:

1. Update JavaScript JSDoc descriptions and type contracts.
2. Update the sibling `.d.ts`.
3. Update `api/index.js` and `api/index.d.ts` only for intentional public
   exports.
4. Update README and API/usage documentation.
5. Add a focused Vitest case and, when relevant, an external consumer type
   case.
6. Run `npm run check`.
7. Add a Changeset.

Do not expose internal implementation modules through `package.json.exports`.
Do not make runtime exports for classes that are intentionally type-only.

## Versioning and Changesets

Always use the package script for version application:

```powershell
npm run version-packages
```

It runs:

```text
changeset version
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
```

Do not replace it with raw `changeset version`; doing so can leave the
lockfile at the previous version.

For a normal release:

```powershell
npm run changeset
npm run version-packages
npm run check
```

For the current prerelease line, the package state contains
`.changeset/pre.json`. A patch changeset advances the prerelease by one
suffix, for example `1.0.0-beta.4` to `1.0.0-beta.5`.

Do not manually edit:

- `.changeset/pre.json`
- generated package versions
- generated lockfile version fields
- generated changelog entries

except for an explicitly documented recovery procedure.

## Version-Drift Guard

`scripts/test-release.mjs` is the release invariant check. It must fail if:

- `package.json.version` differs from either lockfile version field.
- Changesets prerelease mode/tag differs from the package version suffix.
- The README badge follows the wrong npm dist-tag.
- `version-packages` no longer synchronizes the lockfile.
- Release configuration no longer matches `publishConfig.access`.
- A long-lived npm token appears in the release workflow.
- `id-token: write` is granted outside the intended OIDC publish/promotion job.

For prereleases, the README badge must use the active tag:

```text
https://img.shields.io/npm/v/%40eubry%2Fjselement/beta?label=npm%20beta
```

For a stable release, the badge must return to the unqualified npm version.
Do not use the stable badge during prerelease mode because npm `latest` and
the active prerelease tag can point to different versions.

## GitHub Actions and SHA-256 Git

The repository uses SHA-256 Git object IDs. Keep these actions:

```yaml
uses: actions/checkout@v7
uses: actions/setup-node@v7
```

`checkout@v4` is not acceptable: it creates a SHA-1 workspace and cannot
reliably fetch GitHub SHA-256 PR merge refs.

Do not "fix" a SHA-256 checkout error by:

- changing the repository object format
- force-pushing unrelated history
- overriding PR merge-ref checkout
- converting the main repository in place

The release workflow is split by privilege:

- `select-mode`: read-only
- `version`: contents and pull-request write
- `pack`: read-only
- `publish`: contents write plus `id-token: write`
- `promote-latest`: read plus `id-token: write`

No `NPM_TOKEN` or `NODE_AUTH_TOKEN` is allowed.

## npm Trusted Publishing

Trusted publisher values:

| Field | Value |
| --- | --- |
| Provider | GitHub Actions |
| Owner | `Eubry` |
| Repository | `JSElement` |
| Workflow filename | `release.yml` |
| Environment | `npm` |
| Allowed actions | `npm publish` and `npm dist-tag` |

The workflow must exist before the trusted publisher is configured. npm's
pending validation expires if a workflow publish does not validate it in the
required window.

The npm package must exist before trusted publishing can be configured. The
historical first publication/bootstrap is documented in
[RELEASING.md](../../../RELEASING.md); do not repeat it for the existing package.

Use GitHub-hosted runners and Node 24 with a current npm CLI in release jobs.
The trusted publisher is an OIDC capability, not a secret. Never print,
capture, or commit npm credentials.

If publishing a public package from a private GitHub repository, trusted
publishing still works, but npm provenance is not generated for that private
source repository.

## Automated Release Flow

1. `npm run changeset` creates the intended changeset.
2. Commit and push the feature changeset.
3. The Release workflow selects `version` mode and creates or updates the
   Changesets version PR.
4. Validate and merge the version PR.
5. The next Release run enters `pack`, then `publish`.
6. Approve the `npm` environment deployment if required.
7. Verify the expected npm dist-tags and Git tag.

During active prerelease mode, the release flow publishes to `beta` and uses
the guarded `promote:latest` helper to move `latest` only when the active
prerelease version and registry tags match.

For a stale `latest`, use the protected workflow's manual
`promote_latest` input or:

```powershell
npm login
npm run promote:latest
```

The helper must refuse:

- a version that is not prerelease
- a `beta` tag that does not match the checked-out package version
- a no-op or unrelated dist-tag promotion

## GitHub PR Handling

- The bot's branch `changeset-release/main` is automation-owned.
- Do not manually create a competing version commit when the Changesets version
  PR already represents the same release.
- If a release PR and local `main` diverge, compare package/changelog/
  prerelease trees before choosing whether to close or merge.
- Close incompatible Dependabot major updates rather than merging blindly when
  the package's tooling API is incompatible.

TypeScript is intentionally pinned to the 5.9 line until a deliberate migration
is designed. TypeScript 7 package-root exports no longer provide the compiler
API used by the declaration checker.

## Failure Playbooks

### SHA-256 PR checkout fails

- Verify the repository reports `sha256`.
- Upgrade to `actions/checkout@v7`.
- Fetch the synthetic PR merge ref in a temporary SHA-256 repository to prove
  the ref exists.
- Do not change repository history.

### `changeset version` drift

- Restore a clean state.
- Run `npm run version-packages`.
- Run `node scripts/test-release.mjs`.
- Confirm all three version locations match.

### Changeset changelog needs a token

- Keep the configured local formatter `@changesets/cli/changelog`.
- Do not add a personal GitHub token to repository or release secrets for
  normal local versioning.

### `npm publish --dry-run` breaks package tests

The outer publish dry run propagates `npm_config_dry_run` to child processes.
The package test must force:

```text
npm pack --dry-run=false
npm install --dry-run=false
```

so its temporary tarball consumer test actually runs.

### Pending trusted publisher

- Verify `release.yml` filename, owner, repository, and environment spelling.
- Confirm the GitHub `npm` environment exists.
- Complete an actual publish from `release.yml`.
- Do not add an npm token fallback.

## Completion Checklist

Before publishing or handing work to another agent:

- [ ] Worktree state is understood, including unrelated user changes.
- [ ] `npm run check` passes.
- [ ] `npm audit --audit-level=high` has no high/critical issue.
- [ ] `npm run version-packages` was used for version changes.
- [ ] Package and lockfile versions match.
- [ ] README badge/dist-tag matches stable or prerelease state.
- [ ] Changesets status is expected.
- [ ] `npm publish --dry-run --access public --tag <active-tag>` passes when
      publication is in scope.
- [ ] Actual npm publication is performed only after explicit user approval.
- [ ] Git tags, npm version, and dist-tags are verified after release.

Never use force publication, amend release history, or expose authentication
credentials as a shortcut.
