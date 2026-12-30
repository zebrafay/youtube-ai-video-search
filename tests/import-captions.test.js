import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { validateDataset } from "../evaluation/metrics.js";

function fixture(t) {
  const dir = mkdtempSync(join(process.cwd(), ".caption-import-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const vtt = join(dir, "lesson.vtt");
  const srt = join(dir, "second.srt");
  const queries = join(dir, "queries.json");
  writeFileSync(vtt, "WEBVTT\n\n00:00:03.000 --> 00:00:05.000\nLater\n\n00:00:00.000 --> 00:00:02.000\n<b>Hello</b> &amp; world\n");
  writeFileSync(srt, "1\r\n00:00:01,000 --> 00:00:04,000\r\nSecond lesson\r\n");
  const query = {
    id: "q1", videoId: "lesson", split: "validation",
    text: "hello", relevantRanges: [{ start: 0, end: 2 }]
  };
  writeFileSync(queries, JSON.stringify([query]));
  const flags = [
    "--source", "Example creator", "--license", "Written permission",
    "--permitted-use", "Evaluation only", "--queries", queries
  ];
  const run = args => spawnSync(process.execPath, ["evaluation/import-captions.js", ...args], {
    encoding: "utf8"
  });
  return { dir, vtt, srt, queries, query, flags, run };
}

test("imports local VTT and SRT with supplied labels and unverified provenance", t => {
  const f = fixture(t);
  const labels = [f.query, {
    id: "q2", videoId: "second", split: "validation", text: "missing", relevantRanges: []
  }];
  writeFileSync(f.queries, JSON.stringify(labels));
  const result = f.run([f.vtt, f.srt, ...f.flags, "--name", "local-test"]);
  assert.equal(result.status, 0, result.stderr);
  const dataset = JSON.parse(result.stdout);
  validateDataset(dataset);
  assert.equal(dataset.name, "local-test");
  assert.deepEqual(dataset.rights, {
    status: "unverified", source: "Example creator",
    license: "Written permission", permittedUse: "Evaluation only"
  });
  assert.deepEqual(dataset.queries, labels);
  assert.deepEqual(dataset.videos, [
    { id: "lesson", split: "validation", cues: [
      { start: 0, end: 2, text: "Hello & world" },
      { start: 3, end: 5, text: "Later" }
    ] },
    { id: "second", split: "validation", cues: [
      { start: 1, end: 4, text: "Second lesson" }
    ] }
  ]);
});

test("requires nonblank provenance and an explicit queries file", t => {
  const f = fixture(t);
  for (const flag of ["--source", "--license", "--permitted-use", "--queries"]) {
    const index = f.flags.indexOf(flag);
    const missing = f.flags.filter((_, i) => i !== index && i !== index + 1);
    assert.notEqual(f.run([f.vtt, ...missing]).status, 0, flag);
    const blank = [...f.flags];
    blank[index + 1] = " ";
    assert.notEqual(f.run([f.vtt, ...blank]).status, 0, flag);
  }
});

test("rejects missing, malformed, duplicate, or mismatched query labels before writing", t => {
  const f = fixture(t);
  const output = join(f.dir, "dataset.json");
  for (const queries of [
    [], {}, [{ ...f.query, relevantRanges: undefined }],
    [{ ...f.query, relevantRanges: [{ start: 2, end: 1 }] }],
    [{ ...f.query, text: " " }], [f.query, f.query],
    [{ ...f.query, videoId: "unknown" }], [{ ...f.query, split: "train" }]
  ]) {
    writeFileSync(f.queries, JSON.stringify(queries));
    const result = f.run([f.vtt, ...f.flags, "--output", output]);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, "");
    assert.throws(() => readFileSync(output), { code: "ENOENT" });
  }
  writeFileSync(f.queries, "{");
  assert.notEqual(f.run([f.vtt, ...f.flags]).status, 0);
  writeFileSync(f.queries, JSON.stringify([f.query]));
  assert.match(f.run([f.vtt, f.srt, ...f.flags]).stderr, /query\/label for video second/);
});

test("rejects remote inputs, duplicate video IDs, empty captions, and invalid options", t => {
  const f = fixture(t);
  assert.match(f.run(["https://example.com/lesson.vtt", ...f.flags]).stderr, /Only local/);
  assert.match(f.run([f.vtt, ...f.flags.slice(0, -1), "https://example.com/queries.json"]).stderr, /Only local/);
  assert.match(f.run([f.vtt, f.vtt, ...f.flags]).stderr, /Duplicate/);
  assert.notEqual(f.run([join(f.dir, "absent.vtt"), ...f.flags]).status, 0);
  assert.notEqual(f.run([f.queries, ...f.flags]).status, 0);
  assert.notEqual(f.run([...f.flags]).status, 0);
  for (const args of [["--split", "unknown"], ["--typo", "value"], ["--source", "Other"]]) {
    assert.notEqual(f.run([f.vtt, ...f.flags, ...args]).status, 0);
  }
  writeFileSync(f.vtt, "WEBVTT\n\nNo timed cues");
  assert.match(f.run([f.vtt, ...f.flags]).stderr, /No valid timed captions/);
});

test("writes a chosen split to a new output file without overwriting existing files", t => {
  const f = fixture(t);
  const output = join(f.dir, "dataset.json");
  writeFileSync(f.queries, JSON.stringify([{ ...f.query, split: "test" }]));
  const args = [f.vtt, ...f.flags, "--split", "test", "--output", output];
  const result = f.run(args);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "");
  const original = readFileSync(output, "utf8");
  assert.equal(JSON.parse(original).videos[0].split, "test");
  assert.match(f.run(args).stderr, /EEXIST/);
  assert.equal(readFileSync(output, "utf8"), original);
});
