import { readFile, writeFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { parseCaptions } from "../extension/search.js";
import { validateDataset } from "./metrics.js";

const USAGE = `Usage: node evaluation/import-captions.js <file.vtt|file.srt> [...]
  --source <rights-holder> --license <license-or-permission>
  --permitted-use <scope> --queries <local-queries.json>
  [--split <train|validation|test>] [--name <dataset-name>] [--output <dataset.json>]

Video IDs are file basenames without extensions. Queries must be an explicit
array of dataset query objects (id, videoId, split, text, relevantRanges).
Output defaults to stdout. Rights are recorded as unverified, not assumed.`;

function localPath(value) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    throw new Error(`Only local file paths are accepted: ${value}`);
  }
  return value;
}

function parseArgs(args) {
  const options = { files: [], split: "validation", name: "local-captions" };
  const flags = new Map([
    ["--source", "source"], ["--license", "license"],
    ["--permitted-use", "permittedUse"], ["--queries", "queries"],
    ["--split", "split"], ["--name", "name"], ["--output", "output"]
  ]);
  const seen = new Set();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === "--") {
      options.files.push(...args.slice(index + 1));
      break;
    }
    if (!arg.startsWith("--")) {
      options.files.push(arg);
      continue;
    }
    const key = flags.get(arg);
    if (!key || seen.has(arg)) throw new Error(`Unknown or repeated option: ${arg}`);
    const value = args[++index];
    if (!value?.trim() || value.startsWith("--")) throw new Error(`Missing value for ${arg}`);
    options[key] = value.trim();
    seen.add(arg);
  }
  for (const flag of ["--source", "--license", "--permitted-use", "--queries"]) {
    if (!seen.has(flag)) throw new Error(`Required option: ${flag}`);
  }
  if (!options.files.length) throw new Error("Supply at least one local VTT/SRT file.");
  if (!["train", "validation", "test"].includes(options.split)) throw new Error("Invalid --split.");
  return options;
}

export async function importCaptions(args) {
  const options = parseArgs(args);
  const videos = [];
  const ids = new Set();
  for (const file of options.files) {
    localPath(file);
    const extension = extname(file);
    if (![".vtt", ".srt"].includes(extension.toLowerCase())) {
      throw new Error(`Expected a VTT/SRT file: ${file}`);
    }
    const id = basename(file, extension);
    if (!id.trim() || ids.has(id)) throw new Error(`Duplicate or empty video ID: ${id}`);
    ids.add(id);
    const cues = parseCaptions(await readFile(file, "utf8"));
    if (!cues.length) throw new Error(`No valid timed captions in ${file}`);
    videos.push({ id, split: options.split, cues });
  }
  const queries = JSON.parse(await readFile(localPath(options.queries), "utf8"));
  const dataset = {
    name: options.name,
    rights: {
      status: "unverified",
      source: options.source,
      license: options.license,
      permittedUse: options.permittedUse
    },
    videos,
    queries
  };
  validateDataset(dataset);
  const labeledVideos = new Set(queries.map(query => query.videoId));
  for (const video of videos) {
    if (!labeledVideos.has(video.id)) throw new Error(`Supply at least one query/label for video ${video.id}.`);
  }
  const json = `${JSON.stringify(dataset, null, 2)}\n`;
  if (options.output) await writeFile(localPath(options.output), json, { flag: "wx" });
  return { dataset, json, output: options.output };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log(USAGE);
  } else {
    importCaptions(args).then(({ json, output }) => {
      if (!output) process.stdout.write(json);
    }).catch(error => {
      console.error(`Caption import failed: ${error.message}\n${USAGE}`);
      process.exitCode = 1;
    });
  }
}
