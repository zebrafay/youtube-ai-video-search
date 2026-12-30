# Changelog

Notable project changes are recorded here. Entries under **Unreleased** have been committed but are not part of a tagged release. The product roadmap is tracked separately in the [product workspace](docs/product/README.md).

## Unreleased

### Fixed

- Avoid treating identical queries or captions as in-batch negatives during contrastive fine-tuning.
- Reject malformed timestamps and unsearchable queries before Python evaluation.
- Validate video and query splits before loading the training model.

### Added

- Reuse video embeddings across queries in each Python evaluation run.
- Local training metadata recording the dataset fingerprint, base-model revision, and training configuration.
- Multiple invented training pairs so the synthetic smoke run exercises contrastive negatives.
- Full-precision pretrained evaluation in the same runtime as fine-tuned checkpoints.
- A keyword-retrieval evaluation harness and synthetic smoke-test fixture; no real-world benchmark is claimed.
- A local pretrained semantic-model evaluation baseline using the same caption windows; no fine-tuning is claimed.
- A reproducible local fine-tuning smoke test that saves a synthetic checkpoint; it is not a real retrieval benchmark.
- Rights-provenance gating and dataset-aware fine-tuning arguments for future permitted training runs.
- A held-out comparison runner for keyword, pretrained, and local fine-tuned systems.
- A local VTT/SRT importer for rights-labeled evaluation datasets.
- A small Wikimedia Commons exploratory corpus and smoke benchmark report; subtitle rights require review.
- Product brief, milestone roadmap, search requirements, evaluation plan, and product operating process.
- Contribution and commit conventions, plus a pull request template.

## Initial project baseline — 2026-12-30

This records the initial implementation, not a tagged release.

### Added

- Mobile-first website for keyword search over user-supplied VTT or SRT captions.
- Timestamp links to YouTube and an unpacked Chrome extension that passes the active video URL to the website.
- Automated tests for URL validation, caption parsing, search ranking, and timestamp formatting.

The initial implementation does not include automatic caption retrieval, semantic search, or model training.
