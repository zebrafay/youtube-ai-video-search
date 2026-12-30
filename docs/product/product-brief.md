# Product brief: Moment Search

- **Status:** Draft
- **Primary audience:** Students and self-directed learners
- **Owner:** Solo builder
- **Last reviewed:** 2026-12-30

## Opportunity

Learners often need to revisit one explanation in a long educational video. Scrubbing through a timeline or searching for the video's title may not surface the exact moment. We believe a search experience that returns relevant timestamped passages could make review easier.

This is a hypothesis, not a validated user problem. We do not yet know how often learners encounter it, whether existing tools solve it well enough, or whether they will supply caption files.

## Target user and job

**Initial user:** A learner reviewing a long educational video for a course, technical concept, or personal project.

**Job to be done:** When I need to revisit an explanation in a video, help me find the relevant moment quickly so I can resume learning without scrubbing through the entire recording.

**Initial use case:** Given a YouTube video and a permitted timed transcript, find a passage and open the video at its timestamp. Start with one video at a time.

## Value proposition

Ask for a concept, see matching passages, and jump to a useful moment. The proposed differentiator is eventual meaning-based retrieval, evaluated against simpler alternatives—not merely an AI label.

## Experience principles

1. **Get to the moment:** Put the timestamp and supporting passage before explanation or decoration.
2. **Be honest:** Distinguish keyword matching from semantic search; never present unsupported confidence claims.
3. **Respect content and privacy:** Use permitted captions, collect minimal data, and explain where processing occurs.
4. **Work on a phone:** Keep the core flow usable on a small screen; the Chrome extension is an additional desktop entry point.

## Alternatives

Learners may use YouTube's existing transcript search where available, video chapters, browser search, notes, or manually scrub. Interviews should establish which alternatives participants actually use and whether Moment Search improves on them; do not assume competitors lack these capabilities.

## Success measures

These are proposed measures; there is no instrumentation or baseline yet.

| Measure | Definition | Use |
| --- | --- | --- |
| Task success | In an observed session, participant opens a timestamp they judge useful for their stated information need. | Test whether the core experience helps. |
| Time to useful moment | Time from starting a search task to opening a participant-confirmed useful timestamp. Record unsuccessful tasks separately. | Compare with the participant's usual approach on comparable tasks. |
| Caption setup completion | Participants who successfully provide usable captions divided by participants who attempt setup. | Identify adoption friction. |
| Retrieval quality | Recall@5 and MRR@5 on a held-out, human-labeled dataset; definitions are in the [evaluation plan](search-evaluation.md). | Compare search approaches before release. |

Any numeric targets must be chosen before a study or release and marked as provisional until backed by evidence. Do not equate clicking a result with finding a useful moment.

## Non-goals for the first release

- Searching every YouTube video without a supplied, permitted transcript.
- Google login, personal accounts, recommendations, summaries, or automatic answers.
- A production-scale video index or a published browser extension.
- Training a model from scratch.

## Assumptions and questions

| Assumption | Risk if wrong | How to investigate |
| --- | --- | --- |
| Learners frequently revisit specific explanations. | The problem may be too infrequent. | Interview learners about recent real experiences. |
| Learners can provide permitted captions. | Setup may prevent use even if search is useful. | Observe caption setup without coaching. |
| Meaning-based search improves results over keyword search. | Training may add complexity without benefit. | Run the held-out comparison in the evaluation plan. |
| A mobile-first workflow is useful. | Mobile setup could be too cumbersome. | Observe both mobile and desktop where available. |

## Constraints

- The [YouTube captions API](https://developers.google.com/youtube/data/guides/implementation/captions#download_a_caption_track) requires permission to edit a video's captions for download; Google login alone does not unlock captions for arbitrary videos.
- Caption rights, dataset licenses, YouTube policies, and model licenses must be checked before collection, processing, redistribution, or commercial use.
- Minimize recurring hosting and inference costs; measure any paid resources before scaling.
- The current site uses browser-local processing and no application backend. New data flows require a privacy review.
