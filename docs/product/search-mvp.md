# Product requirements: one-video moment search

- **Status:** Draft
- **Owner:** Solo builder
- **Audience:** Learners reviewing educational videos
- **Scope:** Current keyword-search experience and evidence-driven usability improvements, not semantic search.

## Problem and desired outcome

A learner with a permitted timed transcript needs to locate and revisit a relevant explanation. The release should make the path from video link and captions to timestamped results understandable on mobile and desktop.

**Primary task:** Provide a YouTube link and timed caption file, search for a phrase, review results, and open a useful timestamp.

## Current implementation

- Accepts supported YouTube URLs and pasted or uploaded VTT/SRT captions.
- Searches timed caption windows using keyword overlap, including partial matches, and opens result timestamps on YouTube.
- Processes captions and searches in the browser; it has no application backend.
- Desktop Chrome extension passes the current YouTube video URL to a configured site. Captions are still supplied separately.

There is no automatic caption retrieval, user account, AI model, or feedback collection. A learner's ability to obtain a permitted caption file is an unresolved product risk.

## Requirements and acceptance criteria

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| R1 | Identify the video. | Supported YouTube URLs are accepted; malformed or unsupported URLs show an actionable error. An extension-provided URL prepopulates the field. |
| R2 | Provide timed captions. | Users can paste or upload VTT/SRT; empty or unparseable timed content produces an actionable error. Uploaded files larger than 5 MB are rejected. |
| R3 | Find matching passages. | A query containing words or numbers returns relevant keyword-matching windows ranked by the proportion of query terms matched. No match shows an understandable empty state. Partial matches are possible and described in documentation. |
| R4 | Reach the moment. | Each result displays caption text and a timestamp link to the selected video at the corresponding start time. |
| R5 | Be transparent. | The UI identifies this as keyword search, explains the caption requirement, and does not claim semantic understanding or model training. |
| R6 | Support phones. | On a narrow mobile viewport, all core controls and results are visible and usable without horizontal page scrolling; keyboard access and readable labels are available. |
| R7 | Preserve privacy. | Caption text and queries remain in the browser; only the video URL is passed through the extension to the configured site. Any new transmission requires an explicit product and privacy review. |
| R8 | Handle failure. | Unsupported input or a file-read failure is visible; the app does not show success when it cannot process the request. |

## Out of scope

Semantic embeddings, fine-tuning, cross-video search, AI answers, login, automated caption downloading, usage analytics, and monetization. Each requires a separate proposal and review.

## Release checklist

- [ ] Confirm deployed site loads and the extension points to the intended HTTPS address.
- [ ] Run automated tests and manually exercise the core workflow with a permitted VTT and SRT.
- [ ] Check a narrow mobile viewport, keyboard navigation, invalid URL, malformed captions, no results, and correct timestamp link.
- [ ] Observe a small number of learners completing the task and document setup failures and feedback.
- [ ] Record known limitations, privacy changes, and decision to release or defer.

## Open decisions

- Which permitted caption-acquisition workflow is usable enough for learners?
- What should count as a useful result in a user task?
- What performance and quality thresholds are appropriate after the first baseline and usability sessions?
