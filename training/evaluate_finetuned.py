import argparse
import json
import math
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer


FIXTURE = Path(__file__).resolve().parent.parent / "evaluation" / "fixtures" / "synthetic.json"
SPLITS = {"train", "validation", "test"}


def is_range(value):
    if not isinstance(value, dict):
        return False
    start, end = value.get("start"), value.get("end")
    try:
        return (
            isinstance(start, (int, float)) and not isinstance(start, bool) and math.isfinite(start)
            and isinstance(end, (int, float)) and not isinstance(end, bool) and math.isfinite(end)
            and start >= 0 and end > start
        )
    except OverflowError:
        return False


def has_text(value):
    return isinstance(value, str) and bool(value.strip())


def validate_rights(rights):
    if (not isinstance(rights, dict) or rights.get("status") != "verified"
            or not all(has_text(rights.get(field)) for field in ("source", "license", "permittedUse"))):
        raise RuntimeError("Rights provenance requires verified source, license, and permittedUse")


def validate_dataset(dataset):
    if (not isinstance(dataset, dict) or not has_text(dataset.get("name"))
            or not isinstance(dataset.get("videos"), list)
            or not isinstance(dataset.get("queries"), list)):
        raise RuntimeError("Dataset must have a name, videos array, and queries array")
    videos = {}
    for video in dataset["videos"]:
        if not isinstance(video, dict):
            raise RuntimeError("Each video must be an object")
        video_id = video.get("id")
        if not has_text(video_id) or video_id in videos:
            raise RuntimeError("Each video must have a unique nonempty ID")
        if (not isinstance(video.get("split"), str) or video["split"] not in SPLITS
                or not isinstance(video.get("cues"), list) or not video["cues"]):
            raise RuntimeError("Each video must have a valid split and nonempty cues")
        previous_start = -1
        for cue in video["cues"]:
            if (not is_range(cue) or not has_text(cue.get("text"))
                    or cue["start"] < previous_start):
                raise RuntimeError("Video cues must be valid, sorted, and nonempty")
            previous_start = cue["start"]
        videos[video_id] = video

    query_ids = set()
    for query in dataset["queries"]:
        if not isinstance(query, dict):
            raise RuntimeError("Each query must be an object")
        query_id = query.get("id")
        if not has_text(query_id) or query_id in query_ids:
            raise RuntimeError("Each query must have a unique nonempty ID")
        query_ids.add(query_id)
        text = query.get("text")
        if not has_text(text) or not any(char.isalnum() for char in text):
            raise RuntimeError("Each query must have searchable text")
        video_id = query.get("videoId")
        video = videos.get(video_id) if has_text(video_id) else None
        if (not video or not isinstance(query.get("split"), str) or query["split"] not in SPLITS
                or video["split"] != query["split"]):
            raise RuntimeError("Each query must reference a video in the same split")
        ranges = query.get("relevantRanges")
        if not isinstance(ranges, list):
            raise RuntimeError("Each query must include relevantRanges")
        if not all(is_range(label) for label in ranges):
            raise RuntimeError("Relevant ranges must be valid positive durations")
    return videos


def caption_windows(cues):
    windows = []
    for index, cue in enumerate(cues):
        included = [cue]
        for next_cue in cues[index + 1:index + 3]:
            if next_cue["start"] - included[-1]["end"] > 3:
                break
            included.append(next_cue)
        windows.append({
            "start": cue["start"],
            "end": max(item["end"] for item in included),
            "text": " ".join(item["text"] for item in included),
        })
    return windows


def evaluate(dataset, split, model, *, system="fine-tuned", model_name=None, revision=None):
    if split not in SPLITS:
        raise ValueError(f"Unknown split: {split}")
    videos = validate_dataset(dataset)
    if not any(query["split"] == split for query in dataset["queries"]):
        raise ValueError(f"No queries in the {split} split.")
    answerable = 0
    hits = 0
    reciprocal_rank = 0
    no_answer = 0
    no_answer_with_results = 0
    embeddings_by_video = {}
    for query in dataset["queries"]:
        if query["split"] != split:
            continue
        video_id = query["videoId"]
        if video_id not in embeddings_by_video:
            windows = caption_windows(videos[video_id]["cues"])
            window_vectors = model.encode([window["text"] for window in windows], normalize_embeddings=True)
            embeddings_by_video[video_id] = (windows, np.asarray(window_vectors))
        windows, window_vectors = embeddings_by_video[video_id]
        query_vector = model.encode(query["text"], normalize_embeddings=True)
        scores = window_vectors @ np.asarray(query_vector)
        ranked = sorted(
            ((windows[index]["start"], windows[index]["end"], float(scores[index]), index)
             for index in range(len(windows))),
            key=lambda result: (-result[2], result[0]),
        )
        selected = []
        for start, end, _score, _index in ranked:
            if all(abs(start - existing["start"]) >= 10 for existing in selected):
                selected.append({"start": start, "end": end})
            if len(selected) == 5:
                break

        relevant = query["relevantRanges"]
        if not relevant:
            no_answer += 1
            no_answer_with_results += bool(selected)
            continue
        answerable += 1
        for rank, result in enumerate(selected, start=1):
            if any(result["start"] < label["end"] and label["start"] < result["end"]
                   for label in relevant):
                hits += 1
                reciprocal_rank += 1 / rank
                break

    return {
        "system": system,
        "model": model_name,
        "revision": revision,
        "runtime": "sentence-transformers",
        "dtype": "float32",
        "dataset": dataset["name"],
        "split": split,
        "limit": 5,
        "matchRule": "positive-duration overlap with any labeled range",
        "answerableQueries": answerable,
        "recallAtK": hits / answerable if answerable else None,
        "mrrAtK": reciprocal_rank / answerable if answerable else None,
        "noAnswerQueries": no_answer,
        "noAnswerWithResults": no_answer_with_results,
        "noAnswerResultRate": no_answer_with_results / no_answer if no_answer else None,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("dataset")
    parser.add_argument("split", choices=["train", "validation", "test"])
    parser.add_argument("model")
    parser.add_argument("--system", choices=["pretrained", "fine-tuned"], default="fine-tuned")
    parser.add_argument("--revision", help="Model revision, when loading a Hub model")
    args = parser.parse_args()

    dataset_path = Path(args.dataset).resolve()
    dataset = json.loads(dataset_path.read_text())
    is_synthetic_fixture = (dataset_path == FIXTURE
                            and dataset.get("name") == "synthetic-smoke-only")
    if not is_synthetic_fixture:
        validate_rights(dataset.get("rights"))
    model = SentenceTransformer(args.model, revision=args.revision).float()
    print(json.dumps(evaluate(
        dataset, args.split, model, system=args.system,
        model_name=args.model, revision=args.revision,
    ), indent=2))


if __name__ == "__main__":
    main()
