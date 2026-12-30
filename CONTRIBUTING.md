# Contributing

Moment Search is currently developed by one builder. This guide provides a lightweight, reviewable workflow rather than requiring a full team or a particular GitHub feature.

## Development

Follow the [setup instructions](README.md#run-locally). Run `npm test` for changes to search behavior or the extension's shared search logic. Manually check the website and extension when changing their user-facing behavior. Document validation performed and any limitations.

## Workflow

1. Define the problem and acceptance criteria before nontrivial changes. Use the [product process](docs/product/operating-process.md) for product work.
2. Keep changes focused. Prefer one coherent change per commit, including its tests and directly related documentation. Split independently reviewable work; do not make a separate commit for every file or save.
3. Review the diff, run relevant checks, and make sure no private data, credentials, or unlicensed content are included.
4. Record meaningful user-facing changes in [CHANGELOG.md](CHANGELOG.md) under **Unreleased**. Do not list every minor edit.
5. When using a pull request, summarize the problem, solution, validation, and remaining risks. The [pull request template](.github/pull_request_template.md) provides a starting point.

Never claim a change is tested, deployed, or released without verifying it.

## Branch and pull request workflow

Keep `main` as the integration branch. Start each independently reviewable change on a short-lived branch from an up-to-date `main`, and open a pull request before merging. Use descriptive names such as `feat/google-login`, `fix/caption-parser`, or `docs/product-architecture`. Do not reuse one branch for unrelated features or commit directly to `main` as the normal workflow.

1. Update `main` from the remote, then create the branch: `git switch -c docs/example`.
2. Make focused commits that include related tests and documentation.
3. Push the branch, open a pull request against `main`, and describe the changes and verification.
4. Review the diff and relevant checks; address unresolved feedback and blockers before merging.
5. After merging, update local `main` and delete the merged feature branch when it is no longer needed.

These are project conventions, not currently enforced repository rules. A pull request or branch alone does not guarantee independent review or passing checks. Avoid committing secrets, private data, or model weights without explicit permission.

## Commit messages

Use a concise, imperative subject in the form `type(scope): description`. The scope is optional; choose a name that helps a reader understand the affected area.

| Type | Use for |
| --- | --- |
| `feat` | New user-facing capability |
| `fix` | Correction to existing behavior |
| `docs` | Documentation-only changes |
| `test` | Tests without production behavior changes |
| `refactor` | Code restructuring without intended behavior changes |
| `perf` | Performance improvements |
| `chore` | Maintenance or tooling that does not fit the above |

Examples:

```text
feat(search): add semantic retrieval
fix(extension): reject unsupported video URLs
docs(product): add planning and evaluation framework
```

Examples describe possible message formats, not shipped features. Explain why and any tradeoffs in the commit body when the subject is not enough. Keep existing history intact; the initial project commit predates this convention.

## Releases

Until a release is explicitly created and tagged, leave changes under **Unreleased**. When releasing, decide the version, move the appropriate entries into a dated release section, tag the corresponding commit, and verify deployment separately. A version in a package manifest alone does not mean a public release occurred.
