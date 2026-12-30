import test from "node:test";
import assert from "node:assert/strict";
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

  const missingTest = { ...dataset, videos: dataset.videos.filter(video => video.split !== "test"),
    queries: dataset.queries.filter(query => query.split !== "test") };
  assert.throws(() => validateRightsAndSplits(missingTest, true), /test video/);

  const missingTestQuery = { ...dataset, queries: dataset.queries.filter(query => query.split !== "test") };
  assert.throws(() => validateRightsAndSplits(missingTestQuery, true), /test query/);
});
