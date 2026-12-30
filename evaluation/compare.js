import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { pipeline } from "@huggingface/transformers";
import { searchCaptions, captionWindows, selectDistinctWindows } from "../extension/search.js";
import { evaluateRankings, validateDataset } from "./metrics.js";

const PRETRAINED_MODEL = "Xenova/all-MiniLM-L6-v2";
const PRETRAINED_REVISION = "751bff37182d3f1213fa05d7196b954e230abad9";

function dot(left, right) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

export async function rankKeyword(dataset, split) {
  const videos = validateDataset(dataset);
  const rankings = new Map();
  for (const query of dataset.queries.filter(item => item.split === split)) {
    rankings.set(query.id, searchCaptions(videos.get(query.videoId).cues, query.text, 5));
  }
  return rankings;
}

export async function rankSemantic(dataset, split, embed) {
  const videos = validateDataset(dataset);
  const rankings = new Map();
  for (const query of dataset.queries.filter(item => item.split === split)) {
    const windows = captionWindows(videos.get(query.videoId).cues);
    const vectors = await embed(windows.map(window => window.text));
    const queryVector = (await embed([query.text]))[0];
    const candidates = windows.map((window, index) => ({
      ...window,
      score: dot(queryVector, vectors[index])
    }));
    candidates.sort((a, b) => b.score - a.score || a.start - b.start);
    rankings.set(query.id, selectDistinctWindows(candidates, 5));
  }
  return rankings;
}

export function isSyntheticFixture(path, dataset) {
  const fixture = new URL("./fixtures/synthetic.json", import.meta.url);
  return pathToFileURL(path).href === fixture.href
    && dataset.name === "synthetic-smoke-only";
}

async function main() {
  const [path, split, system, modelPath] = process.argv.slice(2);
  if (!path || !split || !["train", "validation", "test"].includes(split)
    || !["keyword", "pretrained"].includes(system)) {
    throw new Error("Usage: node evaluation/compare.js <dataset.json> <train|validation|test> <keyword|pretrained>");
  }

  const dataset = JSON.parse(await readFile(path, "utf8"));
  if (!isSyntheticFixture(path, dataset)) {
    const rights = dataset.rights;
    if (!rights || rights.status !== "verified"
      || !rights.source || !rights.license || !rights.permittedUse) {
      throw new Error("Real dataset comparison requires verified rights provenance.");
    }
  }
  const started = process.hrtime.bigint();
  let rankings;
  let metadata;

  if (system === "keyword") {
    rankings = await rankKeyword(dataset, split);
    metadata = { system };
  } else {
    const model = system === "pretrained" ? PRETRAINED_MODEL : modelPath;
    const options = system === "pretrained"
      ? { revision: PRETRAINED_REVISION, dtype: "q8" }
      : { dtype: "q8" };
    const extractor = await pipeline("feature-extraction", model, options);
    const embed = async texts => (await extractor(texts, { pooling: "mean", normalize: true })).tolist();
    rankings = await rankSemantic(dataset, split, embed);
    metadata = system === "pretrained"
      ? { system, model, revision: PRETRAINED_REVISION, dtype: "q8" }
      : { system, model, dtype: "q8" };
  }

  const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
  console.log(JSON.stringify({
    ...metadata,
    elapsedMs: Math.round(elapsedMs),
    ...evaluateRankings(dataset, split, rankings)
  }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Comparison failed: ${error.message}`);
    process.exitCode = 1;
  });
}
