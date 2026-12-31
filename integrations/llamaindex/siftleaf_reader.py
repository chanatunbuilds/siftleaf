"""LlamaIndex reader that cleans local HTML files with Siftleaf."""

from collections.abc import Iterable
from pathlib import Path
from typing import Any

from llama_index.core.readers.base import BaseReader
from llama_index.core.schema import Document
from siftleaf import Cleaner


class SiftleafReader(BaseReader):
    """Read HTML files into one Document each. Nothing is fetched.

    Pass it to ``SimpleDirectoryReader(file_extractor={".html": reader})`` or
    call ``load_data(path)``. A ``url`` in the file metadata resolves relative
    links. Close the reader, or use it as a context manager, to stop its worker.
    """

    def __init__(self, *, mode: str = "hybrid", encoding: str = "utf-8") -> None:
        self.mode = mode
        self.encoding = encoding
        self._cleaner: Cleaner | None = None

    def lazy_load_data(
        self, file: str | Path, extra_info: dict | None = None, fs: Any = None
    ) -> Iterable[Document]:
        if fs is None:
            raw = Path(file).read_bytes()
        else:
            with fs.open(str(file), "rb") as handle:
                raw = handle.read()
        metadata = dict(extra_info or {})
        if self._cleaner is None:
            self._cleaner = Cleaner()
        text = self._cleaner.clean(
            raw.decode(self.encoding), url=metadata.get("url"), mode=self.mode
        )
        yield Document(text=text, metadata=metadata)

    def close(self) -> None:
        if self._cleaner is not None:
            self._cleaner.close()
            self._cleaner = None

    def __enter__(self) -> "SiftleafReader":
        return self

    def __exit__(self, *args: object) -> None:
        self.close()
