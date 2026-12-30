import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { validateRightsAndSplits } from "../evaluation/validate.js";

function validDataset() {
  return {
    name: "rights-cleared",
    rights: {
      status: "verified",
      source: "Creator example",
      license: "CC BY 4.0",
      permittedUse: "Training and evaluation"
    },
    videos: [
      { id: "train", split: "train", cues: [{ start: 0, end: 4, text: "Training" }] },
      { id: "validation", split: "validation", cues: [{ start: 0, end: 4, text: "Validation" }] },
      { id: "test", split: "test", cues: [{ start: 0, end: 4, text: "Test" }] }
    ],
    queries: [
      { id: "train-q", videoId: "train", split: "train", text: "train", relevantRanges: [{ start: 0, end: 4 }] },
      { id: "validation-q", videoId: "validation", split: "validation", text: "validation", relevantRanges: [] },
      { id: "test-q", videoId: "test", split: "test", text: "test", relevantRanges: [] }
    ]
  };
}

test("requires verified rights and one video in every split", () => {
  const dataset = validDataset();
  assert.deepEqual(validateRightsAndSplits(dataset, true), {
    videos: { train: 1, validation: 1, test: 1 },
    queries: { train: 1, validation: 1, test: 1 }
  });

  const missingRights = { ...dataset, rights: undefined };
  assert.throws(() => validateRightsAndSplits(missingRights, true), /Strict rights validation/);

  for (const field of ["source", "license", "permittedUse"]) {
    for (const value of [" ", 42, {}]) {
      const rights = { ...dataset.rights, [field]: value };
      assert.throws(() => validateRightsAndSplits({ ...dataset, rights }, true), /Strict rights validation/);
    }
  }

  const missingTest = { ...dataset, videos: dataset.videos.filter(video => video.split !== "test"),
    queries: dataset.queries.filter(query => query.split !== "test") };
  assert.throws(() => validateRightsAndSplits(missingTest, true), /test video/);

  const missingTestQuery = { ...dataset, queries: dataset.queries.filter(query => query.split !== "test") };
  assert.throws(() => validateRightsAndSplits(missingTestQuery, true), /test query/);
});

test("comparison rejects malformed rights metadata before ranking", t => {
  const dir = mkdtempSync(join(tmpdir(), "evaluation-rights-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "dataset.json");
  const dataset = validDataset();
  dataset.rights.source = " ";
  writeFileSync(path, JSON.stringify(dataset));
  const result = spawnSync(process.execPath, ["evaluation/compare.js", path, "test", "keyword"], {
    encoding: "utf8"
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /verified source, license, and permittedUse/);
});

test("validator reports metadata checks without claiming legal verification", t => {
  const dir = mkdtempSync(join(tmpdir(), "evaluation-validator-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "dataset.json");
  writeFileSync(path, JSON.stringify(validDataset()));
  for (const strict of [false, true]) {
    const args = ["evaluation/validate.js", path];
    if (strict) args.push("--strict-rights");
    const result = spawnSync(process.execPath, args, { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const output = JSON.parse(result.stdout);
    assert.equal(output.rightsMetadataValidated, strict);
    assert.equal(Object.hasOwn(output, "rightsVerified"), false);
  }
});
