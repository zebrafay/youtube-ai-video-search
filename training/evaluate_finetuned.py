import argparse
import json
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer


FIXTURE = Path(__file__).resolve().parent.parent / "evaluation" / "fixtures" / "synthetic.json"
SPLITS = {"train", "validation", "test"}


def validate_dataset(dataset):
    if not isinstance(dataset.get("videos"), list) or not isinstance(dataset.get("queries"), list):
        raise RuntimeError("Dataset must contain videos and queries arrays")
    videos = {}
    for video in dataset["videos"]:
        video_id = video.get("id")
        if not isinstance(video_id, str) or not video_id or video_id in videos:
            raise RuntimeError("Each video must have a unique nonempty ID")
        if video.get("split") not in SPLITS or not isinstance(video.get("cues"), list) or not video["cues"]:
            raise RuntimeError("Each video must have a valid split and nonempty cues")
        previous_start = -1
        for cue in video["cues"]:
            start = cue.get("start")
            end = cue.get("end")
            text = cue.get("text")
            if (not isinstance(start, (int, float)) or not isinstance(end, (int, float))
                    or start < previous_start or end <= start
                    or not isinstance(text, str) or not text.strip()):
                raise RuntimeError("Video cues must be valid, sorted, and nonempty")
            previous_start = start
        videos[video_id] = video

    query_ids = set()
    for query in dataset["queries"]:
        query_id = query.get("id")
        if not isinstance(query_id, str) or not query_id or query_id in query_ids:
            raise RuntimeError("Each query must have a unique nonempty ID")
        query_ids.add(query_id)
        video = videos.get(query.get("videoId"))
        if (not video or query.get("split") not in SPLITS
                or video["split"] != query["split"]):
            raise RuntimeError("Each query must reference a video in the same split")
        ranges = query.get("relevantRanges")
        if not isinstance(ranges, list):
            raise RuntimeError("Each query must include relevantRanges")
        for label in ranges:
            if (not isinstance(label, dict)
                    or not isinstance(label.get("start"), (int, float))
                    or not isinstance(label.get("end"), (int, float))
                    or label["start"] < 0 or label["end"] <= label["start"]):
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
    for query in dataset["queries"]:
        if query["split"] != split:
            continue
        windows = caption_windows(videos[query["videoId"]]["cues"])
        window_vectors = model.encode([window["text"] for window in windows], normalize_embeddings=True)
        query_vector = model.encode(query["text"], normalize_embeddings=True)
        scores = np.asarray(window_vectors) @ np.asarray(query_vector)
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
        rights = dataset.get("rights")
        if (not rights or rights.get("status") != "verified"
                or not rights.get("source") or not rights.get("license")
                or not rights.get("permittedUse")):
            raise RuntimeError("Fine-tuned evaluation requires complete verified rights provenance")
    model = SentenceTransformer(args.model, revision=args.revision).float()
    print(json.dumps(evaluate(
        dataset, args.split, model, system=args.system,
        model_name=args.model, revision=args.revision,
    ), indent=2))


if __name__ == "__main__":
    main()
