"""Scrapy item pipeline using one local Siftleaf worker per spider."""

from itemadapter import ItemAdapter
from siftleaf import Cleaner


class SiftleafPipeline:
    def __init__(self, html_field="html", output_field="cleaned"):
        self.html_field = html_field
        self.output_field = output_field

    @classmethod
    def from_crawler(cls, crawler):
        return cls(crawler.settings.get("SIFTLEAF_HTML_FIELD", "html"),
                   crawler.settings.get("SIFTLEAF_OUTPUT_FIELD", "cleaned"))

    def open_spider(self, spider):
        self.worker = Cleaner()

    def process_item(self, item, spider):
        adapter = ItemAdapter(item)
        if self.html_field in adapter:
            adapter[self.output_field] = self.worker.clean(
                adapter[self.html_field], url=adapter.get("url")
            )
        return item

    def close_spider(self, spider):
        self.worker.close()
