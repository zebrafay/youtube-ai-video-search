import { formatTime, parseCaptions, searchCaptions, youtubeVideoId } from "../extension/search.js";

const form = document.querySelector("#search-form");
const video = document.querySelector("#video-url");
const captions = document.querySelector("#captions");
const file = document.querySelector("#caption-file");
const query = document.querySelector("#query");
const message = document.querySelector("#message");
const section = document.querySelector("#results-section");
const results = document.querySelector("#results");
const count = document.querySelector("#result-count");

const incoming = new URL(location.href).searchParams.get("video");
if (incoming && youtubeVideoId(incoming)) video.value = incoming;

file.addEventListener("change", async () => {
  const selected = file.files[0];
  if (!selected) return;
  if (selected.size > 5 * 1024 * 1024) {
    message.textContent = "Caption files must be 5 MB or smaller.";
    file.value = "";
    return;
  }
  try {
    captions.value = await selected.text();
    document.querySelector("#file-name").textContent = selected.name;
    message.textContent = "";
  } catch {
    message.textContent = "Could not read the caption file. Please try again.";
  }
});

form.addEventListener("submit", event => {
  event.preventDefault();
  message.textContent = "";
  section.hidden = true;
  results.replaceChildren();
  const id = youtubeVideoId(video.value);
  if (!id) {
    message.textContent = "Enter a valid YouTube video URL.";
    return;
  }
  const cues = parseCaptions(captions.value);
  if (!cues.length) {
    message.textContent = "No timed captions found. Upload or paste a valid VTT or SRT file.";
    return;
  }
  if (!/[\p{L}\p{N}]/u.test(query.value)) {
    message.textContent = "Enter at least one word or number to search.";
    return;
  }
  const matches = searchCaptions(cues, query.value);
  section.hidden = false;
  count.textContent = `${matches.length} ${matches.length === 1 ? "match" : "matches"}`;
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.textContent = "No matching words found. Try a different search.";
    results.append(empty);
    return;
  }
  for (const match of matches) {
    const article = document.createElement("article");
    article.className = "result";
    const link = document.createElement("a");
    link.href = `https://www.youtube.com/watch?v=${id}&t=${Math.floor(match.start)}s`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${formatTime(match.start)}  ↗`;
    const text = document.createElement("p");
    text.textContent = match.text;
    article.append(link, text);
    results.append(article);
  }
});
