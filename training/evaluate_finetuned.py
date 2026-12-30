import argparse
import json
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer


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


def evaluate(dataset, split, model):
    answerable = 0
    hits = 0
    reciprocal_rank = 0
    no_answer = 0
    no_answer_with_results = 0
    videos = {video["id"]: video for video in dataset["videos"]}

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
        "system": "fine-tuned",
        "model": str(model.model_card_data.get("base_model_name") or "fine-tuned-local"),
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
    args = parser.parse_args()

    dataset = json.loads(Path(args.dataset).read_text())
    rights = dataset.get("rights")
    if dataset.get("name") != "synthetic-smoke-only":
        if not rights or rights.get("status") != "verified":
            raise RuntimeError("Fine-tuned evaluation requires verified rights provenance")
    model = SentenceTransformer(args.model)
    print(json.dumps(evaluate(dataset, args.split, model), indent=2))


if __name__ == "__main__":
    main()
