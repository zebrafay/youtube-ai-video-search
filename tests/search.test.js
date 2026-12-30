import test from "node:test";
import assert from "node:assert/strict";
import { formatTime, parseCaptions, searchCaptions, youtubeVideoId } from "../extension/search.js";

test("accepts supported YouTube URLs and rejects lookalike domains", () => {
  const id = "PRU2ShMzQRg";
  for (const url of [`https://www.youtube.com/watch?v=${id}&t=5`, `https://youtu.be/${id}`, `https://m.youtube.com/shorts/${id}`, `https://youtube.com/live/${id}`]) {
    assert.equal(youtubeVideoId(url), id);
  }
  for (const url of ["https://youtube.com.evil.test/watch?v=PRU2ShMzQRg", "javascript:alert(1)", "https://youtube.com/watch?v=short", "not a url"]) {
    assert.equal(youtubeVideoId(url), null);
  }
});

test("parses timed VTT and SRT captions, including entities and cue settings", () => {
  const vtt = `WEBVTT\n\nNOTE ignore\n00:01.000 --> 00:02.000\nnot a cue\n\n00:02.500 --> 00:04.000 align:start\n<b>Fish &amp; chips</b>\n\n00:09.000 --> 00:08.000\ninvalid`;
  assert.deepEqual(parseCaptions(vtt), [{ start: 2.5, end: 4, text: "Fish & chips" }]);
  const srt = `1\r\n01:02:03,250 --> 01:02:05,000\r\nHello\r\nworld\r\n`;
  assert.deepEqual(parseCaptions(srt), [{ start: 3723.25, end: 3725, text: "Hello world" }]);
  assert.deepEqual(parseCaptions("No timestamps"), []);
});

test("ranks matching caption windows and ignores overlapping results", () => {
  const cues = [
    { start: 0, end: 3, text: "We begin with gradient" },
    { start: 3, end: 6, text: "descent and optimization" },
    { start: 20, end: 23, text: "The gradient changes" }
  ];
  const matches = searchCaptions(cues, "gradient descent");
  assert.equal(matches[0].start, 0);
  assert.equal(matches[0].end, 6);
  assert.equal(matches[0].score, 1);
  assert.equal(matches[0].text, "We begin with gradient descent and optimization");
  assert.equal(matches[1].start, 20);
  assert.deepEqual(searchCaptions(cues, "!!!"), []);
  assert.deepEqual(searchCaptions(cues, "unrelated"), []);
});

test("formats timestamps including hours", () => {
  assert.equal(formatTime(65.9), "1:05");
  assert.equal(formatTime(3723), "1:02:03");
});

test("includes the full time span when caption cues overlap", () => {
  const cues = [
    { start: 0, end: 9, text: "long explanation" },
    { start: 3, end: 5, text: "short insert" }
  ];
  assert.equal(searchCaptions(cues, "long")[0].end, 9);
});
