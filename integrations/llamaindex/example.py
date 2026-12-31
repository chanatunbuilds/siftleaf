"""Load a folder of HTML files. Run: python example.py"""

from pathlib import Path
from tempfile import TemporaryDirectory

from llama_index.core import SimpleDirectoryReader

from siftleaf_reader import SiftleafReader

with TemporaryDirectory() as folder, SiftleafReader() as reader:
    Path(folder, "plans.html").write_text(
        "<h1>Plans</h1><table><tr><th>Plan</th><th>Price</th></tr>"
        "<tr><td>Team</td><td>$29</td></tr></table><script>track()</script>"
        '<p><a href="https://example.org/terms">Terms</a></p>',
        encoding="utf-8",
    )
    documents = SimpleDirectoryReader(
        folder,
        file_extractor={".html": reader},
        file_metadata=lambda path: {"url": "https://example.org/plans"},
        raise_on_error=True,
        exclude_hidden=False,  # also read paths under dot-directories
    ).load_data()

print(documents[0].text)
