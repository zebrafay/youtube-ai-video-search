# Wikimedia Commons moment-search smoke report

## Scope

This is a 5-video rights-cleared feasibility corpus, not a statistically reliable benchmark. It uses:

- 3 public-domain or US-government training videos.
- 1 CC BY-SA 3.0 validation video.
- 1 CC BY 3.0 test video.
- 10 manually labeled queries, with 6 training, 2 validation, and 2 test queries.

The corpus and rights records are in [commons-wikimedia.json](fixtures/commons-wikimedia.json).

## Systems

The comparison used the repository's shared 3-cue caption windows and 10-second near-duplicate suppression.

| System | Validation Recall@5 | Validation MRR@5 | Test Recall@5 | Test MRR@5 |
|---|---:|---:|---:|---:|
| Keyword | 1.00 | 1.00 | 1.00 | 1.00 |
| Pretrained all-MiniLM-L6-v2 | 0.50 | 0.50 | 1.00 | 0.75 |
| Fine-tuned all-MiniLM-L6-v2 | 0.50 | 0.50 | 1.00 | 0.75 |

The fine-tuned model used 21 positive query/caption pairs for one epoch. Training loss: 0.6878.

## Interpretation

- Validation is too small to choose a model confidently.
- The test set contains only 2 answerable queries.
- Keyword search achieved the strongest observed MRR@5.
- The fine-tuned and pretrained models tied at the held-out test point.
- These results do not establish that fine-tuning improves semantic retrieval.

## Rights

Per-video source and license records are stored in the dataset. Attribution and share-alike obligations must be reviewed before redistribution or any derivative product. The corpus contains timed text derived from Wikimedia Commons media and does not include the underlying media files.
