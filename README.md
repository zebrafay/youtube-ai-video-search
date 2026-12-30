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
