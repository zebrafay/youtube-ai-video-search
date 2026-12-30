import { readFile } from "node:fs/promises";
import { pipeline } from "@huggingface/transformers";
import { validateDataset } from "./metrics.js";
import { evaluateSemantic } from "./semantic-ranking.js";

const MODEL = "Xenova/all-MiniLM-L6-v2";
const REVISION = "751bff37182d3f1213fa05d7196b954e230abad9";

async function main() {
  const [path, split] = process.argv.slice(2);
  if (!path || !split || process.argv.length !== 4) {
    throw new Error("Usage: node evaluation/semantic.js <dataset.json> <train|validation|test>");
  }
  const dataset = JSON.parse(await readFile(path, "utf8"));
  validateDataset(dataset);
  if (!["train", "validation", "test"].includes(split)
    || !dataset.queries.some(query => query.split === split)) {
    throw new Error(`No queries in a valid split named ${split}.`);
  }
  const extractor = await pipeline("feature-extraction", MODEL, { revision: REVISION, dtype: "q8" });
  const embed = async texts => (await extractor(texts, { pooling: "mean", normalize: true })).tolist();
  const result = await evaluateSemantic(dataset, split, embed);
  console.log(JSON.stringify({ system: "pretrained-semantic", model: MODEL, revision: REVISION, dtype: "q8", ...result }, null, 2));
}

main().catch(error => {
  console.error(`Evaluation failed: ${error.message}`);
  process.exitCode = 1;
});
