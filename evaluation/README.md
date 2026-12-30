# Retrieval evaluation

This directory evaluates keyword search and a pretrained semantic model on one video at a time. The included dataset is entirely invented and is for pipeline smoke tests only; its scores say nothing about real-world quality.

Run with Node.js:

```sh
node evaluation/keyword.js evaluation/fixtures/synthetic.json validation
```

For the pretrained semantic baseline, install dependencies with `npm install`, then run:

```sh
node evaluation/semantic.js evaluation/fixtures/synthetic.json validation
```

For a local fine-tuning smoke test on the invented fixture:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-training.txt
npm run training:smoke
```

This writes a checkpoint and `training-metadata.json` to `models/synthetic-smoke/`. The metadata records the input dataset fingerprint, model revision, and training configuration; it does not contain caption text. The synthetic training pairs exercise the contrastive loss, but do not demonstrate real-world quality. A future real run requires rights-cleared positive pairs, held-out data, and frozen evaluation labels.

Real datasets must include top-level rights provenance:

```json
{
  "rights": {
    "status": "verified",
    "source": "Named creator or rights-holder",
    "license": "Exact license or written permission",
    "permittedUse": "Training and evaluation scope"
  }
}
```

For real datasets, training and comparison require `status: "verified"` and
nonblank string values for all three provenance fields. This is a metadata
check, not verification of the underlying rights or permission.

The fine-tuning command accepts a rights-cleared dataset and a local output directory:

```sh
npm run training:fit -- --dataset path/to/dataset.json --output models/held-out-run
```

Before training or benchmarking, validate the dataset:

```sh
npm run evaluation:validate -- evaluation/fixtures/synthetic.json
npm run evaluation:validate -- path/to/dataset.json --strict-rights
```

The JSON output's `rightsMetadataValidated` indicates whether the strict
metadata check ran; it does not certify the underlying rights. This field
replaces the misleading `rightsVerified` field.

Compare candidate systems on a frozen split. Use the same Sentence Transformers
runtime and float32 precision for both semantic models:

```sh
npm run evaluation:compare -- path/to/dataset.json validation keyword
npm run evaluation:fine-tuned -- path/to/dataset.json validation sentence-transformers/all-MiniLM-L6-v2 --system pretrained --revision 1110a243fdf4706b3f48f1d95db1a4f5529b4d41
npm run evaluation:fine-tuned -- path/to/dataset.json validation models/held-out-run
```

The training script pins the same base-model revision shown above. The
separate Node pretrained command downloads and caches the quantized
[Xenova ONNX conversion](https://huggingface.co/Xenova/all-MiniLM-L6-v2), whose
revision and q8 precision are fixed in the script. It is useful for deployment
experiments but is not a controlled comparison with the float32 checkpoint.
Inference runs locally. Check model and data licenses before use.

Replace the fixture with rights-cleared, labeled data to measure actual performance. Review the [product evaluation plan](../docs/product/search-evaluation.md) before creating a real test set. Do not commit private or restricted video captions.

## Dataset format

To build a dataset from local VTT/SRT files, use
[`evaluation:import`](../README.md#import-local-evaluation-captions). It requires
source, license, permitted-use provenance and a local JSON file of explicit
queries and labels. It never downloads media or verifies permission; imported
rights remain `unverified` until independently reviewed.

The JSON fixture documents the schema: each video has a unique ID, one split (`train`, `validation`, or `test`), and sorted timed cues; each query has a unique ID, references a video in the same split, and supplies zero or more relevant time ranges. An empty `relevantRanges` array indicates a no-answer query. The same video ID cannot occur in multiple splits; reviewers must also check for duplicate videos under different IDs.

Keyword results use the application's actual search implementation. A result is relevant when its time window overlaps any labeled range for a **positive duration**; merely touching at a boundary does not count. The window ends at the latest end time of its included cues. The output reports answerable-query Recall@5 and MRR@5, separately from the no-answer result rate. Null means that group has no queries, not a score of zero.

Both systems use the same caption windows and near-duplicate suppression. The semantic baseline always returns its highest-scoring windows and has no abstention threshold, so it may return results for no-answer queries. The q8 ONNX conversion may differ from a full-precision model; record this when comparing future fine-tuned checkpoints.

These metrics alone do not measure user satisfaction or establish statistical significance. Freeze real test data and decision thresholds before final comparison. Use validation data while tuning, and report dataset provenance, counts, and limitations.

## Commons exploratory corpus

An exploratory 5-video Wikimedia Commons corpus was removed from the current
tree because its source-video and subtitle rights have not been independently
established. It remains in Git history, where its verified status is incorrect
and three training ranges are wrong. Do not use that historical corpus for
training, evaluation, or redistribution. Strict rights validation checks
recorded metadata, not legal permission, and can accept an incorrect status.
The [historical report](commons-wikimedia-report.md) is not reliable for model
selection.
