import test from "node:test";
import assert from "node:assert/strict";
import { evaluateRankings, validateDataset } from "../evaluation/metrics.js";
import { isSyntheticFixture, rankKeyword, rankSemantic } from "../evaluation/compare.js";

function dataset() {
  return {
    name: "test",
    videos: [{ id: "v1", split: "test", cues: [{ start: 0, end: 5, text: "example" }] }],
    queries: [
      { id: "q1", videoId: "v1", split: "test", text: "example", relevantRanges: [{ start: 10, end: 15 }] },
      { id: "q2", videoId: "v1", split: "test", text: "missing", relevantRanges: [] }
    ]
  };
}

test("computes hit and reciprocal rank with positive-duration overlap", () => {
  const rankings = new Map([
    ["q1", [{ start: 0, end: 10 }, { start: 14, end: 20 }]],
    ["q2", [{ start: 0, end: 5 }]]
  ]);
  const result = evaluateRankings(dataset(), "test", rankings);
  assert.equal(result.recallAtK, 1);
  assert.equal(result.mrrAtK, 0.5);
  assert.equal(result.noAnswerResultRate, 1);
  assert.equal(result.answerableQueries, 1);
});

test("rejects split leakage and duplicate video IDs", () => {
  const data = dataset();
  data.queries[0].split = "train";
  assert.throws(() => validateDataset(data), /same split/);
  data.queries[0].split = "test";
  data.videos.push({ ...data.videos[0], split: "train" });
  assert.throws(() => validateDataset(data), /unique ID/);
});

test("rejects missing rankings and reports missing groups as null", () => {
  const data = dataset();
  assert.throws(() => evaluateRankings(data, "test", new Map()), /missing valid ranked/);
  data.queries.pop();
  const result = evaluateRankings(data, "test", new Map([["q1", []]]));
  assert.equal(result.recallAtK, 0);
  assert.equal(result.noAnswerResultRate, null);
});

test("keyword and semantic runners produce ranked maps", async () => {
  const data = dataset();
  data.queries[0].relevantRanges = [{ start: 0, end: 5 }];
  const keyword = await rankKeyword(data, "test");
  assert.ok(keyword instanceof Map);
  assert.ok(keyword.get("q1")[0].start === 0);

  const embed = async texts => texts.map((text, index) => text === "missing"
    ? [0, 1]
    : [1, index]);
  const semantic = await rankSemantic(data, "test", embed);
  assert.ok(semantic instanceof Map);
  assert.equal(semantic.get("q1").length, 1);
  assert.equal(semantic.get("q2").length, 1);
});

test("synthetic comparison bypass is limited to the canonical fixture", () => {
  const data = dataset();
  data.name = "synthetic-smoke-only";
  assert.equal(isSyntheticFixture("evaluation/fixtures/synthetic.json", data), true);
  assert.equal(isSyntheticFixture(new URL("../evaluation/fixtures/synthetic.json", import.meta.url).pathname, data), true);
  assert.equal(isSyntheticFixture("/tmp/synthetic.json", data), false);
});
