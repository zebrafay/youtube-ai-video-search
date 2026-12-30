const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function youtubeVideoId(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  let id;
  if (host === "youtu.be") {
    id = url.pathname.split("/")[1];
  } else if (host === "youtube.com" || host.endsWith(".youtube.com")) {
    const parts = url.pathname.split("/");
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else if (["shorts", "embed", "live"].includes(parts[1])) id = parts[2];
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

function seconds(value) {
  const parts = value.replace(",", ".").split(":").map(Number);
  if (parts.length !== 2 && parts.length !== 3) return null;
  const [hours, minutes, secs] = parts.length === 3 ? parts : [0, ...parts];
  if (minutes >= 60 || secs >= 60) return null;
  return hours * 3600 + minutes * 60 + secs;
}

function cleanText(text) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return text.replace(/<[^>]*>/g, "").replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, entity) => {
    if (entity[0] !== "#") return entities[entity.toLowerCase()] ?? match;
    const number = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    return number <= 0x10ffff && !(number >= 0xd800 && number <= 0xdfff) ? String.fromCodePoint(number) : match;
  }).replace(/\s+/g, " ").trim();
}

export function parseCaptions(input) {
  const blocks = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  const cues = [];
  const timing = /^\s*((?:\d{2,}:)?\d{2}:\d{2}[.,]\d{3})\s+-->\s+((?:\d{2,}:)?\d{2}:\d{2}[.,]\d{3})(?:\s+.*)?$/;
  for (const block of blocks) {
    const lines = block.split("\n");
    if (/^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0].trim())) continue;
    const index = lines.findIndex(line => timing.test(line));
    if (index < 0) continue;
    const match = lines[index].match(timing);
    const start = seconds(match[1]);
    const end = seconds(match[2]);
    const text = cleanText(lines.slice(index + 1).join(" "));
    if (start !== null && end !== null && end > start && text) cues.push({ start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

function words(value) {
  return value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function captionWindows(cues) {
  return cues.map((cue, index) => {
    const window = [cue];
    for (let next = index + 1; next < Math.min(index + 3, cues.length); next++) {
      if (cues[next].start - window[window.length - 1].end > 3) break;
      window.push(cues[next]);
    }
    return {
      start: cue.start,
      end: Math.max(...window.map(item => item.end)),
      text: window.map(item => item.text).join(" ")
    };
  });
}

export function selectDistinctWindows(candidates, limit) {
  const results = [];
  for (const candidate of candidates) {
    if (results.every(result => Math.abs(result.start - candidate.start) >= 10)) results.push(candidate);
    if (results.length >= limit) break;
  }
  return results;
}

export function searchCaptions(cues, query, limit = 10) {
  const terms = [...new Set(words(query))];
  if (!terms.length) return [];
  const candidates = captionWindows(cues).map(window => {
    const tokens = words(window.text);
    const matched = terms.filter(term => tokens.includes(term)).length;
    const score = matched / terms.length;
    return { ...window, score, matched };
  }).filter(item => item.matched > 0);
  candidates.sort((a, b) => b.score - a.score || a.start - b.start);
  return selectDistinctWindows(candidates, limit);
}

export function formatTime(value) {
  const seconds = Math.floor(value);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const remaining = seconds % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}` : `${minutes}:${String(remaining).padStart(2, "0")}`;
}
