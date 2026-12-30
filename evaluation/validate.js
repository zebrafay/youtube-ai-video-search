import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { validateDataset } from "./metrics.js";

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateRights(rights) {
  if (!rights || rights.status !== "verified"
    || !hasText(rights.source) || !hasText(rights.license)
    || !hasText(rights.permittedUse)) {
    throw new Error("Strict rights validation requires verified source, license, and permittedUse.");
  }
}

export function validateRightsAndSplits(dataset, strictRights = false) {
  validateDataset(dataset);
  const counts = { train: 0, validation: 0, test: 0 };
  for (const video of dataset.videos) counts[video.split]++;
  for (const split of Object.keys(counts)) {
    if (!counts[split]) throw new Error(`Dataset must contain at least one ${split} video.`);
  }
  const queryCounts = { train: 0, validation: 0, test: 0 };
  for (const query of dataset.queries) queryCounts[query.split]++;
  for (const split of Object.keys(queryCounts)) {
    if (!queryCounts[split]) throw new Error(`Dataset must contain at least one ${split} query.`);
  }
  if (strictRights) validateRights(dataset.rights);
  return { videos: counts, queries: queryCounts };
}

async function main() {
  const [path, ...flags] = process.argv.slice(2);
  if (!path || flags.some(flag => flag !== "--strict-rights")) {
    throw new Error("Usage: node evaluation/validate.js <dataset.json> [--strict-rights]");
  }

  const dataset = JSON.parse(await readFile(path, "utf8"));
  const strictRights = flags.includes("--strict-rights");
  const counts = validateRightsAndSplits(dataset, strictRights);

  console.log(JSON.stringify({
    name: dataset.name,
    rightsMetadataValidated: strictRights,
    videos: counts.videos,
    queries: counts.queries
  }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Validation failed: ${error.message}`);
    process.exitCode = 1;
  });
}
