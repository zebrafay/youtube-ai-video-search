import json
from pathlib import Path

from sentence_transformers import SentenceTransformer, InputExample
from sentence_transformers.sentence_transformer import losses
from torch.utils.data import DataLoader


MODEL = "sentence-transformers/all-MiniLM-L6-v2"
FIXTURE = Path("evaluation/fixtures/synthetic.json")
OUTPUT = Path("models/synthetic-smoke")


def main():
    dataset = json.loads(FIXTURE.read_text())
    positives = []
    for video in dataset["videos"]:
        if video["split"] != "train":
            continue
        cue_by_start = {cue["start"]: cue for cue in video["cues"]}
        for query in dataset["queries"]:
            if query["split"] != "train" or query["videoId"] != video["id"]:
                continue
            for relevant in query["relevantRanges"]:
                cue = cue_by_start.get(relevant["start"])
                if cue:
                    positives.append(InputExample(texts=[query["text"], cue["text"]]))

    if not positives:
        raise RuntimeError("The training split contains no positive query/caption pairs")

    model = SentenceTransformer(MODEL)
    loader = DataLoader(positives, shuffle=True, batch_size=2)
    loss = losses.MultipleNegativesRankingLoss(model)

    OUTPUT.mkdir(parents=True, exist_ok=True)
    model.fit(
        train_objectives=[(loader, loss)],
        epochs=1,
        warmup_steps=0,
        output_path=str(OUTPUT),
        show_progress_bar=True,
    )

    print(json.dumps({
        "baseModel": MODEL,
        "trainingPairs": len(positives),
        "output": str(OUTPUT),
        "data": "synthetic-smoke-only",
    }, indent=2))


if __name__ == "__main__":
    main()
