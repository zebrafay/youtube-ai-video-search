# Moment Search

A mobile-first website for finding moments in YouTube videos using timed captions, plus a Chrome extension to send the current video to the website.

**Current stage:** a keyword-search baseline. This is not yet a trained or AI-powered search engine. It matches words in caption windows, ranks windows by the fraction of query words matched, and links to YouTube timestamps. It may return partial matches. It does not understand synonyms or meaning.

## Run locally

Requires Python 3 for the development server and Node.js for tests. The website itself has no dependencies or build step.

```sh
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173). Enter a YouTube video URL, upload or paste a timed WebVTT (`.vtt`) or SubRip (`.srt`) caption file, and search. Use captions you own or have permission to use. Files are limited to 5 MB when uploaded.

YouTube's [caption download API](https://developers.google.com/youtube/data/guides/implementation/captions#download_a_caption_track) requires permission to edit the video's captions. Signing in with Google does not grant access to download captions for arbitrary videos. This version does not automatically fetch captions or use Google login.

## Chrome extension

1. Open `chrome://extensions`, enable **Developer mode**, and select **Load unpacked**.
2. Select the `extension` folder.
3. Open a YouTube video, click the extension, enter the website URL (the default is local), and select **Open current video**.
4. Add timed captions and search on the website.

Only the video URL is passed to the configured site. The extension stores the website address locally. Use an HTTPS site address, except for local development.

## Publish the website

The site is static and can be deployed from the repository root to a static host such as GitHub Pages or Cloudflare Pages. Set the extension's website address to the published HTTPS URL, including its path if applicable. Hosting and service limits depend on the provider. Publishing the website does not publish the extension; users can load it unpacked as described above.

## Tests

```sh
npm test
```

See [retrieval evaluation](evaluation/README.md) for running the keyword baseline against a synthetic smoke-test dataset.

## Import local evaluation captions

Import VTT/SRT files you are authorized to use with explicit provenance and manually
labeled queries:

```sh
npm run evaluation:import -- path/to/lesson.vtt path/to/second.srt \
  --source "Named rights-holder" --license "Exact license or written permission" \
  --permitted-use "Evaluation only" --queries path/to/queries.json \
  --split validation --name local-evaluation --output path/to/dataset.json
npm run test:import-captions
```

`--queries` is a local JSON file containing an array in this format:

```json
[
  {
    "id": "lesson-q1",
    "videoId": "lesson",
    "split": "validation",
    "text": "Where is the introduction?",
    "relevantRanges": [{ "start": 0, "end": 5 }]
  },
  {
    "id": "second-q1",
    "videoId": "second",
    "split": "validation",
    "text": "A topic not covered",
    "relevantRanges": []
  }
]
```

Video IDs are file basenames without extensions and must be unique. Every imported
video needs at least one supplied query; query IDs must be unique and splits must
match `--split` (default: `validation`). Label times are seconds; explicitly use
`[]` for a no-answer query. The importer validates the evaluation schema and
reuses the application's caption parser; it does not invent queries or labels.
Invalid/empty caption files are rejected if no valid cues remain.

`--source`, `--license`, `--permitted-use`, and `--queries` are mandatory.
Only local files are read: no remote media or captions are fetched, and no rights
are assumed. Provenance is recorded with `rights.status: "unverified"`; independently
verify permission and scope before training or benchmarking. Do not commit private
or restricted captions. Output goes to stdout unless `--output` is supplied
(existing files are never overwritten). For clean JSON redirection, use
`node evaluation/import-captions.js` directly or `npm run --silent evaluation:import`.
Each import uses one split; a full dataset still needs separately held-out videos
and queries in all three splits, plus verified rights, to pass
`evaluation:validate --strict-rights`.

## Privacy and limitations

Caption text and searches are processed in the browser and are not sent to an application backend. Opening a result takes the user to YouTube, which has its own privacy policies. This app is not affiliated with YouTube.

## Next steps

- Build a licensed, timestamp-labeled evaluation dataset and compare this baseline with an open embedding model.
- Fine-tune and evaluate the model on held-out videos before claiming improved semantic search.
- Explore permitted ways for users to supply captions with less friction.

## Product planning

The [product workspace](docs/product/README.md) contains the product brief, roadmap, first-release requirements, experiment plan, and working process. Its targets and assumptions are proposals, not measured results.

## Project updates and contributions

- [Changelog](CHANGELOG.md): notable changes and the initial project baseline.
- [Contributing guide](CONTRIBUTING.md): development workflow, commit conventions, and review checklist.
