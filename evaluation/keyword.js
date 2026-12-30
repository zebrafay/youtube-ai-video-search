import { readFile } from "node:fs/promises";
import { searchCaptions } from "../extension/search.js";
import { evaluateRankings, validateDataset } from "./metrics.js";

async function main() {
  const [path, split] = process.argv.slice(2);
  if (!path || !split || process.argv.length !== 4) {
    throw new Error("Usage: node evaluation/keyword.js <dataset.json> <train|validation|test>");
  }
  const dataset = JSON.parse(await readFile(path, "utf8"));
  const videos = validateDataset(dataset);
  const rankings = new Map();
  for (const query of dataset.queries.filter(item => item.split === split)) {
    rankings.set(query.id, searchCaptions(videos.get(query.videoId).cues, query.text, 5));
  }
  console.log(JSON.stringify({ system: "keyword", ...evaluateRankings(dataset, split, rankings) }, null, 2));
}

main().catch(error => {
  console.error(`Evaluation failed: ${error.message}`);
  process.exitCode = 1;
});
