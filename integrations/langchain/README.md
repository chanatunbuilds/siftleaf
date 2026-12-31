# Siftleaf for LangChain

A local `BaseDocumentTransformer` for HTML already present in LangChain
`Document` objects. It uses the published `siftleaf` Python package, preserves
document IDs and metadata, and reuses one Siftleaf worker across a batch. It
does not fetch URLs.

Install the pinned integration dependencies:

```sh
python -m pip install -r requirements.txt
```

```python
from langchain_core.documents import Document
from siftleaf_langchain import SiftleafTransformer

pages = [
    Document(
        id="pricing-page",
        page_content="<h1>Plans</h1><p>$29 per month</p><script>track()</script>",
        metadata={"content_type": "text/html", "url": "https://example.org/plans"},
    )
]
cleaned = SiftleafTransformer().transform_documents(pages)
```

Only documents whose metadata contains `content_type="text/html"` are
transformed; other documents are returned as-is. The default `url_key="url"`
passes that metadata value to Siftleaf for resolving relative links. Set
`url_key=None` to disable URL lookup. `mode` is passed to Siftleaf (`hybrid`,
`compact`, `compact-html`, `semantic`, `html`, `binding`, or `rules`).

## Limitations

Run the transformer before splitting. Output can contain HTML tables, and a
character-based splitter can separate a row from its header. The transformer
starts one Node worker per batch, so pass many documents in one call.

Run offline integration tests after installing the requirements:

```sh
python -m unittest discover -s tests -v
```
