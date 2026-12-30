const SPLITS = new Set(["train", "validation", "test"]);

function isRange(value) {
  return value && Number.isFinite(value.start) && Number.isFinite(value.end)
    && value.start >= 0 && value.end > value.start;
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateDataset(dataset) {
  if (!dataset || !hasText(dataset.name) || !Array.isArray(dataset.videos) || !Array.isArray(dataset.queries)) {
    throw new Error("Dataset must have a name, videos array, and queries array.");
  }
  const videos = new Map();
  for (const video of dataset.videos) {
    if (!video || !hasText(video.id) || videos.has(video.id) || !SPLITS.has(video.split)
      || !Array.isArray(video.cues) || !video.cues.length) {
      throw new Error("Each video must have a unique ID, valid split, and nonempty cues.");
    }
    let previousStart = -1;
    for (const cue of video.cues) {
      if (!isRange(cue) || !hasText(cue.text) || cue.start < previousStart) {
        throw new Error(`Video ${video.id} has an invalid or unsorted cue.`);
      }
      previousStart = cue.start;
    }
    videos.set(video.id, video);
  }
  const queryIds = new Set();
  for (const query of dataset.queries) {
    if (!query || !hasText(query.id) || queryIds.has(query.id) || !hasText(query.text)
      || !/[\p{L}\p{N}]/u.test(query.text) || !Array.isArray(query.relevantRanges)
      || !query.relevantRanges.every(isRange)) {
      throw new Error("Each query must have a unique ID, searchable text, and valid relevant ranges.");
    }
    const video = videos.get(query.videoId);
    if (!video || !SPLITS.has(query.split) || video.split !== query.split) {
      throw new Error(`Query ${query.id} must reference a video in the same split.`);
    }
    queryIds.add(query.id);
  }
  return videos;
}

export function evaluateRankings(dataset, split, rankings, limit = 5) {
  validateDataset(dataset);
  if (!SPLITS.has(split)) throw new Error(`Unknown split: ${split}`);
  if (!(rankings instanceof Map) || !Number.isInteger(limit) || limit < 1) {
    throw new Error("Rankings must be a Map and limit must be a positive integer.");
  }
  const queries = dataset.queries.filter(query => query.split === split);
  if (!queries.length) throw new Error(`No queries in the ${split} split.`);
  let answerable = 0;
  let hits = 0;
  let reciprocalRank = 0;
  let noAnswer = 0;
  let noAnswerWithResults = 0;
  for (const query of queries) {
    const results = rankings.get(query.id);
    if (!Array.isArray(results) || !results.every(isRange)) {
      throw new Error(`Query ${query.id} is missing valid ranked time ranges.`);
    }
    const top = results.slice(0, limit);
    if (!query.relevantRanges.length) {
      noAnswer++;
      if (top.length) noAnswerWithResults++;
      continue;
    }
    answerable++;
    const rank = top.findIndex(result => query.relevantRanges.some(range =>
      result.start < range.end && range.start < result.end));
    if (rank !== -1) {
      hits++;
      reciprocalRank += 1 / (rank + 1);
    }
  }
  return {
    dataset: dataset.name,
    split,
    limit,
    matchRule: "positive-duration overlap with any labeled range",
    answerableQueries: answerable,
    recallAtK: answerable ? hits / answerable : null,
    mrrAtK: answerable ? reciprocalRank / answerable : null,
    noAnswerQueries: noAnswer,
    noAnswerWithResults,
    noAnswerResultRate: noAnswer ? noAnswerWithResults / noAnswer : null
  };
}
