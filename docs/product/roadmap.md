# Outcome-based roadmap

- **Status:** Proposed; priorities and gates can change as evidence arrives.
- **Capacity assumption:** One builder. Milestones are ordered by dependency, not promised dates.

## Prioritization

Prioritize work by (1) user impact, (2) risk reduced, (3) effort for one person, and (4) dependency on permitted data or paid infrastructure. Reassess after each milestone. Do not build an AI feature simply because it sounds impressive.

| Priority | Outcome / milestone | Key work | Gate before moving forward |
| --- | --- | --- | --- |
| Now | **M0: Establish the baseline** | Verify deployment, document the current flow, recruit adult learners, and observe existing alternatives and caption setup. | Working public site verified; at least 5 exploratory learner sessions completed or documented reason for stopping; findings and top risks recorded without personal data. |
| Next | **M1: Make one-video search usable** | Resolve the most serious observed setup or usability problem within the existing permitted-caption workflow. Improve error states and mobile experience where evidence supports it. | Core tasks meet the [MVP acceptance criteria](search-mvp.md); rerun relevant tests and document observed usability findings. |
| Next | **M2: Build an evaluation set** | Secure permitted content; label queries and relevant timestamp ranges; split by video; freeze test labels; evaluate the current keyword baseline. | Dataset provenance and license recorded, split and metrics reproducible, baseline report completed. Use the proposed sample targets in the [evaluation plan](search-evaluation.md), or document why fewer examples were available. |
| Later | **M3: Evaluate semantic search** | Compare a suitable open pretrained embedding model with keyword search, then fine-tune only if data and compute allow. Measure quality, latency, model size, and cost. | Select a candidate only after the [predeclared comparison](search-evaluation.md); review rights, privacy, and performance. A pretrained model may win over fine-tuning. |
| Later | **M4: Test a semantic-search release** | Integrate the selected approach behind a clearly labeled option if it passes the gate; run a small usability test. | Participants can complete core tasks; quality and performance tradeoffs are documented; rollback to keyword search is available. |
| Later | **M5: Add accounts and saved features** | Choose infrastructure and implement Google and email sign-in plus a narrowly scoped saved feature. Preserve unauthenticated local search. | Authorization, account recovery, data retention, provider limits, and cross-user access tests reviewed before release. |
| Later | **M6: Add operational controls** | Define and implement a minimal admin portal and privacy controls based on actual operational needs. | Privileged actions are authorized server-side, admin access is protected and audited, and privacy/storage behavior is documented and tested. |
| Explore | **M7: Expand discovery** | Research cross-video search, cited answers, or visual search based on observed demand. | Separate product brief, rights review, cost estimate, and evaluation plan approved before implementation. |

## Explicitly deferred

- Automatic caption extraction or downloading for videos the user cannot edit.
- Account and admin functionality until its architecture, privacy, and authorization decisions are made; monetization, video downloading, and a Chrome Web Store release remain deferred.
- Multimodal indexing and AI-generated answers until a user need and a testable quality bar exist.

These are deferrals, not promises. Do not start a later milestone if an earlier gate reveals a fundamental usability, rights, or cost blocker.

## Risks to track

| Risk | Impact | Mitigation / trigger |
| --- | --- | --- |
| Users cannot obtain permitted captions. | Core journey fails at setup. | Observe setup early; investigate authorized supply methods before investing in model training. |
| Small or restricted dataset. | Evaluation may be unreliable or non-redistributable. | Record provenance; separate video-level splits; report sample sizes and uncertainty. |
| Semantic model is slow or expensive. | Mobile experience or hosting budget suffers. | Benchmark on target devices and record costs; retain keyword baseline. |
| Automatic or generated captions contain errors. | Good retrieval can still surface misleading text. | Include caption quality in review and disclose the limitation. |
| Public demo receives sensitive data. | User privacy and trust are harmed. | Keep current processing local; review any future telemetry or server-side processing before launch. |

## Roadmap review

At each milestone review, record what shipped, what evidence changed the next priority, unresolved risks, and the next decision in the [decision log](operating-process.md#decision-log).
