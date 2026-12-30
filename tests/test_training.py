import tempfile
import unittest

from sentence_transformers import SentenceTransformer
from sentence_transformers.sentence_transformer.modules import BoW, Dense

from training.synthetic_smoke_train import create_trainer


class ContrastiveBatchTests(unittest.TestCase):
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


if __name__ == "__main__":
    unittest.main()
