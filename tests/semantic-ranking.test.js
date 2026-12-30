import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSemantic } from "../evaluation/semantic-ranking.js";

test("ranks shared caption windows using embeddings and caches each video", async () => {
  const data = {
    name: "test",
    videos: [{
      id: "v1", split: "validation",
      cues: [
        { start: 0, end: 4, text: "first" },
        { start: 20, end: 24, text: "second" }
      ]
    }],
    queries: [
      { id: "q1", videoId: "v1", split: "validation", text: "query", relevantRanges: [{ start: 20, end: 24 }] },
      { id: "q2", videoId: "v1", split: "validation", text: "absent", relevantRanges: [] }
    ]
  };
  const calls = [];
  const vectors = { first: [1, 0], second: [0, 1], query: [0, 1], absent: [1, 0] };
  const embed = async texts => {
    calls.push(texts);
    return texts.map(text => vectors[text]);
  };
  const result = await evaluateSemantic(data, "validation", embed);
  assert.equal(result.recallAtK, 1);
  assert.equal(result.mrrAtK, 1);
  assert.equal(result.noAnswerResultRate, 1);
  assert.deepEqual(calls, [["first", "second"], ["query"], ["absent"]]);
});

test("rejects mismatched embedding dimensions", async () => {
  const data = {
    name: "test",
    videos: [{ id: "v1", split: "test", cues: [{ start: 0, end: 2, text: "cue" }] }],
    queries: [{ id: "q1", videoId: "v1", split: "test", text: "query", relevantRanges: [{ start: 0, end: 2 }] }]
  };
  await assert.rejects(evaluateSemantic(data, "test", async texts => texts[0] === "cue" ? [[1, 2]] : [[1]]), /matching/);
});
