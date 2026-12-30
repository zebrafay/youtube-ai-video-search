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

Use branches and pull requests when useful for review; direct commits may be appropriate for a solo project. Never claim a change is tested, deployed, or released without verifying it.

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
