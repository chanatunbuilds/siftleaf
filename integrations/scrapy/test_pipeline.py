from __future__ import annotations

import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from scrapy import Request, Spider
from scrapy.crawler import CrawlerProcess
from scrapy.utils.project import get_project_settings

from pipeline import SiftleafPipeline

CAPTURED = []


class CapturePipeline:
    def process_item(self, item):
        CAPTURED.append(dict(item))
        return item


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = b"<html><body><script>track()</script><main><h1>Example</h1><p>Useful text</p></main></body></html>"
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_args):
        pass


class CaptureSpider(Spider):
    name = "siftleaf_offline_test"

    def __init__(self, url, **kwargs):
        super().__init__(**kwargs)
        self.start_url = url

    async def start(self):
        yield Request(self.start_url, callback=self.parse)

    def parse(self, response):
        yield {"html": response.text, "url": response.url, "id": 17, "metadata": {"keep": True}}


def test_pipeline_with_real_scrapy_engine_and_loopback_http():
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    CAPTURED.clear()
    try:
        settings = get_project_settings()
        settings.set("ROBOTSTXT_OBEY", False)
        settings.set("LOG_ENABLED", False)
        settings.set("TELNETCONSOLE_ENABLED", False)
        settings.set("SIFTLEAF_MODE", "compact")
        settings.set("ITEM_PIPELINES", {
            "pipeline.SiftleafPipeline": 300,
            "test_pipeline.CapturePipeline": 400,
        })
        process = CrawlerProcess(settings)
        process.crawl(CaptureSpider, f"http://127.0.0.1:{server.server_port}/")
        process.start()
        assert len(CAPTURED) == 1
        item = CAPTURED[0]
        assert item["id"] == 17
        assert item["metadata"] == {"keep": True}
        assert "# Example" in item["cleaned"]
        assert "Useful text" in item["cleaned"]
        assert "track()" in item["html"] and "track()" not in item["cleaned"]
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


def test_missing_html_passes_item_through_unchanged():
    pipeline = SiftleafPipeline()
    item = {"id": 1}
    assert pipeline.process_item(item) is item
    empty = {"html": None}
    assert pipeline.process_item(empty) == {"html": None}

