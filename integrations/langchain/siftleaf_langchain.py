"""LangChain document transformer backed by the published Siftleaf package."""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any

from langchain_core.documents import Document
from langchain_core.documents.transformers import BaseDocumentTransformer
from siftleaf import Cleaner


class SiftleafTransformer(BaseDocumentTransformer):
    """Clean HTML in LangChain documents while retaining metadata and IDs.

    Documents with ``metadata["content_type"] == "text/html"`` are cleaned.
    Other documents pass through unchanged. An optional ``url_key`` selects a
    URL from metadata to resolve relative links. One Cleaner worker is reused
    for the entire batch.
    """

    def __init__(self, *, url_key: str | None = "url", mode: str = "hybrid"):
        self.url_key = url_key
        self.mode = mode

    def transform_documents(self, documents: Sequence[Document], **kwargs: Any) -> list[Document]:
        transformed: list[Document] = []
        with Cleaner() as cleaner:
            for document in documents:
                media = str(document.metadata.get("content_type", "")).partition(";")[0]
                if media.strip().lower() != "text/html":
                    transformed.append(document)
                    continue
                url = document.metadata.get(self.url_key) if self.url_key else None
                transformed.append(
                    Document(
                        page_content=cleaner.clean(document.page_content, url=url, mode=self.mode),
                        metadata=dict(document.metadata),
                        id=document.id,
                    )
                )
        return transformed
