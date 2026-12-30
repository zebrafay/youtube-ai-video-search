import json
import argparse
import hashlib
from pathlib import Path

from datasets import Dataset
from sentence_transformers import SentenceTransformer, SentenceTransformerTrainer, SentenceTransformerTrainingArguments
from sentence_transformers.sentence_transformer import losses
from sentence_transformers.sentence_transformer.training_args import BatchSamplers

if __package__:
    from .evaluate_finetuned import validate_dataset
else:
    from evaluate_finetuned import validate_dataset


MODEL = "sentence-transformers/all-MiniLM-L6-v2"
REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
FIXTURE = Path("evaluation/fixtures/synthetic.json")
OUTPUT = Path("models/synthetic-smoke")
SEED = 42
BATCH_SIZE = 2
EPOCHS = 1


def create_trainer(model, positives, output):
    train_dataset = Dataset.from_dict({
        "anchor": [query for query, _ in positives],
        "positive": [caption for _, caption in positives],
    })
    training_args = SentenceTransformerTrainingArguments(
        output_dir=str(output),
        per_device_train_batch_size=BATCH_SIZE,
        batch_sampler=BatchSamplers.NO_DUPLICATES,
        num_train_epochs=EPOCHS,
        warmup_steps=0,
        seed=SEED,
        save_strategy="no",
        report_to="none",
    )
    return SentenceTransformerTrainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        loss=losses.MultipleNegativesRankingLoss(model),
    )


def main():
    parser = argparse.ArgumentParser(description="Fine-tune all-MiniLM on query/caption positives")
    parser.add_argument("dataset", nargs="?")
    parser.add_argument("--dataset", dest="dataset_option")
    parser.add_argument("--output", default=str(OUTPUT))
    args = parser.parse_args()

    dataset_path = Path(args.dataset_option or args.dataset or FIXTURE)
    resolved_dataset = dataset_path.resolve()
    dataset_bytes = dataset_path.read_bytes()
    dataset = json.loads(dataset_bytes)
    is_synthetic = (resolved_dataset == FIXTURE.resolve()
                    and dataset.get("name") == "synthetic-smoke-only")
    if not is_synthetic:
        rights = dataset.get("rights")
        if not isinstance(rights, dict) or rights.get("status") != "verified":
            raise RuntimeError("Real training data must have verified rights provenance")
        if not rights.get("license") or not rights.get("source") or not rights.get("permittedUse"):
            raise RuntimeError("Rights provenance must include source, license, and permittedUse")

    videos = validate_dataset(dataset)
    positives = []
    for video in videos.values():
        if video["split"] != "train":
            continue
        for query in dataset["queries"]:
            if query["split"] != "train" or query["videoId"] != video["id"]:
                continue
            for relevant in query["relevantRanges"]:
                for cue in video["cues"]:
                    if cue["start"] < relevant["end"] and relevant["start"] < cue["end"]:
                        positives.append((query["text"], cue["text"]))

    if not positives:
        raise RuntimeError("The training split contains no positive query/caption pairs")

    model = SentenceTransformer(MODEL, revision=REVISION)
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    trainer = create_trainer(model, positives, output)
    trainer.train()
    model.save(str(output))

    metadata = {
        "dataset": dataset["name"],
        "datasetSha256": hashlib.sha256(dataset_bytes).hexdigest(),
        "baseModel": MODEL,
        "baseRevision": REVISION,
        "trainingPairs": len(positives),
        "trainingSplit": "train",
        "loss": "MultipleNegativesRankingLoss",
        "batchSampler": "NO_DUPLICATES",
        "batchSize": BATCH_SIZE,
        "epochs": EPOCHS,
        "seed": SEED,
    }
    (output / "training-metadata.json").write_text(json.dumps(metadata, indent=2) + "\n")
    print(json.dumps({**metadata, "output": str(output)}, indent=2))


if __name__ == "__main__":
    main()
