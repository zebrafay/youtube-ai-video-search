# Product operating process

- **Status:** Active working process for one builder acting in multiple roles.
- **Principle:** Treat assumptions as hypotheses, write down decisions, and distinguish planned work from shipped work.

## Product cycle

Repeat this cycle at a sustainable pace rather than committing to fixed calendar dates:

1. **Discover:** Speak with learners or observe a real task; identify a problem and competing alternatives.
2. **Define:** State the problem, target user, desired outcome, scope, risks, and success measure in a brief or requirement update.
3. **Prioritize:** Compare impact, risk reduction, effort, and dependencies. Choose one small milestone.
4. **Build:** Break the milestone into testable changes. Update docs and tests alongside the implementation.
5. **Validate:** Run technical checks, observe the user workflow, and assess privacy, rights, and cost impacts.
6. **Review:** Record what happened, whether the outcome was achieved, and whether to ship, iterate, or stop.

For each cycle, keep a short work item with: problem, hypothesis, owner, acceptance criteria, dependencies, verification, status, and outcome. A GitHub issue can hold this information when one is created; do not label an unstarted issue as shipped.

## Lightweight check-ins

- **Planning:** Choose one outcome and the next smallest verifiable action.
- **Mid-cycle:** Note blockers and new evidence; change scope if needed.
- **Review:** Demo the actual behavior and compare it with acceptance criteria.
- **Retrospective:** Write one thing to continue, one to change, and the next action.

The builder covers product, design, engineering, research, and privacy review; these are perspectives, not separate people or approvals. For consequential legal, privacy, or security questions, seek appropriate independent expertise rather than treating a solo checklist as professional advice.

## Discovery: first five sessions

Recruit five adult learners who use educational videos. This is an exploratory convenience sample, not a representative survey or a statistical validation. Obtain informed consent, explain how notes will be used, and do not record audio or video without explicit consent.

Use the same core prompts without pitching the solution first:

1. Tell me about the last time you revisited part of a learning video. What were you trying to find?
2. Show me how you normally find that part. What worked or was frustrating?
3. What tools or workarounds do you already use?
4. On a permitted example, try providing timed captions and finding a specific moment. Think aloud; I won't coach unless you are blocked.
5. Was the result useful? What would you do next? What would stop you from using this again?

Capture task completion, observable difficulties, and anonymized themes; keep any consented raw notes securely outside the public repo. Avoid uploading private links, caption files, names, or identifying quotes. Five sessions can expose usability issues but cannot establish population-level demand.

## Decision log

Add a row when a meaningful decision is made or revised. Dates below identify planning decisions, not measured outcomes.

| Date | Decision | Rationale | Evidence / status | Revisit when |
| --- | --- | --- | --- | --- |
| 2026-12-30 | Focus first on learners and educational videos. | Creates a specific audience and task for discovery. | User-selected direction; demand not validated. | Interviews suggest a stronger or more urgent audience. |
| 2026-12-30 | Use supplied timed captions for the initial experience. | Official caption download requires appropriate edit permissions. | Current implementation; setup feasibility unvalidated. | A permitted, usable alternative is identified. |
| 2026-12-30 | Establish a keyword baseline before semantic search or fine-tuning. | Enables an honest comparison and a lower-complexity fallback. | Baseline implemented; no retrieval evaluation yet. | A reliable held-out comparison is available. |
| 2026-12-30 | Plan with milestone gates rather than fixed dates. | Solo capacity and data availability are uncertain. | Planning choice; no delivery estimate. | Capacity and task estimates become reliable. |
| 2026-12-30 | Plan Google and email sign-in, a restricted admin portal, and open-model fine-tuning. | Owner wants an end-to-end product and demonstrable model-training experience. | Scope selected; implementation and hosting provider not chosen. | Architecture, privacy, research, or cost evidence changes the plan. |
| 2026-12-30 | Use short-lived branches and pull requests for normal changes. | Make the history and integration process reviewable. | Project convention; not yet enforced by repository rules. | The development workflow changes. |

## First backlog

| Order | Work item | Done when | Status |
| --- | --- | --- | --- |
| 1 | Verify public deployment and complete the core workflow. | Site loads publicly; a permitted transcript produces a correct timestamp link on mobile and desktop. | Not verified |
| 2 | Run initial discovery sessions. | Five adult learner sessions completed or the recruiting constraint documented; anonymized themes and next decisions recorded. | Not started |
| 3 | Resolve the highest-impact setup or usability issue. | Evidence, acceptance criteria, tests, and a follow-up check are recorded. | Not started |
| 4 | Source permitted evaluation material. | Rights and provenance recorded, or the blocker and alternative documented. | Not started |
| 5 | Define splits and baseline evaluation. | Match rule and splits fixed; keyword results measured and limitations reported. | Not started |

Update statuses when evidence exists. If GitHub Pages finishes deploying, record the verification rather than assuming it succeeded.
