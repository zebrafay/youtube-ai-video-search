import tempfile
import unittest
import json
import hashlib
from pathlib import Path
from unittest.mock import patch

import torch
from sentence_transformers import SentenceTransformer
from sentence_transformers.sentence_transformer.modules import BoW, Dense

from training.synthetic_smoke_train import create_trainer, main


class ContrastiveBatchTests(unittest.TestCase):
    def test_training_rejects_malformed_rights_before_loading_model(self):
        data = {
            "name": "local-test",
            "rights": {"status": "verified", "source": "creator", "license": 42, "permittedUse": "training"},
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "dataset.json"
            path.write_text(json.dumps(data))
            with patch("sys.argv", ["train", "--dataset", str(path)]), \
                    patch("training.synthetic_smoke_train.SentenceTransformer") as model:
                with self.assertRaisesRegex(RuntimeError, "Rights provenance"):
                    main()
                model.assert_not_called()

    def test_batches_do_not_treat_duplicate_queries_as_negatives(self):
        pairs = [("query", "first"), ("query", "second"), ("other", "third")]
        model = SentenceTransformer(modules=[
            BoW(vocab=["query", "other", "first", "second", "third"]),
            Dense(in_features=5, out_features=3),
        ])
        with tempfile.TemporaryDirectory() as output:
            trainer = create_trainer(model, pairs, output)
            batches = list(trainer.get_train_dataloader().batch_sampler)

        self.assertEqual(sorted(index for batch in batches for index in batch), [0, 1, 2])
        for batch in batches:
            texts = [text for index in batch for text in pairs[index]]
            self.assertEqual(len(texts), len(set(texts)))

    def test_training_rejects_split_leakage_before_model_loading(self):
        data = {
            "name": "local-test",
            "rights": {"status": "verified", "source": "test", "license": "test", "permittedUse": "test"},
            "videos": [{"id": "v", "split": "test", "cues": [{"start": 0, "end": 1, "text": "cue"}]}],
            "queries": [{"id": "q", "videoId": "v", "split": "train", "text": "question",
                         "relevantRanges": [{"start": 0, "end": 1}]}],
        }
        with tempfile.TemporaryDirectory() as output:
            path = Path(output) / "dataset.json"
            path.write_text(json.dumps(data))
            with patch("sys.argv", ["train", "--dataset", str(path)]), \
                    patch("training.synthetic_smoke_train.SentenceTransformer") as model:
                with self.assertRaisesRegex(RuntimeError, "same split"):
                    main()
                model.assert_not_called()

    def test_training_updates_weights_with_distinct_pairs(self):
        pairs = [("alpha", "first"), ("beta", "second"),
                 ("gamma", "third"), ("delta", "fourth")]
        torch.manual_seed(42)
        model = SentenceTransformer(modules=[
            BoW(vocab=["alpha", "beta", "gamma", "delta", "first", "second", "third", "fourth"]),
            Dense(in_features=8, out_features=4),
        ], device="cpu")
        before = [parameter.detach().clone() for parameter in model.parameters()]
        with tempfile.TemporaryDirectory() as output:
            result = create_trainer(model, pairs, output).train()
        self.assertGreater(result.training_loss, 0)
        self.assertTrue(any(not torch.equal(old.cpu(), new.detach().cpu())
                            for old, new in zip(before, model.parameters())))

    def test_training_metadata_records_dataset_and_configuration(self):
        data = {
            "name": "local-test",
            "rights": {"status": "verified", "source": "test", "license": "test", "permittedUse": "test"},
            "videos": [{"id": "v", "split": "train", "cues": [{"start": 0, "end": 1, "text": "cue"}]}],
            "queries": [{"id": "q", "videoId": "v", "split": "train", "text": "question",
                         "relevantRanges": [{"start": 0, "end": 1}]}],
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "dataset.json"
            path.write_text(json.dumps(data))
            output = Path(directory) / "model"
            with patch("sys.argv", ["train", "--dataset", str(path), "--output", str(output)]), \
                    patch("training.synthetic_smoke_train.SentenceTransformer"), \
                    patch("training.synthetic_smoke_train.create_trainer") as create_trainer, \
                    patch("builtins.print"):
                main()
                create_trainer.return_value.train.assert_called_once()
            metadata = json.loads((output / "training-metadata.json").read_text())
            self.assertEqual(metadata["dataset"], data["name"])
            self.assertEqual(metadata["datasetSha256"], hashlib.sha256(path.read_bytes()).hexdigest())
            self.assertEqual(metadata["trainingSplit"], "train")
            self.assertEqual(metadata["trainingPairs"], 1)
            self.assertEqual(metadata["batchSampler"], "NO_DUPLICATES")
            self.assertNotIn("cue", json.dumps(metadata))


if __name__ == "__main__":
    unittest.main()
