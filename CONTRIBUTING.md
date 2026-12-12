# Contributing to VOIC

## Working on the repository

Use `mahmoud`, the permanent working and default branch. Keep changes focused and preserve existing work. Read [AGENTS.md](AGENTS.md) and [the project plan](docs/project-plan.md). Changes to the frontend also follow [frontend/AGENTS.md](frontend/AGENTS.md).

1. Run `git status --short --branch` and `git fetch origin` before integrating. Compare local and remote history before changing either. Use normal fast-forward pushes to `origin/mahmoud`.
2. Keep package changes in the package that uses them. The two pnpm lockfiles are versioned, and CI installs with `--frozen-lockfile`.
3. Preserve the Arabic and English UI, existing product IDs, recipe relationships, assets and Git LFS attributes. Use reviewed TypeORM migrations for approved schema changes. Keep schema synchronization disabled.
4. Stage explicit paths and review `git diff --cached`. Keep environment files, credentials, account captures, backups, uploads, loose recordings and build output out of Git. Documentation screenshots should show public pages or synthetic fixtures.
5. Updating `main` is an explicit integration step. Check deployment triggers, protection rules and required checks before updating it. Preserve both histories through a normal merge. Keep the active database on MySQL.

## Verification

Use the Node and pnpm versions in the [local setup](README.md#local-setup). From the package you changed:

```powershell
pnpm.cmd test
pnpm.cmd typecheck
pnpm.cmd build
```

When preserving a running backend, direct an additional backend build to an ignored output directory such as `pnpm.cmd build --outDir .tmp/contributor-build`. Documentation-only changes do not require dependency installation. Check relative links, example settings and screenshot contents.

Run browser and database integration tests against isolated disposable data. The [backend guide](backend/README.md#verification) and [manual acceptance guide](docs/manual-acceptance.md) describe the commands and boundaries. Report whether a check used real or fixture data. The [release verification workflow](.github/workflows/verification.yml) runs frozen installs, unit tests, type checks, builds, audits and isolated native MySQL and Chrome journeys.
