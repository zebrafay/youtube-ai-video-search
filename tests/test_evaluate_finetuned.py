import unittest

from training.evaluate_finetuned import evaluate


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

    def test_rejects_query_video_split_mismatch(self):
        self.dataset["queries"][0]["split"] = "test"
        with self.assertRaisesRegex(RuntimeError, "same split"):
            evaluate(self.dataset, "test", None)


if __name__ == "__main__":
    unittest.main()
