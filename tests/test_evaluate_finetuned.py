import unittest
from copy import deepcopy
from pathlib import Path
import json
import tempfile
from unittest.mock import patch

import numpy as np

from training.evaluate_finetuned import evaluate, main, validate_dataset, validate_rights


class EvaluationValidationTests(unittest.TestCase):
    def setUp(self):
        self.dataset = {
            "name": "example",
            "videos": [
                {"id": "train-video", "split": "train", "cues": [
                    {"start": 0, "end": 1, "text": "example"}
                ]}
            ],
            "queries": [
                {"id": "query", "videoId": "train-video", "split": "train",
                 "text": "example", "relevantRanges": [{"start": 0, "end": 1}]}
            ],
        }

    def test_rejects_empty_split_before_model_inference(self):
        with self.assertRaisesRegex(ValueError, "No queries in the test split"):
            evaluate(self.dataset, "test", None)

    def test_rights_metadata_requires_nonblank_strings(self):
        rights = {"status": "verified", "source": "creator", "license": "license", "permittedUse": "evaluation"}
        validate_rights(rights)
        for field in ("source", "license", "permittedUse"):
            for value in (" ", 42, {"value": "test"}):
                with self.subTest(field=field, value=value):
                    with self.assertRaisesRegex(RuntimeError, "Rights provenance"):
                        validate_rights({**rights, field: value})

    def test_evaluation_rejects_malformed_rights_before_loading_model(self):
        self.dataset["rights"] = {
            "status": "verified", "source": " ", "license": "license", "permittedUse": "evaluation"
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "dataset.json"
            path.write_text(json.dumps(self.dataset))
            with patch("sys.argv", ["evaluate", str(path), "train", "model"]), \
                    patch("training.evaluate_finetuned.SentenceTransformer") as model:
                with self.assertRaisesRegex(RuntimeError, "Rights provenance"):
                    main()
                model.assert_not_called()

    def test_rejects_query_video_split_mismatch(self):
        self.dataset["queries"][0]["split"] = "test"
        with self.assertRaisesRegex(RuntimeError, "same split"):
            evaluate(self.dataset, "test", None)

    def test_rejects_invalid_input_before_model_inference(self):
        for value in (float("nan"), float("inf"), True, -1):
            with self.subTest(start=value):
                data = deepcopy(self.dataset)
                data["videos"][0]["cues"][0]["start"] = value
                with self.assertRaisesRegex(RuntimeError, "cues"):
                    validate_dataset(data)
        for text in ("", " ! "):
            with self.subTest(text=text):
                data = deepcopy(self.dataset)
                data["queries"][0]["text"] = text
                with self.assertRaisesRegex(RuntimeError, "searchable text"):
                    validate_dataset(data)
        data = deepcopy(self.dataset)
        data["queries"][0]["relevantRanges"][0]["end"] = float("nan")
        with self.assertRaisesRegex(RuntimeError, "Relevant ranges"):
            validate_dataset(data)

    def test_pretrained_and_finetuned_use_same_ranking_and_record_model(self):
        class FakeModel:
            def encode(self, texts, normalize_embeddings):
                self.assert_normalized = normalize_embeddings
                if isinstance(texts, list):
                    return np.array([[1.0, 0.0] for _ in texts])
                return np.array([1.0, 0.0])

        model = FakeModel()
        pretrained = evaluate(
            self.dataset, "train", model, system="pretrained",
            model_name="base", revision="fixed-revision",
        )
        fine_tuned = evaluate(
            self.dataset, "train", model, model_name="local-checkpoint",
        )
        self.assertEqual(pretrained["system"], "pretrained")
        self.assertEqual(pretrained["model"], "base")
        self.assertEqual(pretrained["revision"], "fixed-revision")
        self.assertEqual(fine_tuned["system"], "fine-tuned")
        self.assertEqual(fine_tuned["model"], "local-checkpoint")
        self.assertIsNone(fine_tuned["revision"])
        self.assertEqual(pretrained["runtime"], fine_tuned["runtime"])
        self.assertEqual(pretrained["dtype"], fine_tuned["dtype"])
        self.assertEqual(pretrained["recallAtK"], fine_tuned["recallAtK"])
        self.assertEqual(pretrained["mrrAtK"], fine_tuned["mrrAtK"])
        self.assertTrue(model.assert_normalized)

    def test_caption_embeddings_are_reused_for_queries_on_same_video(self):
        class FakeModel:
            def __init__(self):
                self.caption_calls = 0
                self.query_calls = 0

            def encode(self, texts, normalize_embeddings):
                if isinstance(texts, list):
                    self.caption_calls += 1
                    return np.array([[1.0, 0.0] for _ in texts])
                self.query_calls += 1
                return np.array([1.0, 0.0])

        self.dataset["queries"].append({
            "id": "second", "videoId": "train-video", "split": "train",
            "text": "another", "relevantRanges": [{"start": 0, "end": 1}],
        })
        model = FakeModel()
        result = evaluate(self.dataset, "train", model)
        self.assertEqual(model.caption_calls, 1)
        self.assertEqual(model.query_calls, 2)
        self.assertEqual(result["answerableQueries"], 2)
        self.assertEqual(result["recallAtK"], 1)


if __name__ == "__main__":
    unittest.main()
