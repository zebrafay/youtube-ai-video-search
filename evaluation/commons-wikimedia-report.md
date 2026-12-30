# Wikimedia Commons moment-search smoke report

## Scope

This is a 5-video exploratory corpus, not a statistically reliable benchmark.
Rights verification is being reviewed separately for the subtitles and source videos.
The corpus was removed from the current tree. Its version in Git history
incorrectly records its rights as verified and contains three incorrect training
ranges. Do not use it for training, evaluation, or redistribution while its
rights and labels remain unresolved.
It used:

- 3 public-domain or US-government training videos.
- 1 CC BY-SA 3.0 validation video.
- 1 CC BY 3.0 test video.
- 10 manually labeled queries, with 6 training, 2 validation, and 2 test queries.

The historical corpus and rights records remain in Git history.

## Systems

The comparison used the repository's shared 3-cue caption windows and 10-second near-duplicate suppression.

| System | Validation Recall@5 | Validation MRR@5 | Test Recall@5 | Test MRR@5 |
|---|---:|---:|---:|---:|
| Keyword | 1.00 | 1.00 | 1.00 | 1.00 |
| Pretrained all-MiniLM-L6-v2 | 0.50 | 0.50 | 1.00 | 0.75 |
| Fine-tuned all-MiniLM-L6-v2 | 0.50 | 0.50 | 1.00 | 0.75 |

The fine-tuned model used 21 positive query/caption pairs for one epoch. Training loss: 0.6878.
**These results are historical and unreliable:** three training timestamp ranges
were found to be incorrect after the run. The checkpoint was trained on those
incorrect ranges, and the reported test labels have already been inspected.
Do not use these numbers to select or release a model.

## Interpretation

- Validation is too small to choose a model confidently.
- The test set contains only 2 answerable queries.
- Keyword search achieved the strongest observed MRR@5.
- The fine-tuned and pretrained models tied at the held-out test point.
- These results do not establish that fine-tuning improves semantic retrieval.
- The original training loader could place multiple positives for the same query
  in one contrastive batch, incorrectly treating them as negatives. The current
  training code uses duplicate-free batches. The pretrained
  evaluator also uses a quantized ONNX model, while the fine-tuned evaluator
  uses a full-precision PyTorch model; this confounds the comparison.

## Rights

Per-video source and license records are stored in the dataset. These records
do not establish the rights to each subtitle. Attribution, subtitle licenses,
and share-alike obligations require review. The corpus contains timed text
derived from Wikimedia Commons media and does not include the underlying media files.

The English TimedText pages list CC BY-SA 4.0 for unstructured text. Their
histories identify contributors but do not always establish the original
subtitle author or whether imported text has additional restrictions:

| Video | TimedText page | Contributor evidence |
|---|---|---|
| How a Watch Works | [Subtitles](https://commons.wikimedia.org/wiki/TimedText:HowaWatchWork1949.ogv.en.srt) | [History](https://commons.wikimedia.org/w/index.php?title=TimedText:HowaWatchWork1949.ogv.en.srt&action=history): Morn |
| Operation Cue | [Subtitles](https://commons.wikimedia.org/wiki/TimedText:Operation_Cue_(1955).ogv.en.srt) | [History](https://commons.wikimedia.org/w/index.php?title=TimedText:Operation_Cue_(1955).ogv.en.srt&action=history): Morn and Rei Da Tecnologia |
| DARPA: The Formative Years | [Subtitles](https://commons.wikimedia.org/wiki/TimedText:01_The_Formative_Years_1958_-_1975_(DARPA_history).ogv.en.srt) | [History](https://commons.wikimedia.org/w/index.php?title=TimedText:01_The_Formative_Years_1958_-_1975_(DARPA_history).ogv.en.srt&action=history): Smallman12q uploaded the subtitles; original source unknown |
| Mechanical computer | [Subtitles](https://commons.wikimedia.org/wiki/TimedText:1_of_4_-_Intro_%26_History_-_Introducing_a_100-year-old_mechanical_computer.webm.en.srt) | [History](https://commons.wikimedia.org/w/index.php?title=TimedText:1_of_4_-_Intro_%26_History_-_Introducing_a_100-year-old_mechanical_computer.webm.en.srt&action=history): Hammack |
| Tears of Steel | [Subtitles](https://commons.wikimedia.org/wiki/TimedText:Tears_of_Steel_1080p.webm.en.srt) | [History](https://commons.wikimedia.org/w/index.php?title=TimedText:Tears_of_Steel_1080p.webm.en.srt&action=history): Morn; original source unknown |

Review [Wikimedia's content licensing terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content)
and the original subtitle sources before marking these records verified.
[DARPA's usage policy](https://www.darpa.mil/policies/usage-policy) also warns
that third-party material may have separate rights. The implications for
distributing a trained model require separate assessment.

## Candidate sources for further review

The following YouTube videos are attributed to USDA channels, and their Commons
media pages label them as public-domain USDA employee works. These are leads,
not rights-cleared dataset entries: production credits, embedded third-party
material, and any separate caption rights have not been independently checked.
Do not reuse the Commons subtitles on the strength of the media labels alone.

| Candidate | YouTube | Commons media record |
|---|---|---|
| Stinkbug Research At USDA | [Video](https://www.youtube.com/watch?v=0YJqWEwuQ3A) | [Media](https://commons.wikimedia.org/wiki/File:Stinkbug_Research_At_USDA_2013.webm) |
| Frozen Non-Intact Product Drill-Sampling | [Video](https://www.youtube.com/watch?v=ihR1ZS8STZg) | [Media](https://commons.wikimedia.org/wiki/File:Frozen_Non-Intact_Product_Drill-Sampling.webm) |
| Food Safety During Power Outages | [Video](https://www.youtube.com/watch?v=2vGAZ64T0uE) | [Media](https://commons.wikimedia.org/wiki/File:Food_Safety_During_Power_Outages.webm) |

NASA's [Scientific Visualization Studio FAQ](https://science.nasa.gov/svs/svs-faq/)
states that its content is public domain unless otherwise noted, while warning
that some music is separately licensed. Its
["Connect the Drops" page](https://science.nasa.gov/svs/connect-the-drops-with-nasa-data/)
links a YouTube video and transcript but credits contractor personnel as producer
and writer. The FAQ does not specifically identify the rights holder of that
transcript or its timed captions. Confirm those rights and any third-party
exceptions before using the captions as data.
