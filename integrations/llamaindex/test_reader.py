import asyncio
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from llama_index.core import SimpleDirectoryReader

from siftleaf_reader import SiftleafReader

HTML = '<h1>Café</h1><p><a href="https://example.org/terms">Terms</a></p><script>track()</script>'


class ReaderTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        for name in ("a.html", "b.htm"):
            (self.folder / name).write_text(HTML, encoding="utf-8")
        self.reader = SiftleafReader()
        self.addCleanup(self.reader.close)

    def test_directory_reader_cleans_and_keeps_metadata(self):
        documents = SimpleDirectoryReader(
            self.folder,
            file_extractor={".html": self.reader, ".htm": self.reader},
            file_metadata=lambda path: {"url": "https://example.org/plans", "tag": "keep"},
            raise_on_error=True,
            exclude_hidden=False,
        ).load_data()
        self.assertEqual(len(documents), 2)
        for document in documents:
            self.assertEqual(document.text, "# Café\n\n[Terms](/terms)")
            self.assertEqual(document.metadata["tag"], "keep")

    def test_direct_and_async_loading(self):
        direct = self.reader.load_data(self.folder / "a.html")
        later = asyncio.run(self.reader.aload_data(self.folder / "a.html"))
        self.assertIn("# Café", direct[0].text)
        self.assertEqual(direct[0].text, later[0].text)

    def test_wrong_encoding_raises(self):
        (self.folder / "latin.html").write_bytes(HTML.encode("latin-1"))
        with self.assertRaises(UnicodeDecodeError):
            self.reader.load_data(self.folder / "latin.html")

    def test_example_runs(self):
        out = subprocess.run(
            [sys.executable, str(Path(__file__).with_name("example.py"))],
            capture_output=True, text=True, check=True,
        ).stdout
        self.assertIn("| Team | $29 |", out)
        self.assertNotIn("track()", out)


if __name__ == "__main__":
    unittest.main()
