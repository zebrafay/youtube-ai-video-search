# Retrieval evaluation

This directory evaluates the existing keyword search on one video at a time. The included dataset is entirely invented and is for pipeline smoke tests only; its scores say nothing about real-world quality.

Run with Node.js:

```sh
node evaluation/keyword.js evaluation/fixtures/synthetic.json validation
```

Replace the fixture with rights-cleared, labeled data to measure actual performance. Review the [product evaluation plan](../docs/product/search-evaluation.md) before creating a real test set. Do not commit private or restricted video captions.

## Dataset format

The JSON fixture documents the schema: each video has a unique ID, one split (`train`, `validation`, or `test`), and sorted timed cues; each query has a unique ID, references a video in the same split, and supplies zero or more relevant time ranges. An empty `relevantRanges` array indicates a no-answer query. The same video ID cannot occur in multiple splits; reviewers must also check for duplicate videos under different IDs.

Keyword results use the application's actual search implementation. A result is relevant when its time window overlaps any labeled range for a **positive duration**; merely touching at a boundary does not count. The window ends at the last cue included in the result. The output reports answerable-query Recall@5 and MRR@5, separately from the no-answer result rate. Null means that group has no queries, not a score of zero.

These metrics alone do not measure user satisfaction or establish statistical significance. Freeze real test data and decision thresholds before final comparison. Use validation data while tuning, and report dataset provenance, counts, and limitations.
