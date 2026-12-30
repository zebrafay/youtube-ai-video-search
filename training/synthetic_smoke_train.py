import json
import argparse
from pathlib import Path

from sentence_transformers import SentenceTransformer, InputExample
from sentence_transformers.sentence_transformer import losses
from torch.utils.data import DataLoader


MODEL = "sentence-transformers/all-MiniLM-L6-v2"
FIXTURE = Path("evaluation/fixtures/synthetic.json")
OUTPUT = Path("models/synthetic-smoke")


def main():
    parser = argparse.ArgumentParser(description="Fine-tune all-MiniLM on query/caption positives")
    parser.add_argument("dataset", nargs="?")
    parser.add_argument("--dataset", dest="dataset_option")
    parser.add_argument("--output", default=str(OUTPUT))
    args = parser.parse_args()

    dataset_path = Path(args.dataset_option or args.dataset or FIXTURE)
    resolved_dataset = dataset_path.resolve()
    dataset = json.loads(dataset_path.read_text())
    is_synthetic = (resolved_dataset == FIXTURE.resolve()
                    and dataset.get("name") == "synthetic-smoke-only")
    if not is_synthetic:
        rights = dataset.get("rights")
        if not isinstance(rights, dict) or rights.get("status") != "verified":
            raise RuntimeError("Real training data must have verified rights provenance")
        if not rights.get("license") or not rights.get("source") or not rights.get("permittedUse"):
            raise RuntimeError("Rights provenance must include source, license, and permittedUse")

    positives = []
    for video in dataset["videos"]:
        if video["split"] != "train":
            continue
        for query in dataset["queries"]:
            if query["split"] != "train" or query["videoId"] != video["id"]:
                continue
            for relevant in query["relevantRanges"]:
                for cue in video["cues"]:
                    if cue["start"] < relevant["end"] and relevant["start"] < cue["end"]:
                        positives.append(InputExample(texts=[query["text"], cue["text"]]))

    if not positives:
        raise RuntimeError("The training split contains no positive query/caption pairs")

    model = SentenceTransformer(MODEL)
    loader = DataLoader(positives, shuffle=True, batch_size=2)
    loss = losses.MultipleNegativesRankingLoss(model)

    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    model.fit(
        train_objectives=[(loader, loss)],
        epochs=1,
        warmup_steps=0,
        output_path=str(output),
        show_progress_bar=True,
    )

    print(json.dumps({
        "baseModel": MODEL,
        "trainingPairs": len(positives),
        "output": str(output),
        "data": dataset.get("name"),
    }, indent=2))


if __name__ == "__main__":
    main()
