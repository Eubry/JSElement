# Contributing to JSElement

## Setup

Use Node.js 22.12.0 or newer.

```powershell
npm ci
```

## Development

```powershell
npm run watch
```

Run the complete validation before opening a pull request:

```powershell
npm run check
```

## Change requirements

- Keep runtime behavior and sibling `.d.ts` declarations synchronized.
- Add or update tests for behavior changes.
- Keep consumer-facing imports limited to `@eubry/jselement`.
- Do not expose internal package paths through `exports`.
- Update [README.md](./README.md), the API guide, and the changelog when the
  public contract changes.

## Commit and pull request guidance

- Use focused commits with clear subjects.
- Explain breaking changes explicitly.
- Include screenshots or a minimal example for visible behavior changes.
- Keep generated/package-lock changes in the same commit as their source.

All automated checks must pass before a pull request is merged.
