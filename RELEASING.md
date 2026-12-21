# Releasing @eubry/jselement

## Current state

The repository is prepared for trusted publishing, but the package is still
marked `"private": true` and `@eubry/jselement` does not yet exist on npm.

The first public version requires a one-time npm bootstrap. Later releases use
GitHub Actions OpenID Connect and do not need an `NPM_TOKEN`.

The GitHub repository is currently private. npm trusted publishing still works
from a private GitHub repository, but npm provenance attestations are not
generated for private source repositories. Make the repository public before the
first trusted publication if public provenance is required.

## One-time npm bootstrap

1. Enable two-factor authentication on the npm account that owns the `@eubry`
   scope.
2. Sign in from a trusted local machine:

   ```powershell
   npm login
   npm whoami
   ```

3. During Phase 4 step 3, remove `"private": true` and set the unpublished
   prerelease base:

   ```powershell
   npm version 1.0.0-beta.0 --no-git-tag-version
   npx changeset pre enter beta
   npm run changeset
   ```

   Add a patch changeset describing the first public prerelease.

4. Apply the changeset:

   ```powershell
   npm run version-packages
   ```

   This verified sequence produces `1.0.0-beta.1`.

5. Review the generated version, changelog, and package contents:

   ```powershell
   npm run check
   npm pack --dry-run
   ```

6. Perform the one-time prerelease publication:

   ```powershell
   npm publish --access public --tag beta
   ```

   The npm account owner must complete the 2FA prompt. This first publication
   creates the package page so a trusted publisher can be configured.

## Configure npm trusted publishing

After the initial package exists, open the package settings on npmjs.com and
add a **GitHub Actions** trusted publisher with these exact values:

| Setting | Value |
| --- | --- |
| Organization or user | `Eubry` |
| Repository | `JSElement` |
| Workflow filename | `release.yml` |
| Environment | `npm` |
| Publish permission | Allow direct `npm publish` |

The values are case-sensitive. The workflow filename is only `release.yml`, not
`.github/workflows/release.yml`.

After the trusted publisher is created, it must complete a successful workflow
publication within two days or npm expires the configuration. Prepare the next
beta release before configuring it if necessary.

## Configure the GitHub environment

1. Open repository **Settings > Environments**.
2. Create an environment named `npm`.
3. Add required reviewers for production publication.
4. Optionally protect environment deployments to the `main` branch and release
   tags.

Under **Settings > Actions > General**, enable **Allow GitHub Actions to create
and approve pull requests**. This is required for the Changesets version PR.

After one successful trusted publication, update npm publishing access to
require 2FA and disallow traditional tokens.

## Automated release flow

Every push to `main` runs the release workflow:

1. `select-mode` detects pending changesets.
2. If changesets exist, `version` creates or updates the version pull request.
3. When that PR is merged, `pack` validates and packages the release.
4. `publish` uses OIDC to publish, create tags, and create GitHub releases.

The publish job is the only job with `id-token: write`. It does not use
`NPM_TOKEN`.

## Routine release

1. Add behavior or documentation changes.
2. Run:

   ```powershell
   npm run changeset
   ```

3. Commit the generated file under `.changeset/`.
4. Merge the feature pull request after CI passes.
5. Review and merge the Changesets version pull request.
6. Approve the `npm` environment deployment when prompted.

## Prerelease lifecycle

Enter prerelease mode once:

```powershell
npx changeset pre enter beta
```

Changesets then versions subsequent releases as beta prereleases until:

```powershell
npx changeset pre exit
```

Do not remove prerelease mode until the beta has been installed and validated in
the Electron consumer.

## Recovery

- If release selection reports `none`, there is no publishable version change.
- If a version PR cannot be created, verify GitHub Actions may create and
  approve pull requests.
- If npm reports `ENEEDAUTH`, verify the trusted publisher owner, repository,
  workflow filename, and environment values.
- If the package is new, complete the one-time npm bootstrap before relying on
  trusted publishing.
- Never add an `NPM_TOKEN` fallback to this workflow.
