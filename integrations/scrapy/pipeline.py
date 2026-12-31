"""Scrapy item pipeline using one local Siftleaf worker per spider."""

from itemadapter import ItemAdapter
from siftleaf import Cleaner


class SiftleafPipeline:
    def __init__(self, html_field="html", output_field="cleaned", mode="hybrid"):
        self.html_field = html_field
        self.output_field = output_field
        self.mode = mode

    @classmethod
    def from_crawler(cls, crawler):
        return cls(crawler.settings.get("SIFTLEAF_HTML_FIELD", "html"),
                   crawler.settings.get("SIFTLEAF_OUTPUT_FIELD", "cleaned"),
                   crawler.settings.get("SIFTLEAF_MODE", "hybrid"))

    def open_spider(self):
        self.worker = Cleaner()

    def process_item(self, item):
        adapter = ItemAdapter(item)
        if adapter.get(self.html_field) is not None:
            adapter[self.output_field] = self.worker.clean(
                adapter[self.html_field], url=adapter.get("url"), mode=self.mode
            )
        return item

    def close_spider(self):
        self.worker.close()
