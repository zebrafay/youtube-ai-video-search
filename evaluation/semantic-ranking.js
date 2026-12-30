import { captionWindows, selectDistinctWindows } from "../extension/search.js";
import { evaluateRankings, validateDataset } from "./metrics.js";

function dot(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || !left.length || left.length !== right.length
    || !left.every(Number.isFinite) || !right.every(Number.isFinite)) {
    throw new Error("Embedding vectors must have matching, nonempty finite dimensions.");
  }
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

export async function evaluateSemantic(dataset, split, embed) {
  const videos = validateDataset(dataset);
  const queries = dataset.queries.filter(query => query.split === split);
  if (!queries.length) throw new Error(`No queries in the ${split} split.`);
  const cache = new Map();
  const rankings = new Map();
  for (const query of queries) {
    if (!cache.has(query.videoId)) {
      const windows = captionWindows(videos.get(query.videoId).cues);
      const vectors = await embed(windows.map(window => window.text));
      if (!Array.isArray(vectors) || vectors.length !== windows.length) {
        throw new Error(`Invalid caption embeddings for video ${query.videoId}.`);
      }
      cache.set(query.videoId, { windows, vectors });
    }
    const { windows, vectors } = cache.get(query.videoId);
    const queryVectors = await embed([query.text]);
    if (!Array.isArray(queryVectors) || queryVectors.length !== 1) {
      throw new Error(`Invalid query embedding for ${query.id}.`);
    }
    const candidates = windows.map((window, index) => ({
      ...window,
      score: dot(queryVectors[0], vectors[index])
    }));
    candidates.sort((a, b) => b.score - a.score || a.start - b.start);
    rankings.set(query.id, selectDistinctWindows(candidates, 5));
  }
  return evaluateRankings(dataset, split, rankings);
}
