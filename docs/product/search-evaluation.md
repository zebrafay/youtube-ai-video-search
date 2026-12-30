# Search evaluation and training plan

- **Status:** Proposed; no dataset, trained model, or measured results exist yet.
- **Decision:** Determine whether semantic retrieval is worth shipping and whether fine-tuning improves over a pretrained model.

## Hypotheses

- **H1:** A pretrained open embedding model retrieves relevant moments more often than the keyword baseline for meaning-based queries.
- **H2:** A fine-tuned version improves retrieval over the same pretrained model on held-out videos.
- **H3:** Any quality gain is large enough to justify added latency, model size, privacy implications, and cost.

The experiments may disprove any or all of these. Do not claim training helped until results support it.

## Dataset plan

1. Select educational videos and timed captions that can be used for the intended training, evaluation, and any publication. Record source, owner, license, permitted uses, retrieval date, and any restrictions. Public availability alone is not permission.
2. Create question-and-relevant-time-range labels from content reviewers are permitted to process. Include questions using different wording from the transcript, exact keyword queries, and cases where no answer is present.
3. Have a reviewer verify each label against its video/captions. Record ambiguous examples and possible alternative relevant ranges; do not force a single answer where several are valid.
4. Split by **video**, not by query or overlapping segment: training, validation, and test videos must be disjoint. Freeze the test set before model selection and do not use test labels for tuning.
5. Store only material the project is authorized to publish. Otherwise keep data private and publish an aggregate report and reproducible schema or scripts where permitted. Do not include participants' personal information.

**Proposed initial target:** 20 permitted videos and 100 answerable labeled queries, with at least one held-out test video and a video-disjoint validation set. This is a feasibility target, not proof of statistical reliability; choose and document exact split counts before labeling, and report actual counts. More diverse videos and queries will be needed for stronger conclusions. Keep no-answer examples in a separately reported evaluation set; do not count them as retrieval positives.

Example record shape (illustrative, not a real label):

```json
{
  "query_id": "q001",
  "video_id": "example-video",
  "query": "How does the technique work?",
  "relevant_ranges_seconds": [{"start": 60, "end": 90}],
  "split": "test",
  "rights_record_id": "rights-001"
}
```

## Systems to compare

1. **Keyword baseline:** The current application search, with its version and settings recorded.
2. **Pretrained baseline:** An openly licensed embedding model, without task-specific fine-tuning.
3. **Fine-tuned candidate:** The same base model trained on the training split only, if sufficient permitted training data and compute are available.

Keep the transcript corpus and test queries identical. Record segmentation, model revision, ranking settings, hardware, and execution environment. If approaches require different segment windows, document this as a confound; use a shared representation where feasible. Tune using validation data only.

For the first one-video evaluation, each query searches only the caption cues from its associated video. Cross-video retrieval is a separate future experiment.

## Metrics

Before evaluation, define each result's time range and a fixed overlap rule for deciding whether it matches a labeled relevant range. Apply the same rule to every system and document how partial or multiple relevant ranges are handled.

- **Recall@5:** Fraction of answerable test queries with at least one relevant result among the first five results.
- **MRR@5:** Average reciprocal rank of the first relevant result within five results; use zero if none is found.
- **No-answer behavior:** Report the fraction of separately labeled no-answer queries for which the system returns any result; separately inspect whether results are misleading. Thresholding or abstention must be specified on validation data before test.
- **Practicality:** Record indexing time, model/download size, device and latency measurement method, and any measured hosting or training costs.
- **Slices:** Report counts and results for exact-word versus paraphrased questions and any other predeclared slice with enough examples. Small groups are descriptive, not strong fairness or performance claims.

The current app displays a result start and text, not an end time. The evaluation harness must derive or record each result's full time range consistently before using the overlap rule.

## Predeclared release decision

Before running the held-out comparison, write down the overlap rule, primary metric, quality margin, latency and cost limits, sample sizes, and fallback decision. Set those thresholds using product needs and validation evidence—not by inspecting the test results.

Choose the simplest system that meets the agreed bar. If fine-tuning does not improve the pretrained model or the sample is too small to support a decision, report that honestly and collect more evidence or keep the baseline. Retain the keyword option for rollback if a semantic version ships.

## Report template

Record in a future report:

1. Dataset provenance, rights, split counts, labeling process, and limitations.
2. Model versions, training configuration, hardware, reproducibility steps, and cost.
3. Baseline and candidate results with sample sizes, the chosen match rule, and failure examples.
4. Latency and resource tradeoffs, privacy implications, and unresolved risks.
5. Decision: ship, iterate, or stop—and what evidence would change it.
