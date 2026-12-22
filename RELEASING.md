# Releasing @eubry/jselement

## Current state

`@eubry/jselement` is published on npm. The package bootstrap and the
workflow-originated trusted-publishing validation are complete.

The repository remains in Changesets prerelease mode with the `beta` tag.
During prerelease mode, the release workflow publishes to `beta` and then
promotes the same version to `latest`. This keeps the npm package page and an
unqualified install aligned with the active beta until the first stable
release.

Releases now use GitHub Actions OpenID Connect and do not need an `NPM_TOKEN`.
The `release.yml` run following merge of the `1.0.0-beta.2` version pull
request successfully published the package and created the git tag. That
workflow publication satisfied npm's trusted-publisher validation requirement.

If the GitHub repository remains private, trusted publishing still works, but
npm provenance attestations are not generated for private source repositories.

## Historical one-time npm bootstrap

The bootstrap is complete and must not be repeated for the existing package.
Keep these steps as recovery notes if the package ever has to be recreated
under a new npm name.

1. Enable two-factor authentication on the npm account that owns the `@eubry`
   scope.
2. Sign in from a trusted local machine:

   ```powershell
   npm login
   npm whoami
   ```

3. On an unpublished package checkout, remove `"private": true` and set the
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

   This command synchronizes `package.json` and all package-lock root version
   fields after Changesets runs. Do not replace it with `changeset version`
   directly.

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

## npm trusted publishing

The package already has a trusted publisher configured. Use these values to
audit or recreate the configuration:

Open the package settings on npmjs.com and inspect the **GitHub Actions**
trusted publisher:

| Setting | Value |
| --- | --- |
| Organization or user | `Eubry` |
| Repository | `JSElement` |
| Workflow filename | `release.yml` |
| Environment | `npm` |
| Allowed actions | Allow direct `npm publish` and `npm dist-tag` management |

The values are case-sensitive. The workflow filename is only `release.yml`, not
`.github/workflows/release.yml`.

Both allowed actions are required. If the trusted publisher predates dist-tag
support and the connection cannot be edited, remove it and recreate it with
the same values above and both actions selected.

The required validation publication is complete. If a pending trusted publisher
is created again, it must complete a successful `release.yml` publication
within npm's validation window. Do not replace the publisher values to fix a
workflow failure; first verify the repository, workflow, environment, and
OIDC permissions.

## Configure the GitHub environment

1. Open repository **Settings > Environments** and inspect the `npm`
   environment referenced by `release.yml`.
2. Keep the required reviewers configured for the desired human approval gate.
3. Optionally protect environment deployments to the `main` branch and release
   tags.

Under **Settings > Actions > General**, enable **Allow GitHub Actions to create
and approve pull requests**. This is required for the Changesets version PR.

After the successful trusted publication, verify npm publishing access still
requires 2FA and does not rely on a traditional automation token.

## Automated release flow

Every push to `main` runs the release workflow:

1. `select-mode` detects pending changesets.
2. If changesets exist, `version` creates or updates the version pull request.
3. When that PR is merged, `pack` validates and packages the release.
4. `publish` waits for the `npm` environment as configured, uses OIDC to
   publish, creates the git tag, creates the GitHub release, and promotes an
   active prerelease to `latest`.

The publish and manual promotion jobs are the only jobs with
`id-token: write`. Neither uses `NPM_TOKEN`.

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
7. Confirm both `beta` and `latest` point to the published prerelease. A stable
   release moves `latest` through the normal npm publish.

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
- If npm reports that a publisher is pending after a successful workflow
  publication, inspect the package's trusted-publisher settings directly
  before publishing anything else.
- If `latest` is stale after an earlier prerelease publication, open the
  **Release** workflow's manual run dialog, select **Promote the current
  published prerelease to latest**, and approve the `npm` deployment. The job
  verifies that `beta` already points to the checked-out package version
  before changing `latest`. The package owner can perform the same guarded
  repair from a trusted local machine without republishing:

  ```powershell
  npm login
  npm run promote:latest
  ```

  Local authentication still requires the package's configured 2FA.
- If recreating a package, complete the historical bootstrap before relying
  on trusted publishing.
- Never add an `NPM_TOKEN` fallback to this workflow.
