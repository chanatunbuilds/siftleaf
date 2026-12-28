"""Run with a fresh wheel installed. Never import the source directory."""
import json
from pathlib import Path
import unittest

from siftleaf import Cleaner, clean, select

root = Path(__file__).resolve().parents[1]


class InstalledTest(unittest.TestCase):
    def test_examples(self):
        for case in json.loads((root / "docs/examples.json").read_text()):
            fn = clean if case["fn"] == "clean" else select
            self.assertEqual(fn(case["html"], **case["options"]), case["output"])

    def test_lifecycle(self):
        with Cleaner() as worker:
            with self.assertRaises(ValueError):
                worker.select("test", budget=0)
            with self.assertRaises(TypeError):
                worker.clean(b"bytes")
            self.assertEqual(worker.clean("<p>雪🌱</p>"), "雪🌱")
            self.assertEqual(worker.clean("<p>next</p>"), "next")
            self.assertEqual(worker.clean(""), "")
        worker.close()
        with self.assertRaises(RuntimeError):
            worker.clean("closed")


if __name__ == "__main__":
    unittest.main()
