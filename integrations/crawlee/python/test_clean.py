import tempfile
import asyncio
import unittest
from crawlee.crawlers import BeautifulSoupCrawler
from crawlee.configuration import Configuration

from clean import make_request_handler
from siftleaf import Cleaner


class HandlerTests(unittest.IsolatedAsyncioTestCase):
    async def test_crawlee_crawls_offline_fixture_and_cleans_response(self):
        fixture = b"<h1>Plans</h1><table><tr><th>Plan</th><th>Price</th></tr><tr><td>Team</td><td>$29 / month</td></tr></table><script>tracking()</script>"
        async def serve(reader, writer):
            await reader.readuntil(b"\r\n\r\n")
            writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: " + str(len(fixture)).encode() + b"\r\nConnection: close\r\n\r\n" + fixture)
            await writer.drain()
            writer.close()
            await writer.wait_closed()

        server = await asyncio.start_server(serve, "127.0.0.1", 0)
        port = server.sockets[0].getsockname()[1]
        pages = []
        try:
            with tempfile.TemporaryDirectory() as storage, Cleaner() as cleaner:
                crawler = BeautifulSoupCrawler(
                    request_handler=make_request_handler(pages.append, cleaner),
                    max_requests_per_crawl=1,
                    configure_logging=False,
                    configuration=Configuration(storage_dir=storage),
                )
                await crawler.run([f"http://127.0.0.1:{port}/plans"])
        finally:
            server.close()
            await server.wait_closed()

        self.assertEqual(len(pages), 1)
        self.assertIn("Plans", pages[0]["input"])
        self.assertIn("Team", pages[0]["input"])
        self.assertIn("$29 / month", pages[0]["input"])
        self.assertNotIn("tracking()", pages[0]["input"])
        self.assertTrue(pages[0]["url"].endswith("/plans"))

    def test_handler_requires_callback(self):
        with self.assertRaisesRegex(TypeError, "on_page must be callable"):
            make_request_handler(None)


if __name__ == "__main__":
    unittest.main()
