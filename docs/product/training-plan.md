# Open-model training proposal

- **Status:** Planned; no model has been fine-tuned and no benchmark has been run.
- **Goal:** Train a useful open embedding model on permitted video-search examples and honestly report whether it improves retrieval.
- **Compute constraint:** Use local hardware or free interactive resources; do not assume a GPU will be available.

## Candidate and rationale

Start by evaluating [sentence-transformers/all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), a small English sentence-embedding model intended for semantic search. Its model metadata lists Apache-2.0; verify the exact revision and all applicable model, data, and dependency terms before use or redistribution. It outputs 384-dimensional vectors and truncates long inputs, so caption chunking must respect its token limit. It is a candidate, not an already selected or trained solution.

Use the [Sentence Transformers library](https://github.com/huggingface/sentence-transformers) to establish a pretrained baseline and, if sufficient rights-cleared examples exist, fine-tune the same model on question-to-caption pairs. Training here means task-specific fine-tuning of existing open weights, not pretraining a model from scratch.

## Experiment sequence

1. **Acquire rights-cleared data:** Complete the provenance work tracked in [issue 3](https://github.com/zebrafay/youtube-ai-video-search/issues/3). No user content is silently reused for training.
2. **Create labels and splits:** Follow the [evaluation plan](search-evaluation.md), including train/validation/test splits by video and a frozen test set. Preserve a rights ledger and do not publish restricted captions.
3. **Run baselines:** Measure the existing keyword search and the pretrained embedding model on identical validation queries and candidate material. Capture runtime, model revision, data version, settings, and metrics. Keep test labels unseen while selecting the approach.
4. **Train:** Using only the training split, fine-tune on question/positive-caption pairs with an appropriate contrastive objective. Select settings and checkpoints using validation data, avoiding false negatives and leakage from duplicate or overlapping videos. Record seed and training settings.
5. **Evaluate once the approach is fixed:** Compare the selected checkpoint with both baselines on the frozen test set using the predeclared match rule, Recall@5, and MRR@5. Include no-answer analysis and failure examples.
6. **Decide:** Publish aggregate results, reproducibility instructions, limitations, and rights information. Ship a candidate only if it meets the predeclared quality, privacy, and performance gates; otherwise retain keyword search or the pretrained baseline.

The initial dataset target in the evaluation plan is exploratory and may be too small to support meaningful fine-tuning. If it is insufficient, gather more permitted examples or report the limitation; do not inflate results or claim a model was trained successfully.

## Free-resource strategy

- Begin with small local CPU experiments and check available memory and runtime before committing to a full run. A compatible local accelerator may help if available.
- [Google Colab's free tier](https://research.google.com/colaboratory/faq.html) can provide interactive GPU access, but availability, runtime duration, and usage limits are not guaranteed. Do not use it as an always-on production server.
- Keep checkpoints and configurations only where allowed by licenses and privacy requirements. Cloud uploads require permission for both the content and the service's processing; do not upload private transcripts or credentials without authorization.
- Record actual compute time and any costs. Ask before enabling paid compute or services. Free inference at scale is not guaranteed; defer serving decisions until measured.

## Deliverables

- A rights ledger and documented dataset schema/splits.
- Reproducible baseline, fine-tuning, and evaluation instructions with pinned model revision and dependencies.
- A model card describing intended uses, limitations, provenance, and training details.
- An evaluation report with sample counts, metrics, errors, resource use, and a ship/iterate/stop decision.

These are planned deliverables, not existing artifacts.
