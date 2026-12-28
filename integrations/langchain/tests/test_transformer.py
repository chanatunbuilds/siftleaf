import unittest

from langchain_core.documents import Document
from langchain_core.documents.transformers import BaseDocumentTransformer

from siftleaf_langchain import SiftleafTransformer


class SiftleafTransformerTests(unittest.TestCase):
    def test_is_langchain_transformer_and_preserves_id_and_metadata(self):
        source = Document(
            id="doc-1",
            page_content='<h1>Plans</h1><p>$29 per month</p><script>track()</script>',
            metadata={"content_type": "text/html", "url": "https://example.org/plans", "tag": "keep"},
        )
        transformer = SiftleafTransformer()
        self.assertIsInstance(transformer, BaseDocumentTransformer)
        result = transformer.transform_documents([source])[0]
        self.assertEqual(result.id, "doc-1")
        self.assertEqual(result.metadata, source.metadata)
        self.assertIn("Plans", result.page_content)
        self.assertIn("$29 per month", result.page_content)
        self.assertNotIn("track()", result.page_content)
        self.assertEqual(source.page_content.count("track()"), 1)

    def test_non_html_document_passes_through(self):
        source = Document(id="text-1", page_content="Already text", metadata={"content_type": "text/plain"})
        result = SiftleafTransformer().transform_documents([source])[0]
        self.assertIs(result, source)

    def test_custom_options_and_charset(self):
        doc = Document(page_content="<h2>News</h2>",
                       metadata={"content_type": "Text/HTML; charset=utf-8"})
        worker = SiftleafTransformer(url_key=None, mode="html")
        self.assertEqual(worker.transform_documents([doc])[0].page_content, "<h2>News</h2>")

    def test_batch_transform(self):
        docs = [
            Document(id="a", page_content="<h1>Alpha</h1>", metadata={"content_type": "text/html"}),
            Document(id="b", page_content="<h1>Beta</h1>", metadata={"content_type": "text/html"}),
        ]
        result = SiftleafTransformer().transform_documents(docs)
        self.assertEqual([d.id for d in result], ["a", "b"])
        self.assertEqual([d.page_content for d in result], ["# Alpha", "# Beta"])


if __name__ == "__main__":
    unittest.main()
